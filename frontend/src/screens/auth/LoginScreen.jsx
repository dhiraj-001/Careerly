import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { PrimaryButton } from '../../components/Buttons';
import { FormField } from '../../components/FormField';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const [serverError, setServerError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in');
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']} keyboardAvoiding>
      <ScrollView
        contentContainerStyle={[styles.scroll, { padding: spacing.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
            Career Tracker
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.xs }]}>
            Sign in to manage your opportunities, applications, and reminders.
          </Text>
        </View>

        <GlassCard style={{ marginTop: spacing.xl }}>
          {serverError ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderRadius: theme.radius.md, marginBottom: spacing.base },
              ]}
            >
              <Text style={[typography.bodySmall, { color: colors.danger }]}>{serverError}</Text>
            </View>
          ) : null}

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Email"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                placeholder="you@example.com"
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Password"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                autoComplete="password"
                placeholder="Enter your password"
                error={errors.password?.message}
              />
            )}
          />

          <PrimaryButton
            title="Sign In"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ marginTop: spacing.sm }}
          />
        </GlassCard>

        <View style={[styles.footer, { marginTop: spacing.lg }]}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            Don&apos;t have an account?
          </Text>
          <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8}>
            <Text style={[typography.bodySmall, { color: colors.accent, fontWeight: '600' }]}>
              Create account
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'flex-start',
  },
  errorBox: {
    padding: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
});

