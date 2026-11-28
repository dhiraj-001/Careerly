import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import * as examsApi from '../../api/exams.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateTimeField } from '../../components/DateTimeField';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { EXAM_STATUSES } from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';
import { toDateOnlyString } from '../../utils/date';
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

const examSchema = z.object({
  examName: z.string().trim().min(1, 'Exam name is required').max(200),
  conductingBody: z.string().trim().max(160).optional(),
  examDate: z.string().nullable().optional(),
  appliedAt: z.string().nullable().optional(),
  status: z.string(),
  registrationNumber: z.string().trim().max(120).optional(),
  examCenter: z.string().trim().max(200).optional(),
  officialUrl: optionalHttpUrl,
  admitCardUrl: optionalHttpUrl,
  syllabusTopicsText: z.string().optional(),
  preparationNotes: z.string().trim().max(5000).optional(),
});

export function ExamFormScreen({ route, navigation }) {
  const existing = route.params?.exam;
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
    resolver: zodResolver(examSchema),
    defaultValues: {
      examName: existing?.examName || '',
      conductingBody: existing?.conductingBody || '',
      examDate: existing?.examLocalDate || (existing?.examDate ? toDateOnlyString(existing.examDate) : null),
      appliedAt: existing?.appliedAt ? toDateOnlyString(existing.appliedAt) : toDateOnlyString(new Date()),
      status: existing?.status || 'APPLIED',
      registrationNumber: existing?.registrationNumber || '',
      examCenter: existing?.examCenter || '',
      officialUrl: existing?.officialUrl || '',
      admitCardUrl: existing?.admitCardUrl || '',
      syllabusTopicsText: joinCommaSeparatedList(existing?.syllabusTopics),
      preparationNotes: existing?.preparationNotes || '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing ? examsApi.updateExam(existing._id, payload) : examsApi.createExam(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save exam');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => examsApi.deleteExam(existing._id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    saveMutation.mutate({
      examName: values.examName.trim(),
      conductingBody: values.conductingBody?.trim() || null,
      examDate: values.examDate || null,
      appliedAt: values.appliedAt || null,
      status: values.status,
      registrationNumber: values.registrationNumber?.trim() || null,
      examCenter: values.examCenter?.trim() || null,
      officialUrl: values.officialUrl?.trim() || null,
      admitCardUrl: values.admitCardUrl?.trim() || null,
      syllabusTopics: parseCommaSeparatedList(values.syllabusTopicsText),
      preparationNotes: values.preparationNotes?.trim() || null,
    });
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader title={isEditing ? 'Edit Exam' : 'Add Applied Exam'} onBack={() => navigation.goBack()} />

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
          name="examName"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Exam Name"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. GATE CS 2027, TCS NQT"
              error={errors.examName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="conductingBody"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Conducting Body / Organization"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. IIT, NTA, TCS"
            />
          )}
        />

        <Controller
          control={control}
          name="examDate"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Exam Date"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional — leave empty if TBA"
              helperText="You will get a local notification 24h before the exam."
            />
          )}
        />

        <Controller
          control={control}
          name="appliedAt"
          render={({ field: { onChange, value } }) => (
            <DateTimeField
              label="Applied Date"
              mode="date"
              value={value}
              onChange={onChange}
              placeholder="Optional"
            />
          )}
        />

        <Controller
          control={control}
          name="status"
          render={({ field: { onChange, value } }) => (
            <SelectField label="Status" value={value} options={EXAM_STATUSES} onChange={onChange} />
          )}
        />

        <Controller
          control={control}
          name="registrationNumber"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Registration / Roll Number"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Optional"
            />
          )}
        />

        <Controller
          control={control}
          name="examCenter"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Exam Center / City"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Bengaluru"
            />
          )}
        />

        <Controller
          control={control}
          name="syllabusTopicsText"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Syllabus / Topics to Prepare"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Comma-separated (e.g. DSA, OS, Aptitude)"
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
              placeholder="What you prepared, mock test scores, revision notes..."
            />
          )}
        />

        <Controller
          control={control}
          name="officialUrl"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Official Exam URL"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://..."
              error={errors.officialUrl?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="admitCardUrl"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Admit Card URL"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://..."
              error={errors.admitCardUrl?.message}
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save Exam'}
          onPress={handleSubmit(onSubmit)}
          loading={saveMutation.isPending}
        />

        {isEditing ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            <SecondaryButton
              title="Add Study / Exam Reminder"
              icon={<Bell size={16} color={colors.textPrimary} />}
              onPress={() =>
                navigation.navigate('ReminderForm', {
                  title: `Prepare for ${existing.examName}`,
                })
              }
            />
            <SecondaryButton
              title="Delete Exam"
              tone="danger"
              icon={<Trash2 size={16} color={colors.danger} />}
              onPress={() => setDeleteOpen(true)}
            />
          </View>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Exam"
        message="Are you sure you want to remove this exam record?"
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

