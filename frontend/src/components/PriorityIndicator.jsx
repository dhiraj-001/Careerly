import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function PriorityIndicator({ priority }) {
  const { theme } = useTheme();
  const { colors } = theme;

  if (!priority) return null;

  const config = {
    HIGH: { color: colors.danger, label: 'High priority' },
    MEDIUM: { color: colors.warning, label: 'Medium' },
    LOW: { color: colors.textMuted, label: 'Low' },
  }[priority] || { color: colors.textMuted, label: priority };

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.label, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
  },
});

