import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as watchlistApi from '../../api/watchlist.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { CompanyWatchCard } from '../../components/CompanyWatchCard';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { WATCH_STATUSES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';

export function WatchlistScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing } = theme;

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 350);
  const [statusFilter, setStatusFilter] = useState('ACTIVE');

  const queryParams = useMemo(() => {
    const p = { sortBy: 'reminderDate', sortOrder: 'asc', limit: 15 };
    if (debounced) p.search = debounced;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [debounced, statusFilter]);

  const watchQuery = useInfiniteQuery({
    queryKey: ['watches', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) =>
      watchlistApi.listWatches({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const checkMutation = useMutation({
    mutationFn: (id) => watchlistApi.checkWatch(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const items = useMemo(
    () => watchQuery.data?.pages.flatMap((p) => p.items) || [],
    [watchQuery.data]
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Company Watchlist"
        subtitle="Future advertisements to check"
        onBack={() => navigation.goBack()}
        rightAction={
          <IconButton
            accessibilityLabel="Add company watch"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('WatchForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search company, role, source..."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={statusFilter === ''}
            onPress={() => setStatusFilter('')}
          />
          {WATCH_STATUSES.map((s) => (
            <FilterChip
              key={s.value}
              label={s.label}
              active={statusFilter === s.value}
              onPress={() => setStatusFilter((prev) => (prev === s.value ? '' : s.value))}
            />
          ))}
        </ScrollView>
      </View>

      {watchQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : watchQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={watchQuery.error?.message} onRetry={() => watchQuery.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            padding: spacing.base,
            paddingBottom: 40,
            gap: spacing.sm,
          }}
          refreshControl={
            <RefreshControl
              refreshing={watchQuery.isRefetching && !watchQuery.isFetchingNextPage}
              onRefresh={() => watchQuery.refetch()}
            />
          }
          onEndReached={() => {
            if (watchQuery.hasNextPage && !watchQuery.isFetchingNextPage) {
              watchQuery.fetchNextPage();
            }
          }}
          renderItem={({ item }) => (
            <CompanyWatchCard
              item={item}
              timeZone={user?.timezone}
              onPress={() => navigation.navigate('WatchForm', { watch: item })}
              onMarkChecked={(w) => checkMutation.mutate(w._id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Building2 size={20} color={colors.accent} />}
              title="Your watchlist is empty"
              description="Track companies that may announce jobs or internships in the future—even before an ad exists."
              actionLabel="Add Company"
              onAction={() => navigation.navigate('WatchForm')}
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

