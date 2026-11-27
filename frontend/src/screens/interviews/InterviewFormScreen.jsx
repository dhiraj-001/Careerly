import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import * as applicationsApi from '../../api/applications.api';
import * as interviewsApi from '../../api/interviews.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const interviewSchema = z.object({
  application: z.string().min(1, 'Select an application'),
  roundName: z.string().trim().min(1, 'Round name is required').max(160),
  interviewType: z.string(),
  scheduledAt: z.string().min(1, 'Scheduled date & time is required'),
  status: z.string(),
  meetingUrl: z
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
    .optional(),
  location: z.string().trim().max(200).optional(),
  preparationNotes: z.string().trim().max(5000).optional(),
  feedbackNotes: z.string().trim().max(5000).optional(),
});

export function InterviewFormScreen({ route, navigation }) {
  const existing = route.params?.interview;
  const prefilledApplicationId = route.params?.applicationId;
  const isEditing = Boolean(existing?._id);

  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;
  const [serverError, setServerError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const appsQuery = useQuery({
    queryKey: ['applications', 'for-select'],
    queryFn: () => applicationsApi.listApplications({ limit: 100 }),
    enabled: !isEditing && !prefilledApplicationId,
  });

  const applicationOptions = useMemo(() => {
    return (appsQuery.data?.items || []).map((a) => ({
      value: a._id,
      label: `${a.opportunity?.title || 'Role'} — ${a.opportunity?.companyName || 'Company'}`,
    }));
  }, [appsQuery.data]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      application: existing?.application?._id || existing?.application || prefilledApplicationId || '',
      roundName: existing?.roundName || '',
      interviewType: existing?.interviewType || 'VIDEO',
      scheduledAt: existing?.scheduledAt || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      status: existing?.status || 'SCHEDULED',
      meetingUrl: existing?.meetingUrl || '',
      location: existing?.location || '',
      preparationNotes: existing?.preparationNotes || '',
      feedbackNotes: existing?.feedbackNotes || '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? interviewsApi.updateInterview(existing._id, payload)
        : interviewsApi.createInterview(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save interview');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => interviewsApi.deleteInterview(existing._id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    const payload = {
      roundName: values.roundName.trim(),
      interviewType: values.interviewType,
      scheduledAt: values.scheduledAt,
      timezone: existing?.timezone || user?.timezone || 'Asia/Kolkata',
      status: values.status,
      meetingUrl: values.meetingUrl?.trim() || null,
      location: values.location?.trim() || null,
      preparationNotes: values.preparationNotes?.trim() || null,
      feedbackNotes: values.feedbackNotes?.trim() || null,
    };
    if (!isEditing) {
      payload.application = values.application;
    }
    saveMutation.mutate(payload);
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Interview' : 'Schedule Interview'}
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

        {!isEditing && !prefilledApplicationId ? (
          <Controller
            control={control}
            name="application"
            render={({ field: { onChange, value } }) => (
              <SelectField
                label="Application"
                required
                value={value}
                options={applicationOptions}
                onChange={onChange}
                placeholder="Select an application"
                error={errors.application?.message}
              />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="roundName"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Round Name"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Technical Round 1, HR Screen"
              error={errors.roundName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="interviewType"
          render={({ field: { onChange, value } }) => (
            <SelectField
              label="Interview Type"
              value={value}
              options={INTERVIEW_TYPES}
              onChange={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="scheduledAt"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Date & Time"
              required
              mode="datetime"
              allowClear={false}
              value={value}
              onChange={onChange}
              helperText={`Timezone: ${user?.timezone || 'Asia/Kolkata'}`}
              error={errors.scheduledAt?.message}
            />
          )}
        />

        {isEditing ? (
          <Controller
            control={control}
            name="status"
            render={({ field: { onChange, value } }) => (
              <SelectField
                label="Status"
                value={value}
                options={INTERVIEW_STATUSES}
                onChange={onChange}
              />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="meetingUrl"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Meeting URL"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://meet..."
              error={errors.meetingUrl?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="location"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Location"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Office address (if in-person)"
            />
          )}
        />

        <Controller
          control={control}
          name="preparationNotes"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Preparation Notes"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="Topics to review, questions to ask..."
            />
          )}
        />

        <Controller
          control={control}
          name="feedbackNotes"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Feedback / Reflection Notes"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="How did it go?"
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save Interview'}
          onPress={handleSubmit(onSubmit)}
          loading={saveMutation.isPending}
        />

        {isEditing ? (
          <SecondaryButton
            title="Delete Interview"
            tone="danger"
            icon={<Trash2 size={16} color={colors.danger} />}
            onPress={() => setDeleteOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Interview"
        message="Are you sure you want to delete this interview round?"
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

