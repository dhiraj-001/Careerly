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

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
      message: 'Must contain at least one letter and one number',
    }),
});

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const [serverError, setServerError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
    } catch (err) {
      setServerError(err.message || 'Unable to create account');
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']} keyboardAvoiding>
      <ScrollView
        contentContainerStyle={[styles.scroll, { padding: spacing.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
            Create Account
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.xs }]}>
            Keep saved opportunities, applications, and reminders organized in one place.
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
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Full Name"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Your name"
                error={errors.name?.message}
              />
            )}
          />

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
                placeholder="At least 8 chars, 1 letter & 1 number"
                error={errors.password?.message}
              />
            )}
          />

          <PrimaryButton
            title="Create Account"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ marginTop: spacing.sm }}
          />
        </GlassCard>

        <View style={[styles.footer, { marginTop: spacing.lg }]}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            Already have an account?
          </Text>
          <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
            <Text style={[typography.bodySmall, { color: colors.accent, fontWeight: '600' }]}>
              Sign in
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

