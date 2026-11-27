import { Platform } from 'react-native';

export const lightColors = {
  background: '#F6F7F9',
  backgroundSecondary: '#EEF1F6',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.72)',
  surfaceGlassFallback: 'rgba(255, 255, 255, 0.94)',
  border: '#E6E9EF',
  borderGlass: 'rgba(255, 255, 255, 0.85)',
  textPrimary: '#20242B',
  textSecondary: '#777F8C',
  textMuted: '#A0A6AF',
  accent: '#5968D8',
  accentSoft: '#ECEEFF',
  success: '#27966B',
  successSoft: '#E7F5EF',
  warning: '#C58A2B',
  warningSoft: '#FBF2E3',
  danger: '#CF5A62',
  dangerSoft: '#FBEAEC',
  shadow: 'rgba(30, 40, 60, 0.08)',
  overlay: 'rgba(20, 26, 38, 0.32)',
};

export const darkColors = {
  background: '#11141B',
  backgroundSecondary: '#191D26',
  surface: '#1A1F29',
  surfaceElevated: '#222834',
  surfaceGlass: 'rgba(28, 34, 46, 0.76)',
  surfaceGlassFallback: 'rgba(26, 31, 41, 0.95)',
  border: '#2B3240',
  borderGlass: 'rgba(255, 255, 255, 0.14)',
  textPrimary: '#F1F4F9',
  textSecondary: '#A8B1C0',
  textMuted: '#6E7787',
  accent: '#7A88F2',
  accentSoft: 'rgba(122, 136, 242, 0.16)',
  success: '#40B988',
  successSoft: 'rgba(64, 185, 136, 0.16)',
  warning: '#E0A444',
  warningSoft: 'rgba(224, 164, 68, 0.16)',
  danger: '#E2747C',
  dangerSoft: 'rgba(226, 116, 124, 0.16)',
  shadow: 'rgba(0, 0, 0, 0.35)',
  overlay: 'rgba(0, 0, 0, 0.55)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const typography = {
  screenTitle: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  sectionHeading: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  },
  meta: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '500',
  },
};

export function buildShadow(shadowColor, elevation = 4) {
  if (Platform.OS === 'android') {
    return { elevation };
  }
  return {
    shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
  };
}

export function createTheme(mode = 'light') {
  const colors = mode === 'dark' ? darkColors : lightColors;
  return {
    mode,
    isDark: mode === 'dark',
    colors,
    spacing,
    radius,
    typography,
    shadowCard: buildShadow(colors.shadow, 2),
    shadowGlass: buildShadow(colors.shadow, 6),
  };
}

