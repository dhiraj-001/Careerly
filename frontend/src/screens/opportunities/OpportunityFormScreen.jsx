import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View, LayoutAnimation, Platform, UIManager } from 'react-native';
import { z } from 'zod';
import * as opportunitiesApi from '../../api/opportunities.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/Buttons';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import {
  EMPLOYMENT_TYPES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  PRIORITIES,
  WORK_MODES,
} from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';
import { joinCommaSeparatedList, parseCommaSeparatedList } from '../../utils/format';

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

const opportunitySchema = z.object({
  title: z.string().trim().min(1, 'Role / title is required').max(200),
  companyName: z.string().trim().min(1, 'Company name is required').max(160),
  opportunityType: z.string(),
  workMode: z.string(),
  employmentType: z.string(),
  location: z.string().trim().max(160).optional(),
  sourceName: z.string().trim().max(120).optional(),
  sourceUrl: optionalHttpUrl,
  applicationUrl: optionalHttpUrl,
  deadline: z.string().nullable().optional(),
  priority: z.string(),
  status: z.string(),
  description: z.string().trim().max(15000).optional(),
  eligibility: z.string().trim().max(2000).optional(),
  requiredSkillsText: z.string().optional(),
  tagsText: z.string().optional(),
  nextAction: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(5000).optional(),
});

export function OpportunityFormScreen({ route, navigation }) {
  const existing = route.params?.opportunity;
  const isEditing = Boolean(existing?._id);
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;

  const [showMore, setShowMore] = useState(isEditing);
  const [serverError, setServerError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: existing?.title || '',
      companyName: existing?.companyName || '',
      opportunityType: existing?.opportunityType || 'JOB',
      workMode: existing?.workMode || 'NOT_SPECIFIED',
      employmentType: existing?.employmentType || 'NOT_SPECIFIED',
      location: existing?.location || '',
      sourceName: existing?.sourceName || '',
      sourceUrl: existing?.sourceUrl || '',
      applicationUrl: existing?.applicationUrl || '',
      deadline: existing?.deadlineLocalDate || (existing?.deadline ? existing.deadline.slice(0, 10) : null),
      priority: existing?.priority || 'MEDIUM',
      status: existing?.status || 'SAVED',
      description: existing?.description || '',
      eligibility: existing?.eligibility || '',
      requiredSkillsText: joinCommaSeparatedList(existing?.requiredSkills),
      tagsText: joinCommaSeparatedList(existing?.tags),
      nextAction: existing?.nextAction || '',
      notes: existing?.notes || '',
    },
  });

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEditing
        ? opportunitiesApi.updateOpportunity(existing._id, payload)
        : opportunitiesApi.createOpportunity(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Failed to save opportunity');
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    const payload = {
      title: values.title.trim(),
      companyName: values.companyName.trim(),
      opportunityType: values.opportunityType,
      workMode: values.workMode,
      employmentType: values.employmentType,
      location: values.location?.trim() || null,
      sourceName: values.sourceName?.trim() || null,
      sourceUrl: values.sourceUrl?.trim() || null,
      applicationUrl: values.applicationUrl?.trim() || null,
      deadline: values.deadline || null,
      priority: values.priority,
      status: values.status,
      description: values.description?.trim() || null,
      eligibility: values.eligibility?.trim() || null,
      requiredSkills: parseCommaSeparatedList(values.requiredSkillsText),
      tags: parseCommaSeparatedList(values.tagsText),
      nextAction: values.nextAction?.trim() || null,
      notes: values.notes?.trim() || null,
    };
    mutation.mutate(payload);
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Opportunity' : 'Save Opportunity'}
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
              label="Role / Title"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Backend Engineering Intern"
              error={errors.title?.message}
            />
          )}
        />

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
              placeholder="e.g. Acme Corp"
              error={errors.companyName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="opportunityType"
          render={({ field: { onChange, value } }) => (
            <SelectField
              label="Opportunity Type"
              value={value}
              options={OPPORTUNITY_TYPES}
              onChange={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="deadline"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Application Deadline"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional — leave empty if unknown"
              helperText="Saved as a date-only deadline in your timezone."
            />
          )}
        />

        <Controller
          control={control}
          name="workMode"
          render={({ field: { onChange, value } }) => (
            <SelectField label="Work Mode" value={value} options={WORK_MODES} onChange={onChange} />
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
              placeholder="e.g. Bengaluru, Remote"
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
          name="applicationUrl"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Application URL"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://..."
              error={errors.applicationUrl?.message}
            />
          )}
        />

        <Pressable
          onPress={() => {
            if (Platform.OS === 'android') {
              UIManager.setLayoutAnimationEnabledExperimental?.(true);
            }
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setShowMore((prev) => !prev);
          }}
          style={[
            styles.moreToggle,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              marginBottom: spacing.base,
            },
          ]}
        >
          <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>More details</Text>
          {showMore ? (
            <ChevronUp size={18} color={colors.textSecondary} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} />
          )}
        </Pressable>

        {showMore ? (
          <View>
            <Controller
              control={control}
              name="status"
              render={({ field: { onChange, value } }) => (
                <SelectField
                  label="Status"
                  value={value}
                  options={OPPORTUNITY_STATUSES}
                  onChange={onChange}
                />
              )}
            />

            <Controller
              control={control}
              name="employmentType"
              render={({ field: { onChange, value } }) => (
                <SelectField
                  label="Employment Type"
                  value={value}
                  options={EMPLOYMENT_TYPES}
                  onChange={onChange}
                />
              )}
            />

            <Controller
              control={control}
              name="sourceName"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Source Name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="e.g. LinkedIn, Careers Page, Referral"
                />
              )}
            />

            <Controller
              control={control}
              name="sourceUrl"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Source URL"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="none"
                  keyboardType="url"
                  placeholder="https://..."
                  error={errors.sourceUrl?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="requiredSkillsText"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Required Skills"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Comma-separated (e.g. Node.js, MongoDB)"
                />
              )}
            />

            <Controller
              control={control}
              name="tagsText"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Tags"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Comma-separated (e.g. summer-2027, backend)"
                />
              )}
            />

            <Controller
              control={control}
              name="eligibility"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Eligibility"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  multiline
                  placeholder="Graduation year, GPA, degree requirements..."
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
                  placeholder="Role summary..."
                />
              )}
            />

            <Controller
              control={control}
              name="nextAction"
              render={({ field: { onChange, onBlur, value } }) => (
                <FormField
                  label="Next Action"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="e.g. Tailor resume before applying"
                />
              )}
            />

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
                  placeholder="Personal notes..."
                />
              )}
            />
          </View>
        ) : null}

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save Opportunity'}
          onPress={handleSubmit(onSubmit)}
          loading={mutation.isPending}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  errorBox: {
    padding: 12,
  },
  moreToggle: {
    minHeight: 46,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

