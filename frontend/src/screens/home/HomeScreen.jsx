import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Bookmark,
  Building2,
  Calendar,
  FileText,
  GraduationCap,
  Link2,
  Plus,
  Search,
  User as UserIcon,
  Video,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as dashboardApi from '../../api/dashboard.api';
import * as opportunitiesApi from '../../api/opportunities.api';
import * as remindersApi from '../../api/reminders.api';
import { AnimatedFadeIn } from '../../components/AnimatedFadeIn';
import { BottomSheet } from '../../components/BottomSheet';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExamCard } from '../../components/ExamCard';
import { GlassCard } from '../../components/GlassCard';
import { InterviewCard } from '../../components/InterviewCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { OpportunityCard } from '../../components/OpportunityCard';
import { ReminderCard } from '../../components/ReminderCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { formatCompactToday, getGreeting } from '../../utils/date';

export function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, typography, radius } = theme;
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: dashboardApi.getDashboardSummary,
  });

  const overdueRemindersQuery = useQuery({
    queryKey: ['reminders', 'overdue', { limit: 3 }],
    queryFn: () => remindersApi.getOverdueReminders({ limit: 3 }),
  });

  const upcomingRemindersQuery = useQuery({
    queryKey: ['reminders', 'upcoming', { days: 7, limit: 3 }],
    queryFn: () => remindersApi.getUpcomingReminders({ days: 7, limit: 3 }),
  });

  const upcomingDeadlinesQuery = useQuery({
    queryKey: ['opportunities', 'upcoming-deadlines', { days: 7, limit: 3 }],
    queryFn: () => opportunitiesApi.getUpcomingDeadlines({ days: 7, limit: 3 }),
  });

  const overdueDeadlinesQuery = useQuery({
    queryKey: ['opportunities', 'overdue-deadlines', { limit: 3 }],
    queryFn: () => opportunitiesApi.getOverdueDeadlines({ limit: 3 }),
  });

  const isLoading = summaryQuery.isLoading;
  const isError = summaryQuery.isError;
  const isRefreshing =
    summaryQuery.isRefetching ||
    overdueRemindersQuery.isRefetching ||
    upcomingDeadlinesQuery.isRefetching;

  const onRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
    queryClient.invalidateQueries({ queryKey: ['opportunities'] });
  };

  const summary = summaryQuery.data;
  const counts = summary?.counts || {};
  const overdueReminders = overdueRemindersQuery.data?.items || [];
  const overdueDeadlines = overdueDeadlinesQuery.data?.items || [];
  const upcomingReminders = upcomingRemindersQuery.data?.items || [];
  const upcomingDeadlines = upcomingDeadlinesQuery.data?.items || [];
  const upcomingInterviews = summary?.upcomingInterviews || [];
  const upcomingExams = summary?.upcomingExams || [];
  const recentOpportunities = summary?.recentlyAddedOpportunities || [];

  const hasAttentionItems =
    overdueReminders.length > 0 || overdueDeadlines.length > 0 || (counts.followUpsDue || 0) > 0;
  const hasUpcomingItems =
    upcomingReminders.length > 0 ||
    upcomingDeadlines.length > 0 ||
    upcomingInterviews.length > 0 ||
    upcomingExams.length > 0;

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={{ padding: spacing.base, paddingBottom: 112 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      >
        {/* Top Greeting & Actions */}
        <View style={styles.topBar}>
          <View style={styles.greetingWrap}>
            <Text style={[typography.meta, { color: colors.textSecondary }]}>
              {formatCompactToday(new Date(), user?.timezone)}
            </Text>
            <Text numberOfLines={1} style={[typography.screenTitle, { color: colors.textPrimary }]}>
              {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <IconButton
              accessibilityLabel="Search"
              icon={<Search size={19} color={colors.textPrimary} />}
              onPress={() => navigation.navigate('Search')}
            />
            <IconButton
              accessibilityLabel="Quick add"
              icon={<Plus size={20} color={colors.accent} />}
              onPress={() => setQuickAddOpen(true)}
            />
            <IconButton
              accessibilityLabel="Profile and settings"
              icon={<UserIcon size={19} color={colors.textPrimary} />}
              onPress={() => navigation.navigate('Profile')}
            />
          </View>
        </View>

        {isLoading ? (
          <LoadingSkeleton count={3} style={{ marginTop: spacing.base }} />
        ) : isError ? (
          <ErrorState
            message={summaryQuery.error?.message}
            onRetry={onRefresh}
            style={{ marginTop: spacing.base }}
          />
        ) : (
          <AnimatedFadeIn>
            {/* Compact Glass Summary Card */}
            <GlassCard style={{ marginTop: spacing.base }}>
              <View style={styles.summaryRow}>
                <Pressable
                  style={styles.summaryMetric}
                  onPress={() => navigation.navigate('OpportunitiesTab')}
                >
                  <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                    {counts.totalSavedOpportunities ?? 0}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textSecondary }]}>
                    Saved Roles
                  </Text>
                </Pressable>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <Pressable
                  style={styles.summaryMetric}
                  onPress={() => navigation.navigate('ApplicationsTab')}
                >
                  <Text style={[styles.metricValue, { color: colors.accent }]}>
                    {counts.totalApplications ?? 0}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textSecondary }]}>
                    Applications
                  </Text>
                </Pressable>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <Pressable
                  style={styles.summaryMetric}
                  onPress={() => navigation.navigate('Interviews')}
                >
                  <Text style={[styles.metricValue, { color: colors.success }]}>
                    {counts.upcomingInterviews ?? 0}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textSecondary }]}>
                    Interviews
                  </Text>
                </Pressable>
              </View>
            </GlassCard>

            {/* Highlighted Quick Access Grid */}
            <View style={{ marginTop: spacing.lg }}>
              <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
                Track &amp; Prepare
              </Text>
              <View style={styles.quickGrid}>
                <Pressable
                  onPress={() => navigation.navigate('Exams')}
                  accessibilityRole="button"
                  accessibilityLabel="Applied Exams"
                  style={({ pressed }) => [
                    styles.quickTileCard,
                    theme.shadowCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.lg,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBadge, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
                    <GraduationCap size={19} color={colors.accent} />
                  </View>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Applied Exams</Text>
                  <Text style={[typography.meta, { color: colors.accent }]}>
                    {counts.upcomingExams ?? 0} upcoming
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('Watchlist')}
                  accessibilityRole="button"
                  accessibilityLabel="Company Watchlist"
                  style={({ pressed }) => [
                    styles.quickTileCard,
                    theme.shadowCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.lg,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBadge, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
                    <Building2 size={19} color={colors.accent} />
                  </View>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Watchlist</Text>
                  <Text style={[typography.meta, { color: colors.textSecondary }]}>
                    {counts.activeCompanyWatches ?? 0} companies
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('Interviews')}
                  accessibilityRole="button"
                  accessibilityLabel="Interviews"
                  style={({ pressed }) => [
                    styles.quickTileCard,
                    theme.shadowCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.lg,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBadge, { backgroundColor: colors.successSoft, borderRadius: radius.md }]}>
                    <Video size={19} color={colors.success} />
                  </View>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Interviews</Text>
                  <Text style={[typography.meta, { color: colors.success }]}>
                    {counts.upcomingInterviews ?? 0} scheduled
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('Notes')}
                  accessibilityRole="button"
                  accessibilityLabel="Notes"
                  style={({ pressed }) => [
                    styles.quickTileCard,
                    theme.shadowCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.lg,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBadge, { backgroundColor: colors.warningSoft, borderRadius: radius.md }]}>
                    <FileText size={19} color={colors.warning} />
                  </View>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Notes</Text>
                  <Text style={[typography.meta, { color: colors.textSecondary }]}>
                    Prep &amp; research
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('Vault')}
                  accessibilityRole="button"
                  accessibilityLabel="Links and Resumes"
                  style={({ pressed }) => [
                    styles.quickTileCard,
                    theme.shadowCard,
                    {
                      width: '100%',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.lg,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBadge, { backgroundColor: colors.accentSoft, borderRadius: radius.md, marginBottom: 0 }]}>
                    <Link2 size={19} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Links &amp; Resumes</Text>
                    <Text style={[typography.meta, { color: colors.textSecondary }]}>
                      GitHub, LinkedIn, Portfolio &amp; Drive resumes (1-tap copy)
                    </Text>
                  </View>
                </Pressable>
              </View>
            </View>

            {/* Needs Attention */}
            <View style={{ marginTop: spacing.xl }}>
              <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
                Needs Attention
              </Text>
              {!hasAttentionItems ? (
                <GlassCard padded>
                  <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
                    You&apos;re all caught up—no overdue reminders or past-due deadlines.
                  </Text>
                </GlassCard>
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {overdueReminders.map((rem) => (
                    <ReminderCard
                      key={rem._id}
                      item={rem}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('ReminderDetail', { id: rem._id })}
                    />
                  ))}
                  {overdueDeadlines.map((opp) => (
                    <OpportunityCard
                      key={opp._id}
                      item={opp}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('OpportunityDetail', { id: opp._id })}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* Coming Up */}
            <View style={{ marginTop: spacing.xl }}>
              <Text style={[typography.sectionHeading, { color: colors.textPrimary, marginBottom: spacing.sm }]}>
                Coming Up
              </Text>
              {!hasUpcomingItems ? (
                <EmptyState
                  icon={<Calendar size={20} color={colors.accent} />}
                  title="Nothing scheduled yet"
                  description="Add a reminder or save an opportunity with a deadline to see it here."
                  actionLabel="Add Reminder"
                  onAction={() => navigation.navigate('ReminderForm')}
                />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {upcomingExams.map((exam) => (
                    <ExamCard
                      key={exam._id}
                      item={exam}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('ExamForm', { exam })}
                    />
                  ))}
                  {upcomingInterviews.map((iv) => (
                    <InterviewCard
                      key={iv._id}
                      item={iv}
                      onPress={() => navigation.navigate('Interviews')}
                    />
                  ))}
                  {upcomingReminders.map((rem) => (
                    <ReminderCard
                      key={rem._id}
                      item={rem}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('ReminderDetail', { id: rem._id })}
                    />
                  ))}
                  {upcomingDeadlines.map((opp) => (
                    <OpportunityCard
                      key={opp._id}
                      item={opp}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('OpportunityDetail', { id: opp._id })}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* Recently Saved */}
            <View style={{ marginTop: spacing.xl }}>
              <View style={styles.sectionRow}>
                <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
                  Recently Saved
                </Text>
                <Pressable onPress={() => navigation.navigate('OpportunitiesTab')}>
                  <Text style={[typography.bodySmall, { color: colors.accent, fontWeight: '600' }]}>
                    See all
                  </Text>
                </Pressable>
              </View>
              {recentOpportunities.length === 0 ? (
                <EmptyState
                  icon={<Bookmark size={20} color={colors.accent} />}
                  title="No saved opportunities yet"
                  description="Save job or internship ads you discover to review or apply later."
                  actionLabel="Add Opportunity"
                  onAction={() => navigation.navigate('OpportunityForm')}
                />
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {recentOpportunities.map((opp) => (
                    <OpportunityCard
                      key={opp._id}
                      item={opp}
                      timeZone={user?.timezone}
                      onPress={() => navigation.navigate('OpportunityDetail', { id: opp._id })}
                    />
                  ))}
                </View>
              )}
            </View>
          </AnimatedFadeIn>
        )}
      </ScrollView>

      {/* Quick Add Sheet */}
      <BottomSheet
        visible={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        title="Quick Add"
      >
        <View style={{ gap: spacing.sm }}>
          <Pressable
            onPress={() => {
              setQuickAddOpen(false);
              navigation.navigate('OpportunityForm');
            }}
            style={[styles.quickAddRow, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          >
            <Bookmark size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Save Opportunity</Text>
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                Record a job or internship ad for later
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              setQuickAddOpen(false);
              navigation.navigate('ReminderForm');
            }}
            style={[styles.quickAddRow, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          >
            <Bell size={18} color={colors.warning} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Add Reminder</Text>
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                Set a reminder with or without an opportunity
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              setQuickAddOpen(false);
              navigation.navigate('ExamForm');
            }}
            style={[styles.quickAddRow, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          >
            <GraduationCap size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Add Applied Exam</Text>
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                Record exam date, syllabus &amp; preparation notes
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => {
              setQuickAddOpen(false);
              navigation.navigate('WatchForm');
            }}
            style={[styles.quickAddRow, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          >
            <Building2 size={18} color={colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>Watch Company</Text>
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                Track a future advertisement before it&apos;s posted
              </Text>
            </View>
          </Pressable>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  greetingWrap: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryMetric: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    height: 32,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickTileCard: {
    width: '48.3%',
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  quickIconBadge: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
  },
});

