import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as remindersApi from '../../api/reminders.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ReminderCard } from '../../components/ReminderCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { toDateOnlyString } from '../../utils/date';

const TABS = [
  { key: 'TODAY', label: 'Today' },
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function RemindersScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing } = theme;
  const [activeTab, setActiveTab] = useState('TODAY');

  const todayStr = toDateOnlyString(new Date());

  const query = useQuery({
    queryKey: ['reminders', 'tab', activeTab, todayStr],
    queryFn: () => {
      if (activeTab === 'TODAY') {
        return remindersApi.listReminders({
          status: 'PENDING',
          remindFrom: todayStr,
          remindTo: todayStr,
          limit: 50,
        });
      }
      if (activeTab === 'UPCOMING') {
        return remindersApi.getUpcomingReminders({ days: 30, limit: 50 });
      }
      if (activeTab === 'OVERDUE') {
        return remindersApi.getOverdueReminders({ limit: 50 });
      }
      return remindersApi.listReminders({ status: 'COMPLETED', sortOrder: 'desc', limit: 50 });
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id) => remindersApi.completeReminder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: (id) => remindersApi.dismissReminder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const items = query.data?.items || [];

  const emptyConfig = {
    TODAY: {
      title: 'No reminders due today',
      description: 'Check Upcoming for scheduled actions or add a new reminder.',
      actionLabel: 'View Upcoming',
      onAction: () => setActiveTab('UPCOMING'),
    },
    UPCOMING: {
      title: 'No upcoming reminders',
      description: 'Add a reminder to follow up, prepare documents, or check a company page.',
      actionLabel: 'Add Reminder',
      onAction: () => navigation.navigate('ReminderForm'),
    },
    OVERDUE: {
      title: 'No overdue reminders',
      description: 'Past-due reminders stay pending here until you complete or dismiss them.',
      actionLabel: 'Add Reminder',
      onAction: () => navigation.navigate('ReminderForm'),
    },
    COMPLETED: {
      title: 'No completed reminders yet',
      description: 'Completed reminders will appear here for your reference.',
    },
  }[activeTab];

  return (
    <ScreenContainer>
      <AppHeader
        title="Reminders"
        subtitle={user?.timezone ? `Timezone: ${user.timezone}` : 'Tasks & follow-ups'}
        rightAction={
          <IconButton
            accessibilityLabel="Add reminder"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('ReminderForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {TABS.map((t) => (
            <FilterChip
              key={t.key}
              label={t.label}
              active={activeTab === t.key}
              onPress={() => setActiveTab(t.key)}
            />
          ))}
        </ScrollView>
      </View>

      {query.isLoading ? (
        <LoadingSkeleton count={4} style={{ padding: spacing.base }} />
      ) : query.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            padding: spacing.base,
            paddingBottom: 112,
            gap: spacing.sm,
          }}
          refreshControl={
            <RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />
          }
          renderItem={({ item }) => (
            <ReminderCard
              item={item}
              timeZone={user?.timezone}
              onPress={() => navigation.navigate('ReminderDetail', { id: item._id })}
              onComplete={(rem) => completeMutation.mutate(rem._id)}
              onDismiss={(rem) => dismissMutation.mutate(rem._id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Bell size={20} color={colors.accent} />}
              title={emptyConfig.title}
              description={emptyConfig.description}
              actionLabel={emptyConfig.actionLabel}
              onAction={emptyConfig.onAction}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    gap: 8,
    paddingBottom: 6,
  },
});

