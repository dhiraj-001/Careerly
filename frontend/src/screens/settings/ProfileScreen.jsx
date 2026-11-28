import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Bell, Fingerprint, LogOut } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { z } from 'zod';
import * as authApi from '../../api/auth.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FilterChip } from '../../components/FilterChip';
import { FormField } from '../../components/FormField';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  authenticateWithBiometrics,
  getBiometricAvailability,
  isBiometricLockEnabled,
  setBiometricLockEnabled,
} from '../../services/biometricService';
import {
  isNotificationsEnabled,
  requestNotificationPermissions,
  sendTestNotification,
  setNotificationsEnabled,
} from '../../services/notificationService';
import { joinCommaSeparatedList, parseCommaSeparatedList } from '../../utils/format';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  phone: z.string().trim().max(30).optional(),
  currentLocation: z.string().trim().max(150).optional(),
  timezone: z.string().trim().min(1, 'Timezone is required'),
  skillsText: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Must be at least 8 characters')
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), {
      message: 'Must contain at least one letter and one number',
    }),
});

export function ProfileScreen({ navigation }) {
  const { user, logout, refreshProfile } = useAuth();
  const { theme, preference, setPreference } = useTheme();
  const { colors, spacing, typography, radius } = theme;

  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [notifMsg, setNotifMsg] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioLabel, setBioLabel] = useState('Biometrics');
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioMsg, setBioMsg] = useState('');

  useEffect(() => {
    isNotificationsEnabled().then(setNotifEnabled).catch(() => {});
    getBiometricAvailability()
      .then(({ available, label }) => {
        setBioAvailable(available);
        setBioLabel(label);
      })
      .catch(() => {});
    isBiometricLockEnabled().then(setBioEnabled).catch(() => {});
  }, []);

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      currentLocation: user?.currentLocation || '',
      timezone: user?.timezone || 'Asia/Kolkata',
      skillsText: joinCommaSeparatedList(user?.skills),
    },
  });

  const pwForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload) => authApi.updateMe(payload),
    onSuccess: async () => {
      await refreshProfile();
      setProfileErr('');
      setProfileMsg('Profile updated.');
    },
    onError: (err) => {
      setProfileMsg('');
      setProfileErr(err.message || 'Unable to update profile');
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (payload) => authApi.changePassword(payload),
    onSuccess: () => {
      setPwErr('');
      setPwMsg('Password updated successfully.');
      pwForm.reset();
    },
    onError: (err) => {
      setPwMsg('');
      setPwErr(err.message || 'Unable to change password');
    },
  });

  const onSaveProfile = (values) => {
    setProfileMsg('');
    setProfileErr('');
    updateProfileMutation.mutate({
      name: values.name.trim(),
      phone: values.phone?.trim() || null,
      currentLocation: values.currentLocation?.trim() || null,
      timezone: values.timezone.trim(),
      skills: parseCommaSeparatedList(values.skillsText),
    });
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader title="Profile & Settings" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ padding: spacing.base, paddingBottom: 48, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <GlassCard>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
            {user?.name}
          </Text>
          <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
            {user?.email}
          </Text>
        </GlassCard>

        {/* Theme Preference */}
        <View>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Appearance
          </Text>
          <View style={styles.themeRow}>
            {[
              { key: 'system', label: 'System' },
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
            ].map((opt) => (
              <FilterChip
                key={opt.key}
                label={opt.label}
                active={preference === opt.key}
                onPress={() => setPreference(opt.key)}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </View>

        {/* Notifications */}
        <View>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Notifications
          </Text>
          <View
            style={[
              styles.notifCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.base,
                gap: spacing.sm,
              },
            ]}
          >
            <View style={styles.notifRow}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                  Reminder &amp; Exam Alerts
                </Text>
                <Text style={[typography.meta, { color: colors.textSecondary }]}>
                  Schedules local device notifications for reminders, exams (24h prior), and interviews (1h prior).
                </Text>
              </View>
              <Switch
                value={notifEnabled}
                onValueChange={async (next) => {
                  setNotifMsg('');
                  if (next) {
                    const perm = await requestNotificationPermissions();
                    if (!perm.granted) {
                      setNotifMsg('Notification permission denied in system settings.');
                      return;
                    }
                  }
                  await setNotificationsEnabled(next);
                  setNotifEnabled(next);
                  setNotifMsg(next ? 'Notifications enabled.' : 'Notifications paused.');
                }}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            </View>
            {notifMsg ? (
              <Text style={[typography.meta, { color: colors.accent }]}>{notifMsg}</Text>
            ) : null}
            <SecondaryButton
              title="Send Test Notification"
              icon={<Bell size={15} color={colors.textPrimary} />}
              onPress={async () => {
                const res = await sendTestNotification();
                setNotifMsg(
                  res.ok
                    ? 'Test notification scheduled (fires in ~2 seconds).'
                    : 'Please allow notification permissions in device settings.'
                );
              }}
            />
          </View>
        </View>

        {/* Biometric Security */}
        <View>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Security
          </Text>
          <View
            style={[
              styles.notifCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.base,
                gap: spacing.sm,
              },
            ]}
          >
            <View style={styles.notifRow}>
              <Fingerprint size={20} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.textPrimary, fontWeight: '600' }]}>
                  {bioLabel} Lock
                </Text>
                <Text style={[typography.meta, { color: colors.textSecondary }]}>
                  {bioAvailable
                    ? `Require ${bioLabel} when opening Careerly.`
                    : 'No biometric hardware or enrolled fingerprint/face found on this device.'}
                </Text>
              </View>
              <Switch
                value={bioEnabled}
                disabled={!bioAvailable}
                onValueChange={async (next) => {
                  setBioMsg('');
                  if (next) {
                    const check = await authenticateWithBiometrics(`Enable ${bioLabel} for Careerly`);
                    if (!check.success) {
                      setBioMsg(
                        check.warning ||
                          (check.error ? `Verification failed (${check.error}).` : 'Biometric verification cancelled.')
                      );
                      return;
                    }
                  }
                  await setBiometricLockEnabled(next);
                  setBioEnabled(next);
                  setBioMsg(next ? `${bioLabel} lock enabled.` : `${bioLabel} lock disabled.`);
                }}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            </View>
            {bioMsg ? (
              <Text style={[typography.meta, { color: colors.accent }]}>{bioMsg}</Text>
            ) : null}
          </View>
        </View>

        {/* Edit Profile */}
        <View>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Profile Details
          </Text>
          {profileMsg ? (
            <Text style={[typography.bodySmall, { color: colors.success, marginBottom: spacing.sm }]}>
              {profileMsg}
            </Text>
          ) : null}
          {profileErr ? (
            <Text style={[typography.bodySmall, { color: colors.danger, marginBottom: spacing.sm }]}>
              {profileErr}
            </Text>
          ) : null}

          <Controller
            control={profileForm.control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Full Name"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={profileForm.formState.errors.name?.message}
              />
            )}
          />
          <Controller
            control={profileForm.control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Phone"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="phone-pad"
              />
            )}
          />
          <Controller
            control={profileForm.control}
            name="currentLocation"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Current Location"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />
          <Controller
            control={profileForm.control}
            name="timezone"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="IANA Timezone"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                helperText="e.g. Asia/Kolkata, America/New_York"
                error={profileForm.formState.errors.timezone?.message}
              />
            )}
          />
          <Controller
            control={profileForm.control}
            name="skillsText"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Skills"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Comma-separated"
              />
            )}
          />
          <PrimaryButton
            title="Save Profile"
            onPress={profileForm.handleSubmit(onSaveProfile)}
            loading={updateProfileMutation.isPending}
          />
        </View>

        {/* Change Password */}
        <View>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
            Change Password
          </Text>
          {pwMsg ? (
            <Text style={[typography.bodySmall, { color: colors.success, marginBottom: spacing.sm }]}>
              {pwMsg}
            </Text>
          ) : null}
          {pwErr ? (
            <Text style={[typography.bodySmall, { color: colors.danger, marginBottom: spacing.sm }]}>
              {pwErr}
            </Text>
          ) : null}

          <Controller
            control={pwForm.control}
            name="currentPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="Current Password"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                error={pwForm.formState.errors.currentPassword?.message}
              />
            )}
          />
          <Controller
            control={pwForm.control}
            name="newPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormField
                label="New Password"
                required
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                error={pwForm.formState.errors.newPassword?.message}
              />
            )}
          />
          <SecondaryButton
            title="Update Password"
            onPress={pwForm.handleSubmit((v) => changePasswordMutation.mutate(v))}
          />
        </View>

        <SecondaryButton
          title="Sign Out"
          tone="danger"
          icon={<LogOut size={16} color={colors.danger} />}
          onPress={() => setLogoutOpen(true)}
        />
      </ScrollView>

      <ConfirmDialog
        visible={logoutOpen}
        title="Sign Out"
        message="You will need to sign in again to access Careerly."
        confirmLabel="Sign Out"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  notifCard: {
    borderWidth: 1,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});

