import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import * as notesApi from '../../api/notes.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useTheme } from '../../context/ThemeContext';

const noteSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  content: z.string().trim().min(1, 'Content is required').max(20000),
});

export function NoteFormScreen({ route, navigation }) {
  const existing = route.params?.note;
  const relatedEntityType =
    existing?.relatedEntityType || route.params?.relatedEntityType || 'GENERAL';
  const opportunityId = existing?.opportunity?._id || existing?.opportunity || route.params?.opportunityId || null;
  const applicationId = existing?.application?._id || existing?.application || route.params?.applicationId || null;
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
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: existing?.title || '',
      content: existing?.content || '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing ? notesApi.updateNote(existing._id, payload) : notesApi.createNote(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save note');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => notesApi.deleteNote(existing._id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      navigation.goBack();
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    saveMutation.mutate({
      title: values.title.trim(),
      content: values.content.trim(),
      relatedEntityType,
      opportunity: opportunityId,
      application: applicationId,
    });
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader title={isEditing ? 'Edit Note' : 'New Note'} onBack={() => navigation.goBack()} />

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
              placeholder="Note title"
              error={errors.title?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="content"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Content"
              required
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              inputStyle={{ minHeight: 180 }}
              placeholder="Write your notes here..."
              error={errors.content?.message}
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save Note'}
          onPress={handleSubmit(onSubmit)}
          loading={saveMutation.isPending}
        />

        {isEditing ? (
          <SecondaryButton
            title="Delete Note"
            tone="danger"
            icon={<Trash2 size={16} color={colors.danger} />}
            onPress={() => setDeleteOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Note"
        message="Are you sure you want to delete this note?"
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

