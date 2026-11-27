import { useInfiniteQuery } from '@tanstack/react-query';
import { Briefcase, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as applicationsApi from '../../api/applications.api';
import { AppHeader } from '../../components/AppHeader';
import { ApplicationCard } from '../../components/ApplicationCard';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { APPLICATION_STATUSES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';

export function ApplicationsScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 350);
  const [statusFilter, setStatusFilter] = useState('');

  const queryParams = useMemo(() => {
    const p = { sortBy: 'appliedAt', sortOrder: 'desc', limit: 15 };
    if (debouncedSearch) p.search = debouncedSearch;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [debouncedSearch, statusFilter]);

  const appsQuery = useInfiniteQuery({
    queryKey: ['applications', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) =>
      applicationsApi.listApplications({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const items = useMemo(
    () => appsQuery.data?.pages.flatMap((p) => p.items) || [],
    [appsQuery.data]
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Applications"
        subtitle="Submitted applications & stages"
        rightAction={
          <IconButton
            accessibilityLabel="Add application"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('ApplicationForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search company, role, stage..."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={statusFilter === ''}
            onPress={() => setStatusFilter('')}
          />
          {APPLICATION_STATUSES.map((s) => (
            <FilterChip
              key={s.value}
              label={s.label}
              active={statusFilter === s.value}
              onPress={() => setStatusFilter((prev) => (prev === s.value ? '' : s.value))}
            />
          ))}
        </ScrollView>
      </View>

      {appsQuery.isLoading ? (
        <LoadingSkeleton count={4} style={{ padding: spacing.base }} />
      ) : appsQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={appsQuery.error?.message} onRetry={() => appsQuery.refetch()} />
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
            <RefreshControl
              refreshing={appsQuery.isRefetching && !appsQuery.isFetchingNextPage}
              onRefresh={() => appsQuery.refetch()}
            />
          }
          onEndReached={() => {
            if (appsQuery.hasNextPage && !appsQuery.isFetchingNextPage) {
              appsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <ApplicationCard
              item={item}
              timeZone={user?.timezone}
              onPress={() => navigation.navigate('ApplicationDetail', { id: item._id })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Briefcase size={20} color={colors.accent} />}
              title="No applications yet"
              description="Saved opportunities stay separate until you actually apply. Open an opportunity and tap Mark as Applied, or add one here."
              actionLabel="Add Application"
              onAction={() => navigation.navigate('ApplicationForm')}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipsRow: {
    gap: 8,
    paddingBottom: 4,
  },
});

