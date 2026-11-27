import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function FormField({
  label,
  required = false,
  error,
  helperText,
  multiline = false,
  style,
  inputStyle,
  ...inputProps
}) {
  const { theme } = useTheme();
  const { colors, radius, typography, spacing } = theme;

  return (
    <View style={[styles.wrapper, { marginBottom: spacing.base }, style]}>
      {label ? (
        <Text style={[typography.bodySmall, styles.label, { color: colors.textPrimary }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
        style={[
          styles.input,
          typography.body,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.md,
            color: colors.textPrimary,
            minHeight: multiline ? 96 : 46,
          },
          inputStyle,
        ]}
        {...inputProps}
      />
      {error ? (
        <Text style={[typography.meta, { color: colors.danger, marginTop: 4 }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[typography.meta, { color: colors.textSecondary, marginTop: 4 }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {},
  label: {
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});

