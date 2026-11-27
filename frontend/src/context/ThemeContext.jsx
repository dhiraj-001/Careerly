import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { createTheme } from '../constants/theme';

const THEME_PREF_KEY = 'career_tracker_theme_pref';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState('system'); // 'system' | 'light' | 'dark'

  useEffect(() => {
    AsyncStorage.getItem(THEME_PREF_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setPreferenceState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setPreference = async (next) => {
    setPreferenceState(next);
    try {
      await AsyncStorage.setItem(THEME_PREF_KEY, next);
    } catch {
      // Ignore non-critical preference persistence error
    }
  };

  const resolvedMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => ({
      theme: createTheme(resolvedMode),
      preference,
      setPreference,
    }),
    [resolvedMode, preference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

