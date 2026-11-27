import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Bell,
  Bookmark,
  Briefcase,
  Edit3,
  ExternalLink,
  Trash2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as opportunitiesApi from '../../api/opportunities.api';
import * as remindersApi from '../../api/reminders.api';
import { AppHeader } from '../../components/AppHeader';
import { BottomSheet } from '../../components/BottomSheet';
import { IconButton, PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorState } from '../../components/ErrorState';
import { GlassCard } from '../../components/GlassCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { PriorityIndicator } from '../../components/PriorityIndicator';
import { ReminderCard } from '../../components/ReminderCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import {
  EMPLOYMENT_TYPES,
  getEnumLabel,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  WORK_MODES,
} from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDateOnlyLabel, formatDateShort } from '../../utils/date';
import { formatSalary, openExternalUrl } from '../../utils/format';

export function OpportunityDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;

  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const oppQuery = useQuery({
    queryKey: ['opportunities', 'detail', id],
    queryFn: () => opportunitiesApi.getOpportunity(id),
  });

  const remindersQuery = useQuery({
    queryKey: ['reminders', 'list', { opportunity: id }],
    queryFn: () => remindersApi.listReminders({ opportunity: id, limit: 20 }),
  });

  const bookmarkMutation = useMutation({
    mutationFn: (next) => opportunitiesApi.toggleOpportunityBookmark(id, next),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status) => opportunitiesApi.updateOpportunityStatus(id, status),
    onSuccess: () => {
      setStatusSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => opportunitiesApi.deleteOpportunity(id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const opp = oppQuery.data;
  const relatedReminders = remindersQuery.data?.items || [];

  const deadlineDisplay = opp?.deadline
    ? opp.deadlineIsDateOnly && opp.deadlineLocalDate
      ? formatDateOnlyLabel(opp.deadlineLocalDate)
      : formatDateShort(opp.deadline, user?.timezone)
    : 'No deadline added';

  const salaryDisplay = opp ? formatSalary(opp.salary) : null;

  return (
    <ScreenContainer>
      <AppHeader
        title="Opportunity"
        onBack={() => navigation.goBack()}
        rightAction={
          opp ? (
            <>
              <IconButton
                accessibilityLabel={opp.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                icon={
                  <Bookmark
                    size={18}
                    color={opp.isBookmarked ? colors.accent : colors.textPrimary}
                    fill={opp.isBookmarked ? colors.accent : 'transparent'}
                  />
                }
                onPress={() => bookmarkMutation.mutate(!opp.isBookmarked)}
              />
              <IconButton
                accessibilityLabel="Edit opportunity"
                icon={<Edit3 size={18} color={colors.textPrimary} />}
                onPress={() => navigation.navigate('OpportunityForm', { opportunity: opp })}
              />
            </>
          ) : null
        }
      />

      {oppQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : oppQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={oppQuery.error?.message} onRetry={() => oppQuery.refetch()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.base, paddingBottom: 40, gap: spacing.base }}>
          <GlassCard>
            <Text style={[typography.screenTitle, { fontSize: 22, lineHeight: 28, color: colors.textPrimary }]}>
              {opp.title}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {opp.companyName} · {getEnumLabel(OPPORTUNITY_TYPES, opp.opportunityType)}
            </Text>

            <View style={[styles.badgeRow, { marginTop: spacing.md }]}>
              <StatusBadge status={opp.status} />
              <PriorityIndicator priority={opp.priority} />
            </View>

            <View style={[styles.infoGrid, { marginTop: spacing.base }]}>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                Deadline: <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{deadlineDisplay}</Text>
              </Text>
              {opp.location ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Location: <Text style={{ color: colors.textPrimary }}>{opp.location}</Text>
                </Text>
              ) : null}
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                Work Mode: <Text style={{ color: colors.textPrimary }}>{getEnumLabel(WORK_MODES, opp.workMode)}</Text>
              </Text>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                Employment: <Text style={{ color: colors.textPrimary }}>{getEnumLabel(EMPLOYMENT_TYPES, opp.employmentType)}</Text>
              </Text>
              {salaryDisplay ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Compensation: <Text style={{ color: colors.textPrimary }}>{salaryDisplay}</Text>
                </Text>
              ) : null}
            </View>

            {(opp.sourceUrl || opp.applicationUrl) ? (
              <View style={[styles.linkRow, { marginTop: spacing.base }]}>
                {opp.sourceUrl ? (
                  <SecondaryButton
                    title={opp.sourceName || 'Source Link'}
                    icon={<ExternalLink size={15} color={colors.accent} />}
                    onPress={() => openExternalUrl(opp.sourceUrl)}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {opp.applicationUrl ? (
                  <SecondaryButton
                    title="Apply Link"
                    icon={<ExternalLink size={15} color={colors.accent} />}
                    onPress={() => openExternalUrl(opp.applicationUrl)}
                    style={{ flex: 1 }}
                  />
                ) : null}
              </View>
            ) : null}
          </GlassCard>

          {/* Primary Actions */}
          <View style={{ gap: spacing.sm }}>
            {opp.status !== 'APPLIED' ? (
              <PrimaryButton
                title="Mark as Applied"
                icon={<Briefcase size={17} color="#FFFFFF" />}
                onPress={() => navigation.navigate('ApplicationForm', { opportunity: opp })}
              />
            ) : null}
            <View style={styles.actionPair}>
              <SecondaryButton
                title="Add Reminder"
                icon={<Bell size={16} color={colors.textPrimary} />}
                onPress={() => navigation.navigate('ReminderForm', { opportunityId: opp._id })}
                style={{ flex: 1 }}
              />
              <SecondaryButton
                title="Change Status"
                onPress={() => setStatusSheetOpen(true)}
                style={{ flex: 1 }}
              />
            </View>
          </View>

          {opp.description || opp.eligibility || opp.notes ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.base },
              ]}
            >
              {opp.description ? (
                <View style={{ marginBottom: spacing.md }}>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
                    Description
                  </Text>
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    {opp.description}
                  </Text>
                </View>
              ) : null}
              {opp.eligibility ? (
                <View style={{ marginBottom: spacing.md }}>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
                    Eligibility
                  </Text>
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    {opp.eligibility}
                  </Text>
                </View>
              ) : null}
              {opp.notes ? (
                <View>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
                    Notes
                  </Text>
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    {opp.notes}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {opp.requiredSkills?.length > 0 ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.base },
              ]}
            >
              <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
                Required Skills
              </Text>
              <View style={styles.tagWrap}>
                {opp.requiredSkills.map((skill) => (
                  <View
                    key={skill}
                    style={[styles.tag, { backgroundColor: colors.accentSoft, borderRadius: radius.sm }]}
                  >
                    <Text style={[typography.meta, { color: colors.accent }]}>{skill}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Related Reminders */}
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
              Related Reminders ({relatedReminders.length})
            </Text>
            {relatedReminders.map((rem) => (
              <ReminderCard
                key={rem._id}
                item={rem}
                timeZone={user?.timezone}
                onPress={() => navigation.navigate('ReminderDetail', { id: rem._id })}
              />
            ))}
          </View>

          <View style={styles.actionPair}>
            <SecondaryButton
              title="Archive"
              icon={<Archive size={16} color={colors.textPrimary} />}
              onPress={() => statusMutation.mutate('ARCHIVED')}
              style={{ flex: 1 }}
            />
            <SecondaryButton
              title="Delete"
              tone="danger"
              icon={<Trash2 size={16} color={colors.danger} />}
              onPress={() => setDeleteOpen(true)}
              style={{ flex: 1 }}
            />
          </View>
        </ScrollView>
      )}

      <BottomSheet
        visible={statusSheetOpen}
        onClose={() => setStatusSheetOpen(false)}
        title="Update Status"
      >
        <View style={{ gap: 6 }}>
          {OPPORTUNITY_STATUSES.map((s) => (
            <Pressable
              key={s.value}
              onPress={() => statusMutation.mutate(s.value)}
              style={[
                styles.statusOption,
                {
                  backgroundColor: opp?.status === s.value ? colors.accentSoft : 'transparent',
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text
                style={[
                  typography.body,
                  {
                    color: opp?.status === s.value ? colors.accent : colors.textPrimary,
                    fontWeight: opp?.status === s.value ? '600' : '400',
                  },
                ]}
              >
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete Opportunity"
        message="Are you sure you want to delete this saved opportunity? This cannot be undone."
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
  infoGrid: {
    gap: 6,
  },
  linkRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionPair: {
    flexDirection: 'row',
    gap: 10,
  },
  sectionCard: {
    borderWidth: 1,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});

