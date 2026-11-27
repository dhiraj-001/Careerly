import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { GlassCard } from './GlassCard';

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onCancel} />
        <GlassCard style={styles.dialog} intensity={70}>
          <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>{title}</Text>
          {message ? (
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
              {message}
            </Text>
          ) : null}
          <View style={[styles.actions, { marginTop: spacing.lg }]}>
            <SecondaryButton title={cancelLabel} onPress={onCancel} style={{ flex: 1 }} />
            <PrimaryButton
              title={confirmLabel}
              onPress={onConfirm}
              tone={tone}
              loading={loading}
              style={{ flex: 1 }}
            />
          </View>
        </GlassCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});

