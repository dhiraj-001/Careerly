import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { z } from 'zod';
import * as vaultApi from '../../api/vault.api';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FormField } from '../../components/FormField';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SelectField } from '../../components/SelectField';
import { VAULT_CATEGORIES } from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';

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

const vaultSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(160),
    category: z.string(),
    url: optionalHttpUrl,
    textValue: z.string().trim().max(5000).optional(),
    tag: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(2000).optional(),
    isPinned: z.boolean(),
  })
  .refine((d) => Boolean(d.url?.trim()) || Boolean(d.textValue?.trim()), {
    message: 'Enter a URL or text snippet to save',
    path: ['url'],
  });

export function VaultFormScreen({ route, navigation }) {
  const existing = route.params?.item;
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
    resolver: zodResolver(vaultSchema),
    defaultValues: {
      title: existing?.title || '',
      category: existing?.category || 'PROFILE',
      url: existing?.url || '',
      textValue: existing?.textValue || '',
      tag: existing?.tag || '',
      notes: existing?.notes || '',
      isPinned: Boolean(existing?.isPinned),
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEditing ? vaultApi.updateVaultItem(existing._id, payload) : vaultApi.createVaultItem(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vault'] });
      navigation.goBack();
    },
    onError: (err) => {
      setServerError(err.message || 'Unable to save item');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => vaultApi.deleteVaultItem(existing._id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['vault'] });
      navigation.goBack();
    },
  });

  const onSubmit = (values) => {
    setServerError('');
    saveMutation.mutate({
      title: values.title.trim(),
      category: values.category,
      url: values.url?.trim() || null,
      textValue: values.textValue?.trim() || null,
      tag: values.tag?.trim() || null,
      notes: values.notes?.trim() || null,
      isPinned: values.isPinned,
    });
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <AppHeader
        title={isEditing ? 'Edit Link / Resume' : 'Add Link / Resume'}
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
              placeholder="e.g. GitHub, LinkedIn, Backend Resume v3"
              error={errors.title?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <SelectField
              label="Category"
              value={value}
              options={VAULT_CATEGORIES}
              onChange={onChange}
            />
          )}
        />

        <Controller
          control={control}
          name="url"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="URL / Drive Link"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://github.com/username or Google Drive link"
              error={errors.url?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="textValue"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Text Snippet / Bio (Optional)"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="Short bio, elevator pitch, or referral message to copy..."
            />
          )}
        />

        <Controller
          control={control}
          name="tag"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Label / Version Tag"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Primary, Backend, v3"
            />
          )}
        />

        <Controller
          control={control}
          name="isPinned"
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
              <Text style={[typography.body, { color: colors.textPrimary }]}>Pin to top</Text>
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
          name="notes"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Notes"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              placeholder="Optional notes..."
            />
          )}
        />

        <PrimaryButton
          title={isEditing ? 'Save Changes' : 'Save to Vault'}
          onPress={handleSubmit(onSubmit)}
          loading={saveMutation.isPending}
        />

        {isEditing ? (
          <SecondaryButton
            title="Delete Item"
            tone="danger"
            icon={<Trash2 size={16} color={colors.danger} />}
            onPress={() => setDeleteOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Item"
        message="Are you sure you want to remove this saved link/resume?"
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
  switchRow: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

