import axios from 'axios';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from '../services/tokenStorage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:5000/api/v1';

let onSessionExpiredCallback = null;

export function setOnSessionExpired(callback) {
  onSessionExpiredCallback = callback;
}

export function normalizeApiError(error) {
  if (error?.isNormalizedApiError) {
    return error;
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      isNormalizedApiError: true,
      status: 0,
      message: 'Request timed out. Please check your connection and try again.',
      errors: [],
      isNetworkError: false,
      isTimeout: true,
    };
  }

  if (!error?.response) {
    return {
      isNormalizedApiError: true,
      status: 0,
      message: 'Unable to reach the server. Check your network or API URL.',
      errors: [],
      isNetworkError: true,
      isTimeout: false,
    };
  }

  const { status, data } = error.response;
  let message = data?.message || 'Something went wrong. Please try again.';

  if (status === 401 && !data?.message) {
    message = 'Your session has expired. Please sign in again.';
  } else if (status === 403 && !data?.message) {
    message = 'You do not have permission to perform this action.';
  } else if (status >= 500) {
    message = 'Server error. Please try again in a moment.';
  }

  return {
    isNormalizedApiError: true,
    status,
    message,
    errors: Array.isArray(data?.errors) ? data.errors : [],
    isNetworkError: false,
    isTimeout: false,
  };
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue = [];

function processQueue(error, newAccessToken = null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(newAccessToken);
    }
  });
  pendingQueue = [];
}

const AUTH_SKIP_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;
    const requestUrl = originalRequest.url || '';

    const shouldSkipRefresh = AUTH_SKIP_REFRESH_PATHS.some((p) => requestUrl.includes(p));

    if (status === 401 && !originalRequest._retry && !shouldSkipRefresh) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        })
          .then((newAccessToken) => {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            return apiClient(originalRequest);
          })
          .catch((queueErr) => Promise.reject(normalizeApiError(queueErr)));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const refreshResponse = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken },
          { timeout: 15000, headers: { 'Content-Type': 'application/json' } }
        );

        const nextTokens = refreshResponse.data?.data?.tokens;
        if (!nextTokens?.accessToken) {
          throw new Error('Invalid refresh response');
        }

        await saveTokens(nextTokens);
        processQueue(null, nextTokens.accessToken);

        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${nextTokens.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        await clearTokens();
        if (onSessionExpiredCallback) {
          onSessionExpiredCallback();
        }
        return Promise.reject(normalizeApiError(refreshError));
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

