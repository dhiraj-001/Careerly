import { useQuery } from '@tanstack/react-query';
import { Plus, Video } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import * as interviewsApi from '../../api/interviews.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { InterviewCard } from '../../components/InterviewCard';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useTheme } from '../../context/ThemeContext';

export function InterviewsScreen({ navigation }) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const interviewsQuery = useQuery({
    queryKey: ['interviews', 'list', { sortBy: 'scheduledAt', sortOrder: 'asc' }],
    queryFn: () =>
      interviewsApi.listInterviews({ sortBy: 'scheduledAt', sortOrder: 'asc', limit: 100 }),
  });

  // Sort upcoming (SCHEDULED/RESCHEDULED) first, then completed/cancelled
  const sortedItems = useMemo(() => {
    const raw = interviewsQuery.data?.items || [];
    const active = raw.filter((i) => i.status === 'SCHEDULED' || i.status === 'RESCHEDULED');
    const past = raw.filter((i) => i.status !== 'SCHEDULED' && i.status !== 'RESCHEDULED');
    return [...active, ...past];
  }, [interviewsQuery.data]);

  return (
    <ScreenContainer>
      <AppHeader
        title="Interviews"
        subtitle="Upcoming & past rounds"
        onBack={() => navigation.goBack()}
        rightAction={
          <IconButton
            accessibilityLabel="Add interview"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('InterviewForm')}
          />
        }
      />

      {interviewsQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : interviewsQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState
            message={interviewsQuery.error?.message}
            onRetry={() => interviewsQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={sortedItems}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            padding: spacing.base,
            paddingBottom: 40,
            gap: spacing.sm,
          }}
          refreshControl={
            <RefreshControl
              refreshing={interviewsQuery.isRefetching}
              onRefresh={() => interviewsQuery.refetch()}
            />
          }
          renderItem={({ item }) => (
            <InterviewCard
              item={item}
              onPress={() => navigation.navigate('InterviewForm', { interview: item })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Video size={20} color={colors.accent} />}
              title="No interviews scheduled"
              description="Add an interview round from any submitted application."
              actionLabel="Add Interview"
              onAction={() => navigation.navigate('InterviewForm')}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

