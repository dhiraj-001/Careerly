import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import * as watchlistApi from '../../api/watchlist.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { WATCH_STATUSES } from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';
import { toDateOnlyString } from '../../utils/date';

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http(s) URL' }
  )
  .optional();

const watchSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(160),
  careersPageUrl: optionalHttpUrl,
  roleOrDepartment: z.string().trim().max(200).optional(),
  expectedAdDate: z.string().nullable().optional(),
  reminderDate: z.string().nullable().optional(),
  source: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(3000).optional(),
  status: z.string(),
});

export function WatchFormScreen({ route, navigation }) {
  const existing = route.params?.watch;
  const isEditing = Boolean(existing?._id);

  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;
  const [serverError, setServerError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(watchSchema),
    defaultValues: {
      companyName: existing?.companyName || '',
      careersPageUrl: existing?.careersPageUrl || '',
      roleOrDepartment: existing?.roleOrDepartment || '',
      expectedAdDate: existing?.expectedAdDate ? toDateOnlyString(existing.expectedAdDate) : null,
      reminderDate: existing?.reminderDate ? toDateOnlyString(existing.reminderDate) : null,
      source: existing?.source || '',
      notes: existing?.notes || '',
      status: existing?.status || 'ACTIVE',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? watchlistApi.updateWatch(existing._id, payload)
        : watchlistApi.createWatch(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save company watch');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => watchlistApi.deleteWatch(existing._id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    saveMutation.mutate({
      companyName: values.companyName.trim(),
      careersPageUrl: values.careersPageUrl?.trim() || null,
      roleOrDepartment: values.roleOrDepartment?.trim() || null,
      expectedAdDate: values.expectedAdDate || null,
      reminderDate: values.reminderDate || null,
      source: values.source?.trim() || null,
      notes: values.notes?.trim() || null,
      status: values.status,
    });
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Watch' : 'Watch Company'}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.base, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
      >
        {serverError ? (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: colors.dangerSoft, borderRadius: radius.md, marginBottom: spacing.base },
            ]}
          >
            <Text style={[typography.bodySmall, { color: colors.danger }]}>{serverError}</Text>
          </View>
        ) : null}

        <Controller
          control={control}
          name="companyName"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Company Name"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. ABC Company"
              error={errors.companyName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="roleOrDepartment"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Role / Department of Interest"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Summer Internships, Backend Team"
            />
          )}
        />

        <Controller
          control={control}
          name="careersPageUrl"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Careers Page URL"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://company.com/careers"
              error={errors.careersPageUrl?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="expectedAdDate"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Expected Advertisement Date"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional"
            />
          )}
        />

        <Controller
          control={control}
          name="reminderDate"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Check Reminder Date"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional"
            />
          )}
        />

        <Controller
          control={control}
          name="source"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Where did you hear about this?"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Campus placement, Senior referral"
            />
          )}
        />

        {isEditing ? (
          <Controller
            control={control}
            name="status"
            render={({ field: { onChange, value } }) => (
              <SelectField label="Status" value={value} options={WATCH_STATUSES} onChange={onChange} />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="notes"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Notes"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="e.g. Check careers page on 15 Dec for summer internships"
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save Company Watch'}
          onPress={handleSubmit(onSubmit)}
          loading={saveMutation.isPending}
        />

        {isEditing ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            <SecondaryButton
              title="Create Reminder for This Company"
              icon={<Bell size={16} color={colors.textPrimary} />}
              onPress={() =>
                navigation.navigate('ReminderForm', {
                  title: `Check ${existing.companyName} careers page`,
                })
              }
            />
            <SecondaryButton
              title="Delete Watch"
              tone="danger"
              icon={<Trash2 size={16} color={colors.danger} />}
              onPress={() => setDeleteOpen(true)}
            />
          </View>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Company Watch"
        message="Are you sure you want to remove this company watch?"
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    padding: 12,
  },
});

