import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import * as opportunitiesApi from '../../api/opportunities.api';
import * as remindersApi from '../../api/reminders.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/Buttons';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { PRIORITIES, REMINDER_TYPES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const reminderSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(2000).optional(),
  type: z.string(),
  remindAt: z.string().min(1, 'Reminder date & time is required'),
  priority: z.string(),
  opportunity: z.string().optional(),
});

export function ReminderFormScreen({ route, navigation }) {
  const existing = route.params?.reminder;
  const prefilledOpportunityId = route.params?.opportunityId;
  const prefilledApplicationId = route.params?.applicationId;
  const prefilledTitle = route.params?.title;
  const isEditing = Boolean(existing?._id);

  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;
  const [serverError, setServerError] = useState('');

  const oppsQuery = useQuery({
    queryKey: ['opportunities', 'for-select'],
    queryFn: () => opportunitiesApi.listOpportunities({ limit: 100 }),
  });

  const opportunityOptions = useMemo(() => {
    const base = [{ value: '', label: 'None (standalone reminder)' }];
    const items = (oppsQuery.data?.items || []).map((o) => ({
      value: o._id,
      label: `${o.title} — ${o.companyName}`,
    }));
    return [...base, ...items];
  }, [oppsQuery.data]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reminderSchema),
    defaultValues: {
      title: existing?.title || prefilledTitle || '',
      description: existing?.description || '',
      type: existing?.type || 'CUSTOM',
      remindAt: existing?.remindAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      priority: existing?.priority || 'MEDIUM',
      opportunity:
        existing?.opportunity?._id || existing?.opportunity || prefilledOpportunityId || '',
    },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? remindersApi.updateReminder(existing._id, payload)
        : remindersApi.createReminder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save reminder');
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    const payload = {
      title: values.title.trim(),
      description: values.description?.trim() || null,
      type: values.type,
      remindAt: values.remindAt,
      priority: values.priority,
      opportunity: values.opportunity || null,
      application: existing?.application?._id || existing?.application || prefilledApplicationId || null,
    };
    mutation.mutate(payload);
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Reminder' : 'New Reminder'}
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
          name="title"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Title"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Check ABC Company careers page"
              error={errors.title?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="type"
          render={({ field: { onChange, value } }) => (
            <SelectField label="Type" value={value} options={REMINDER_TYPES} onChange={onChange} />
          )}
        />

        <Controller
          control={control}
          name="remindAt"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Date & Time"
              required
              mode="datetime"
              allowClear={false}
              value={value}
              onChange={onChange}
              helperText={`Displayed in your timezone (${user?.timezone || 'Asia/Kolkata'})`}
              error={errors.remindAt?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="priority"
          render={({ field: { onChange, value } }) => (
            <SelectField label="Priority" value={value} options={PRIORITIES} onChange={onChange} />
          )}
        />

        <Controller
          control={control}
          name="opportunity"
          render={({ field: { onChange, value } }) => (
            <SelectField
              label="Linked Opportunity (Optional)"
              value={value}
              options={opportunityOptions}
              onChange={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Description"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="Additional details..."
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Create Reminder'}
          onPress={handleSubmit(onSubmit)}
          loading={mutation.isPending}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    padding: 12,
  },
});

