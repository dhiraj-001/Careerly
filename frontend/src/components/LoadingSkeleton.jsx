import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function LoadingSkeleton({ count = 3, style }) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View style={[{ gap: spacing.md }, style]}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.base,
            },
          ]}
        >
          <View style={[styles.lineWide, { backgroundColor: colors.backgroundSecondary, borderRadius: 6 }]} />
          <View style={[styles.lineMed, { backgroundColor: colors.backgroundSecondary, borderRadius: 6 }]} />
          <View style={[styles.lineShort, { backgroundColor: colors.backgroundSecondary, borderRadius: 6 }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    gap: 10,
  },
  lineWide: {
    height: 16,
    width: '72%',
  },
  lineMed: {
    height: 13,
    width: '48%',
  },
  lineShort: {
    height: 12,
    width: '32%',
  },
});

