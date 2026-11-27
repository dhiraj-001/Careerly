import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

/**
 * Selective glassmorphism container.
 * Uses BlurView on iOS (and when enabled) with a crisp solid-translucent fallback on Android
 * so list scrolling remains smooth.
 */
export function GlassCard({
  children,
  style,
  intensity = 45,
  useBlur = Platform.OS === 'ios',
  padded = true,
}) {
  const { theme } = useTheme();
  const { colors, radius, spacing, shadowGlass } = theme;

  const containerStyle = [
    styles.base,
    shadowGlass,
    {
      borderRadius: radius.lg,
      borderColor: colors.borderGlass,
      backgroundColor: useBlur ? colors.surfaceGlass : colors.surfaceGlassFallback,
    },
    padded && { padding: spacing.base },
    style,
  ];

  if (useBlur) {
    return (
      <View style={containerStyle}>
        <BlurView
          intensity={intensity}
          tint={theme.isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.surfaceGlass },
          ]}
        />
        {children}
      </View>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});

