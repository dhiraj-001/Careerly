import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit3, Trash2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as remindersApi from '../../api/reminders.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton, PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorState } from '../../components/ErrorState';
import { GlassCard } from '../../components/GlassCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { PriorityIndicator } from '../../components/PriorityIndicator';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { getEnumLabel, REMINDER_TYPES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDateOnlyLabel, formatDateTime } from '../../utils/date';

export function ReminderDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography } = theme;
  const [deleteOpen, setDeleteOpen] = useState(false);

  const remQuery = useQuery({
    queryKey: ['reminders', 'detail', id],
    queryFn: () => remindersApi.getReminder(id),
  });

  const completeMutation = useMutation({
    mutationFn: () => remindersApi.completeReminder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: () => remindersApi.dismissReminder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => remindersApi.deleteReminder(id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const rem = remQuery.data;

  return (
    <ScreenContainer>
      <AppHeader
        title="Reminder"
        onBack={() => navigation.goBack()}
        rightAction={
          rem ? (
            <IconButton
              accessibilityLabel="Edit reminder"
              icon={<Edit3 size={18} color={colors.textPrimary} />}
              onPress={() => navigation.navigate('ReminderForm', { reminder: rem })}
            />
          ) : null
        }
      />

      {remQuery.isLoading ? (
        <LoadingSkeleton count={2} style={{ padding: spacing.base }} />
      ) : remQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={remQuery.error?.message} onRetry={() => remQuery.refetch()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.base, gap: spacing.base }}>
          <GlassCard>
            <Text style={[typography.screenTitle, { fontSize: 22, lineHeight: 28, color: colors.textPrimary }]}>
              {rem.title}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
              {getEnumLabel(REMINDER_TYPES, rem.type)}
            </Text>

            <View style={[styles.badgeRow, { marginTop: spacing.md }]}>
              <StatusBadge
                status={rem.status}
                labelOverride={rem.isOverdue && rem.status === 'PENDING' ? 'Overdue' : undefined}
                toneOverride={rem.isOverdue && rem.status === 'PENDING' ? 'danger' : undefined}
              />
              <PriorityIndicator priority={rem.priority} />
            </View>

            <View style={{ marginTop: spacing.base, gap: 6 }}>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                Remind At:{' '}
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                  {rem.remindAtIsDateOnly && rem.remindAtLocalDate
                    ? formatDateOnlyLabel(rem.remindAtLocalDate)
                    : formatDateTime(rem.remindAt, user?.timezone)}
                </Text>
              </Text>
              {user?.timezone ? (
                <Text style={[typography.meta, { color: colors.textMuted }]}>
                  Timezone: {user.timezone}
                </Text>
              ) : null}
              {rem.description ? (
                <Text style={[typography.body, { color: colors.textPrimary, marginTop: spacing.sm }]}>
                  {rem.description}
                </Text>
              ) : null}
            </View>
          </GlassCard>

          {rem.opportunity ? (
            <SecondaryButton
              title={`Open Opportunity: ${rem.opportunity.title}`}
              onPress={() => navigation.navigate('OpportunityDetail', { id: rem.opportunity._id })}
            />
          ) : null}

          {rem.application ? (
            <SecondaryButton
              title="Open Linked Application"
              onPress={() => navigation.navigate('ApplicationDetail', { id: rem.application._id })}
            />
          ) : null}

          {rem.status === 'PENDING' ? (
            <View style={styles.actionPair}>
              <PrimaryButton
                title="Mark Complete"
                icon={<Check size={16} color="#FFFFFF" />}
                loading={completeMutation.isPending}
                onPress={() => completeMutation.mutate()}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                title="Dismiss"
                icon={<X size={16} color={colors.textPrimary} />}
                onPress={() => dismissMutation.mutate()}
                style={{ flex: 1 }}
              />
            </View>
          ) : null}

          <SecondaryButton
            title="Delete Reminder"
            tone="danger"
            icon={<Trash2 size={16} color={colors.danger} />}
            onPress={() => setDeleteOpen(true)}
          />
        </ScrollView>
      )}

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Reminder"
        message="Are you sure you want to delete this reminder?"
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionPair: {
    flexDirection: 'row',
    gap: 10,
  },
});

