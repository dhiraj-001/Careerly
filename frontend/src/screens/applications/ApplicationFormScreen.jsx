import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { z } from 'zod';
import * as applicationsApi from '../../api/applications.api';
import * as opportunitiesApi from '../../api/opportunities.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/Buttons';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { APPLICATION_STATUSES } from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';
import { toDateOnlyString } from '../../utils/date';

const applicationSchema = z.object({
  opportunity: z.string().min(1, 'Select an opportunity'),
  appliedAt: z.string().min(1, 'Applied date is required'),
  status: z.string(),
  applicationMethod: z.string().trim().max(80).optional(),
  applicationReference: z.string().trim().max(160).optional(),
  resumeVersion: z.string().trim().max(160).optional(),
  coverLetterUsed: z.boolean(),
  currentStage: z.string().trim().max(120).optional(),
  followUpAt: z.string().nullable().optional(),
  contactName: z.string().trim().max(120).optional(),
  contactEmail: z
    .string()
    .trim()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Enter a valid email address',
    })
    .optional(),
  outcomeNotes: z.string().trim().max(4000).optional(),
});

export function ApplicationFormScreen({ route, navigation }) {
  const existing = route.params?.application;
  const prefilledOpportunity = route.params?.opportunity;
  const isEditing = Boolean(existing?._id);

  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;
  const [serverError, setServerError] = useState('');

  const oppsQuery = useQuery({
    queryKey: ['opportunities', 'for-select'],
    queryFn: () => opportunitiesApi.listOpportunities({ limit: 100 }),
    enabled: !isEditing && !prefilledOpportunity,
  });

  const opportunityOptions = useMemo(() => {
    if (prefilledOpportunity) {
      return [
        {
          value: prefilledOpportunity._id,
          label: `${prefilledOpportunity.title} — ${prefilledOpportunity.companyName}`,
        },
      ];
    }
    return (oppsQuery.data?.items || []).map((o) => ({
      value: o._id,
      label: `${o.title} — ${o.companyName}`,
    }));
  }, [oppsQuery.data, prefilledOpportunity]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      opportunity:
        existing?.opportunity?._id || existing?.opportunity || prefilledOpportunity?._id || '',
      appliedAt: existing?.appliedAt
        ? toDateOnlyString(existing.appliedAt)
        : toDateOnlyString(new Date()),
      status: existing?.status || 'APPLIED',
      applicationMethod: existing?.applicationMethod || '',
      applicationReference: existing?.applicationReference || '',
      resumeVersion: existing?.resumeVersion || '',
      coverLetterUsed: Boolean(existing?.coverLetterUsed),
      currentStage: existing?.currentStage || '',
      followUpAt: existing?.followUpAt ? toDateOnlyString(existing.followUpAt) : null,
      contactName: existing?.contactPerson?.name || '',
      contactEmail: existing?.contactPerson?.email || '',
      outcomeNotes: existing?.outcomeNotes || '',
    },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? applicationsApi.updateApplication(existing._id, payload)
        : applicationsApi.createApplication(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save application');
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    const contactPerson =
      values.contactName?.trim() || values.contactEmail?.trim()
        ? {
            name: values.contactName?.trim() || null,
            email: values.contactEmail?.trim() || null,
          }
        : undefined;

    const basePayload = {
      appliedAt: values.appliedAt,
      status: values.status,
      applicationMethod: values.applicationMethod?.trim() || null,
      applicationReference: values.applicationReference?.trim() || null,
      resumeVersion: values.resumeVersion?.trim() || null,
      coverLetterUsed: values.coverLetterUsed,
      currentStage: values.currentStage?.trim() || null,
      followUpAt: values.followUpAt || null,
      contactPerson,
      outcomeNotes: values.outcomeNotes?.trim() || null,
    };

    if (!isEditing) {
      basePayload.opportunity = values.opportunity;
    }

    mutation.mutate(basePayload);
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Application' : 'Record Application'}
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

        {!isEditing ? (
          <Controller
            control={control}
            name="opportunity"
            render={({ field: { onChange, value } }) => (
              <SelectField
                label="Opportunity"
                required
                value={value}
                options={opportunityOptions}
                onChange={onChange}
                placeholder="Select a saved opportunity"
                error={errors.opportunity?.message}
              />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="appliedAt"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Applied Date"
              required
              mode="date"
              allowClear={false}
              value={value}
              onChange={onChange}
              error={errors.appliedAt?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="status"
          render={({ field: { onChange, value } }) => (
            <SelectField
              label="Status"
              value={value}
              options={APPLICATION_STATUSES}
              onChange={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="currentStage"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Current Stage"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Recruiter screen, Online assessment"
            />
          )}
        />

        <Controller
          control={control}
          name="applicationMethod"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Application Method"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Company site, Referral, Email"
            />
          )}
        />

        <Controller
          control={control}
          name="resumeVersion"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Resume Version"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Resume_Backend_v3.pdf"
            />
          )}
        />

        <Controller
          control={control}
          name="coverLetterUsed"
          render={({ field: { onChange, value } }) => (
            <View
              style={[
                styles.switchRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  marginBottom: spacing.base,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                Cover Letter Included
              </Text>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            </View>
          )}
        />

        <Controller
          control={control}
          name="followUpAt"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Follow-up Date"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional"
            />
          )}
        />

        <Controller
          control={control}
          name="contactName"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Contact Person Name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Recruiter or hiring manager"
            />
          )}
        />

        <Controller
          control={control}
          name="contactEmail"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Contact Email"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="recruiter@company.com"
              error={errors.contactEmail?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="outcomeNotes"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Outcome Notes"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="Notes about this application..."
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Submit Application Record'}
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
  switchRow: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

