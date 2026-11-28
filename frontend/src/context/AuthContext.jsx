import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth.api';
import { setOnSessionExpired } from '../api/client';
import {
  authenticateWithBiometrics,
  isBiometricLockEnabled,
} from '../services/biometricService';
import { clearAllScheduledNotifications } from '../services/notificationService';
import {
  clearTokens,
  getAccessToken,
  getCachedUser,
  getRefreshToken,
  saveCachedUser,
  saveTokens,
} from '../services/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isBiometricLocked, setIsBiometricLocked] = useState(false);

  const clearSession = useCallback(async () => {
    await clearTokens();
    await clearAllScheduledNotifications();
    setUser(null);
    setIsBiometricLocked(false);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnSessionExpired(() => {
      setUser(null);
      setIsBiometricLocked(false);
      queryClient.clear();
    });
    return () => setOnSessionExpired(null);
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    setIsRestoring(true);
    try {
      const [accessToken, refreshToken, cachedUser, bioEnabled] = await Promise.all([
        getAccessToken(),
        getRefreshToken(),
        getCachedUser(),
        isBiometricLockEnabled(),
      ]);

      if (!accessToken && !refreshToken) {
        setUser(null);
        setIsBiometricLocked(false);
        return;
      }

      if (cachedUser) {
        setUser(cachedUser);
        if (bioEnabled) {
          setIsBiometricLocked(true);
        }
      }

      try {
        const profile = await authApi.getMe();
        setUser(profile);
        await saveCachedUser(profile);
        if (!cachedUser && bioEnabled) {
          setIsBiometricLocked(true);
        }
      } catch (err) {
        // Keep cached session on transient network/timeout errors so login state persists
        if (!cachedUser || err?.status === 401) {
          await clearTokens();
          setUser(null);
          setIsBiometricLocked(false);
        }
      }
    } finally {
      setIsRestoring(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (credentials) => {
    const result = await authApi.login(credentials);
    await saveTokens(result.tokens);
    await saveCachedUser(result.user);
    setUser(result.user);
    setIsBiometricLocked(false);
    return result.user;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await authApi.register(payload);
    await saveTokens(result.tokens);
    await saveCachedUser(result.user);
    setUser(result.user);
    setIsBiometricLocked(false);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = await getRefreshToken();
      await authApi.logout({ refreshToken: refreshToken || undefined });
    } catch {
      // Always clear local session even if server logout fails
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const profile = await authApi.getMe();
    setUser(profile);
    await saveCachedUser(profile);
    return profile;
  }, []);

  const unlockWithBiometrics = useCallback(async () => {
    const res = await authenticateWithBiometrics('Unlock Careerly');
    if (res.success) {
      setIsBiometricLocked(false);
    }
    return res;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isRestoring,
      isBiometricLocked,
      login,
      register,
      logout,
      refreshProfile,
      unlockWithBiometrics,
      setUser,
    }),
    [
      user,
      isRestoring,
      isBiometricLocked,
      login,
      register,
      logout,
      refreshProfile,
      unlockWithBiometrics,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
