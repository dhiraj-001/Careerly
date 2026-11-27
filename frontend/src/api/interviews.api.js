import { apiClient } from './client';

export async function listInterviews(params = {}) {
  const res = await apiClient.get('/interviews', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getUpcomingInterviews(params = {}) {
  const res = await apiClient.get('/interviews/upcoming', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getInterview(id) {
  const res = await apiClient.get(`/interviews/${id}`);
  return res.data.data;
}

export async function createInterview(payload) {
  const res = await apiClient.post('/interviews', payload);
  return res.data.data;
}

export async function updateInterview(id, payload) {
  const res = await apiClient.patch(`/interviews/${id}`, payload);
  return res.data.data;
}

export async function deleteInterview(id) {
  const res = await apiClient.delete(`/interviews/${id}`);
  return res.data.data;
}

