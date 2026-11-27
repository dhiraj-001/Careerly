import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Edit3, FileText, Trash2, Video } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as applicationsApi from '../../api/applications.api';
import * as interviewsApi from '../../api/interviews.api';
import { AppHeader } from '../../components/AppHeader';
import { BottomSheet } from '../../components/BottomSheet';
import { IconButton, PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorState } from '../../components/ErrorState';
import { GlassCard } from '../../components/GlassCard';
import { InterviewCard } from '../../components/InterviewCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { APPLICATION_STATUSES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDateShort, formatDateTime } from '../../utils/date';

export function ApplicationDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;

  const [statusSheetOpen, setStatusSheetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const appQuery = useQuery({
    queryKey: ['applications', 'detail', id],
    queryFn: () => applicationsApi.getApplication(id),
  });

  const interviewsQuery = useQuery({
    queryKey: ['interviews', 'list', { application: id }],
    queryFn: () => interviewsApi.listInterviews({ application: id, limit: 20 }),
  });

  const statusMutation = useMutation({
    mutationFn: (status) => applicationsApi.updateApplicationStatus(id, { status }),
    onSuccess: () => {
      setStatusSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => applicationsApi.deleteApplication(id),
    onSuccess: () => {
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
  });

  const app = appQuery.data;
  const opp = app?.opportunity || {};
  const interviews = interviewsQuery.data?.items || [];

  return (
    <ScreenContainer>
      <AppHeader
        title="Application"
        onBack={() => navigation.goBack()}
        rightAction={
          app ? (
            <IconButton
              accessibilityLabel="Edit application"
              icon={<Edit3 size={18} color={colors.textPrimary} />}
              onPress={() => navigation.navigate('ApplicationForm', { application: app })}
            />
          ) : null
        }
      />

      {appQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : appQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={appQuery.error?.message} onRetry={() => appQuery.refetch()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.base, paddingBottom: 40, gap: spacing.base }}>
          <GlassCard>
            <Text style={[typography.screenTitle, { fontSize: 22, lineHeight: 28, color: colors.textPrimary }]}>
              {opp.title || 'Application'}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
              {opp.companyName || 'Unknown Company'}
            </Text>

            <View style={[styles.badgeRow, { marginTop: spacing.md }]}>
              <StatusBadge status={app.status} />
              {app.attemptNumber > 1 ? (
                <Text style={[typography.meta, { color: colors.textSecondary }]}>
                  Attempt #{app.attemptNumber}
                </Text>
              ) : null}
            </View>

            <View style={[styles.infoGrid, { marginTop: spacing.base }]}>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                Applied Date:{' '}
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                  {formatDateShort(app.appliedAt, user?.timezone)}
                </Text>
              </Text>
              {app.currentStage ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Current Stage: <Text style={{ color: colors.textPrimary }}>{app.currentStage}</Text>
                </Text>
              ) : null}
              {app.applicationMethod ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Method: <Text style={{ color: colors.textPrimary }}>{app.applicationMethod}</Text>
                </Text>
              ) : null}
              {app.resumeVersion ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Resume: <Text style={{ color: colors.textPrimary }}>{app.resumeVersion}</Text>
                </Text>
              ) : null}
              {app.followUpAt ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  Follow-up:{' '}
                  <Text style={{ color: colors.warning, fontWeight: '600' }}>
                    {formatDateShort(app.followUpAt, user?.timezone)}
                  </Text>
                </Text>
              ) : null}
            </View>
          </GlassCard>

          <PrimaryButton title="Update Status" onPress={() => setStatusSheetOpen(true)} />

          <View style={styles.actionPair}>
            <SecondaryButton
              title="Add Interview"
              icon={<Video size={16} color={colors.textPrimary} />}
              onPress={() => navigation.navigate('InterviewForm', { applicationId: app._id })}
              style={{ flex: 1 }}
            />
            <SecondaryButton
              title="Follow-up Reminder"
              icon={<Bell size={16} color={colors.textPrimary} />}
              onPress={() =>
                navigation.navigate('ReminderForm', {
                  applicationId: app._id,
                  opportunityId: opp._id,
                })
              }
              style={{ flex: 1 }}
            />
          </View>

          <SecondaryButton
            title="Add Note"
            icon={<FileText size={16} color={colors.textPrimary} />}
            onPress={() =>
              navigation.navigate('NoteForm', {
                relatedEntityType: 'APPLICATION',
                applicationId: app._id,
              })
            }
          />

          {app.contactPerson?.name || app.contactPerson?.email ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.base },
              ]}
            >
              <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: 6 }]}>
                Contact Person
              </Text>
              {app.contactPerson.name ? (
                <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                  {app.contactPerson.name}
                  {app.contactPerson.role ? ` (${app.contactPerson.role})` : ''}
                </Text>
              ) : null}
              {app.contactPerson.email ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  {app.contactPerson.email}
                </Text>
              ) : null}
              {app.contactPerson.phone ? (
                <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                  {app.contactPerson.phone}
                </Text>
              ) : null}
            </View>
          ) : null}

          {app.outcomeNotes ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.base },
              ]}
            >
              <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
                Outcome Notes
              </Text>
              <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                {app.outcomeNotes}
              </Text>
            </View>
          ) : null}

          {/* Interviews */}
          <View style={{ gap: spacing.sm }}>
            <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
              Interviews ({interviews.length})
            </Text>
            {interviews.map((iv) => (
              <InterviewCard
                key={iv._id}
                item={iv}
                onPress={() => navigation.navigate('InterviewForm', { interview: iv })}
              />
            ))}
          </View>

          {/* Status History */}
          {app.statusHistory?.length > 0 ? (
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.base },
              ]}
            >
              <Text style={[typography.cardTitle, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
                Status History
              </Text>
              <View style={{ gap: 10 }}>
                {app.statusHistory.map((entry, idx) => (
                  <View key={idx} style={styles.historyRow}>
                    <StatusBadge status={entry.status} />
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.meta, { color: colors.textSecondary }]}>
                        {formatDateTime(entry.changedAt, user?.timezone)}
                      </Text>
                      {entry.note ? (
                        <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
                          {entry.note}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <SecondaryButton
            title="Delete Application"
            tone="danger"
            icon={<Trash2 size={16} color={colors.danger} />}
            onPress={() => setDeleteOpen(true)}
          />
        </ScrollView>
      )}

      <BottomSheet
        visible={statusSheetOpen}
        onClose={() => setStatusSheetOpen(false)}
        title="Update Application Status"
      >
        <View style={{ gap: 6 }}>
          {APPLICATION_STATUSES.map((s) => (
            <Pressable
              key={s.value}
              onPress={() => statusMutation.mutate(s.value)}
              style={[
                styles.statusOption,
                {
                  backgroundColor: app?.status === s.value ? colors.accentSoft : 'transparent',
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text
                style={[
                  typography.body,
                  {
                    color: app?.status === s.value ? colors.accent : colors.textPrimary,
                    fontWeight: app?.status === s.value ? '600' : '400',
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
        title="Delete Application"
        message="This deletes the application record. Your saved opportunity will remain intact."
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
  actionPair: {
    flexDirection: 'row',
    gap: 10,
  },
  sectionCard: {
    borderWidth: 1,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});

