import { AlertCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SecondaryButton } from './Buttons';

export function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while contacting the server.',
  onRetry,
  style,
}) {
  const { theme } = useTheme();
  const { colors, spacing, typography, radius } = theme;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.dangerSoft,
          borderRadius: radius.lg,
          padding: spacing.xl,
        },
        style,
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft, borderRadius: radius.pill }]}>
        <AlertCircle size={22} color={colors.danger} />
      </View>
      <Text style={[typography.sectionHeading, { color: colors.textPrimary, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.bodySmall,
          { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
        ]}
      >
        {message}
      </Text>
      {onRetry ? (
        <SecondaryButton
          title="Try Again"
          onPress={onRetry}
          style={{ marginTop: spacing.base, minWidth: 140 }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
});

