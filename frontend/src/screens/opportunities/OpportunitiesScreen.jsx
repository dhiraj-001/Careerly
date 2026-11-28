import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Building2, Plus, SlidersHorizontal } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as opportunitiesApi from '../../api/opportunities.api';
import * as watchlistApi from '../../api/watchlist.api';
import { AppHeader } from '../../components/AppHeader';
import { BottomSheet } from '../../components/BottomSheet';
import { IconButton, PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { CompanyWatchCard } from '../../components/CompanyWatchCard';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { OpportunityCard } from '../../components/OpportunityCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { SelectField } from '../../components/SelectField';
import {
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  PRIORITIES,
  WATCH_STATUSES,
  WORK_MODES,
} from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'deadline:asc', label: 'Deadline (soonest)' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'companyName:asc', label: 'Company (A-Z)' },
];

export function OpportunitiesScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { colors, spacing, radius, typography } = theme;

  const [sectionTab, setSectionTab] = useState('OPPORTUNITIES'); // 'OPPORTUNITIES' | 'WATCHLIST'
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 350);

  const [filters, setFilters] = useState({
    opportunityType: undefined,
    status: undefined,
    workMode: undefined,
    priority: undefined,
    isBookmarked: undefined,
    sortKey: 'createdAt:desc',
  });
  const [watchStatusFilter, setWatchStatusFilter] = useState('ACTIVE');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [sortBy, sortOrder] = filters.sortKey.split(':');

  const oppQueryParams = useMemo(() => {
    const p = { sortBy, sortOrder, limit: 15 };
    if (debouncedSearch) p.search = debouncedSearch;
    if (filters.opportunityType) p.opportunityType = filters.opportunityType;
    if (filters.status) p.status = filters.status;
    if (filters.workMode) p.workMode = filters.workMode;
    if (filters.priority) p.priority = filters.priority;
    if (filters.isBookmarked !== undefined) p.isBookmarked = String(filters.isBookmarked);
    return p;
  }, [debouncedSearch, filters, sortBy, sortOrder]);

  const watchQueryParams = useMemo(() => {
    const p = { sortBy: 'reminderDate', sortOrder: 'asc', limit: 15 };
    if (debouncedSearch) p.search = debouncedSearch;
    if (watchStatusFilter) p.status = watchStatusFilter;
    return p;
  }, [debouncedSearch, watchStatusFilter]);

  const oppsQuery = useInfiniteQuery({
    queryKey: ['opportunities', 'list', oppQueryParams],
    queryFn: ({ pageParam = 1 }) =>
      opportunitiesApi.listOpportunities({ ...oppQueryParams, page: pageParam }),
    initialPageParam: 1,
    enabled: sectionTab === 'OPPORTUNITIES',
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const watchQuery = useInfiniteQuery({
    queryKey: ['watches', 'list', watchQueryParams],
    queryFn: ({ pageParam = 1 }) =>
      watchlistApi.listWatches({ ...watchQueryParams, page: pageParam }),
    initialPageParam: 1,
    enabled: sectionTab === 'WATCHLIST',
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: ({ id, next }) => opportunitiesApi.toggleOpportunityBookmark(id, next),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
  });

  const checkWatchMutation = useMutation({
    mutationFn: (id) => watchlistApi.checkWatch(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watches'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const oppItems = useMemo(
    () => oppsQuery.data?.pages.flatMap((p) => p?.items || []) || [],
    [oppsQuery.data]
  );

  const watchItems = useMemo(
    () => watchQuery.data?.pages.flatMap((p) => p?.items || []) || [],
    [watchQuery.data]
  );

  const activeFilterCount = [
    filters.opportunityType,
    filters.status,
    filters.workMode,
    filters.priority,
    filters.isBookmarked,
  ].filter((v) => v !== undefined).length;

  const clearFilters = () => {
    setSearch('');
    setFilters({
      opportunityType: undefined,
      status: undefined,
      workMode: undefined,
      priority: undefined,
      isBookmarked: undefined,
      sortKey: 'createdAt:desc',
    });
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Opportunities"
        subtitle={
          sectionTab === 'OPPORTUNITIES'
            ? 'Saved ads to review or apply later'
            : 'Companies to watch for future ads'
        }
        rightAction={
          <>
            {sectionTab === 'OPPORTUNITIES' ? (
              <IconButton
                accessibilityLabel="Filter opportunities"
                icon={
                  <SlidersHorizontal
                    size={18}
                    color={activeFilterCount > 0 ? colors.accent : colors.textPrimary}
                  />
                }
                onPress={() => setFilterSheetOpen(true)}
              />
            ) : null}
            <IconButton
              accessibilityLabel={
                sectionTab === 'OPPORTUNITIES' ? 'Add opportunity' : 'Add company watch'
              }
              icon={<Plus size={20} color={colors.accent} />}
              onPress={() =>
                navigation.navigate(sectionTab === 'OPPORTUNITIES' ? 'OpportunityForm' : 'WatchForm')
              }
            />
          </>
        }
      />

      {/* Secondary Segmented Tab: Saved Roles vs Watchlist */}
      <View style={{ paddingHorizontal: spacing.base, marginBottom: spacing.sm }}>
        <View
          style={[
            styles.segmentedBar,
            {
              backgroundColor: colors.backgroundSecondary,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        >
          <Pressable
            onPress={() => setSectionTab('OPPORTUNITIES')}
            accessibilityRole="tab"
            accessibilityState={{ selected: sectionTab === 'OPPORTUNITIES' }}
            style={[
              styles.segmentBtn,
              {
                borderRadius: radius.sm,
                backgroundColor: sectionTab === 'OPPORTUNITIES' ? colors.surface : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                typography.bodySmall,
                {
                  fontWeight: '600',
                  color: sectionTab === 'OPPORTUNITIES' ? colors.accent : colors.textSecondary,
                },
              ]}
            >
              Saved Roles
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSectionTab('WATCHLIST')}
            accessibilityRole="tab"
            accessibilityState={{ selected: sectionTab === 'WATCHLIST' }}
            style={[
              styles.segmentBtn,
              {
                borderRadius: radius.sm,
                backgroundColor: sectionTab === 'WATCHLIST' ? colors.surface : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                typography.bodySmall,
                {
                  fontWeight: '600',
                  color: sectionTab === 'WATCHLIST' ? colors.accent : colors.textSecondary,
                },
              ]}
            >
              Watchlist
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={
            sectionTab === 'OPPORTUNITIES'
              ? 'Search title, company, tags...'
              : 'Search watched company, role...'
          }
        />

        {sectionTab === 'OPPORTUNITIES' ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <FilterChip label="All" active={activeFilterCount === 0} onPress={clearFilters} />
            <FilterChip
              label="Bookmarked"
              active={filters.isBookmarked === true}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  isBookmarked: f.isBookmarked === true ? undefined : true,
                }))
              }
            />
            <FilterChip
              label="Internships"
              active={filters.opportunityType === 'INTERNSHIP'}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  opportunityType: f.opportunityType === 'INTERNSHIP' ? undefined : 'INTERNSHIP',
                }))
              }
            />
            <FilterChip
              label="Jobs"
              active={filters.opportunityType === 'JOB'}
              onPress={() =>
                setFilters((f) => ({
                  ...f,
                  opportunityType: f.opportunityType === 'JOB' ? undefined : 'JOB',
                }))
              }
            />
          </ScrollView>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <FilterChip
              label="All"
              active={watchStatusFilter === ''}
              onPress={() => setWatchStatusFilter('')}
            />
            {WATCH_STATUSES.map((s) => (
              <FilterChip
                key={s.value}
                label={s.label}
                active={watchStatusFilter === s.value}
                onPress={() => setWatchStatusFilter((prev) => (prev === s.value ? '' : s.value))}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {sectionTab === 'OPPORTUNITIES' ? (
        oppsQuery.isLoading ? (
          <LoadingSkeleton count={4} style={{ padding: spacing.base }} />
        ) : oppsQuery.isError ? (
          <View style={{ padding: spacing.base }}>
            <ErrorState message={oppsQuery.error?.message} onRetry={() => oppsQuery.refetch()} />
          </View>
        ) : (
          <FlatList
            data={oppItems}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{
              padding: spacing.base,
              paddingBottom: 112,
              gap: spacing.sm,
            }}
            refreshControl={
              <RefreshControl
                refreshing={oppsQuery.isRefetching && !oppsQuery.isFetchingNextPage}
                onRefresh={() => oppsQuery.refetch()}
              />
            }
            onEndReached={() => {
              if (oppsQuery.hasNextPage && !oppsQuery.isFetchingNextPage) {
                oppsQuery.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.4}
            renderItem={({ item }) => (
              <OpportunityCard
                item={item}
                timeZone={user?.timezone}
                onPress={() => navigation.navigate('OpportunityDetail', { id: item._id })}
                onToggleBookmark={(opp) =>
                  bookmarkMutation.mutate({ id: opp._id, next: !opp.isBookmarked })
                }
              />
            )}
            ListEmptyComponent={
              <EmptyState
                icon={<Bookmark size={20} color={colors.accent} />}
                title="No saved opportunities yet"
                description={
                  activeFilterCount > 0 || debouncedSearch
                    ? 'Try clearing your search or filters.'
                    : 'Save job or internship ads here without marking them as applied.'
                }
                actionLabel={
                  activeFilterCount > 0 || debouncedSearch ? 'Clear Filters' : 'Add Opportunity'
                }
                onAction={
                  activeFilterCount > 0 || debouncedSearch
                    ? clearFilters
                    : () => navigation.navigate('OpportunityForm')
                }
              />
            }
          />
        )
      ) : watchQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : watchQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={watchQuery.error?.message} onRetry={() => watchQuery.refetch()} />
        </View>
      ) : (
        <FlatList
          data={watchItems}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{
            padding: spacing.base,
            paddingBottom: 112,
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
              onMarkChecked={(w) => checkWatchMutation.mutate(w._id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<Building2 size={20} color={colors.accent} />}
              title="Your watchlist is empty"
              description="Track companies that may publish jobs or internships in the future—even before an ad exists."
              actionLabel="Add Company"
              onAction={() => navigation.navigate('WatchForm')}
            />
          }
        />
      )}

      <BottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sort"
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <SelectField
            label="Sort by"
            value={filters.sortKey}
            options={SORT_OPTIONS}
            onChange={(val) => setFilters((f) => ({ ...f, sortKey: val }))}
          />
          <SelectField
            label="Status"
            value={filters.status || ''}
            options={[{ value: '', label: 'Any status' }, ...OPPORTUNITY_STATUSES]}
            onChange={(val) => setFilters((f) => ({ ...f, status: val || undefined }))}
          />
          <SelectField
            label="Opportunity Type"
            value={filters.opportunityType || ''}
            options={[{ value: '', label: 'Any type' }, ...OPPORTUNITY_TYPES]}
            onChange={(val) => setFilters((f) => ({ ...f, opportunityType: val || undefined }))}
          />
          <SelectField
            label="Work Mode"
            value={filters.workMode || ''}
            options={[{ value: '', label: 'Any work mode' }, ...WORK_MODES]}
            onChange={(val) => setFilters((f) => ({ ...f, workMode: val || undefined }))}
          />
          <SelectField
            label="Priority"
            value={filters.priority || ''}
            options={[{ value: '', label: 'Any priority' }, ...PRIORITIES]}
            onChange={(val) => setFilters((f) => ({ ...f, priority: val || undefined }))}
          />
          <View style={styles.sheetActions}>
            <SecondaryButton
              title="Clear All"
              onPress={() => {
                clearFilters();
                setFilterSheetOpen(false);
              }}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              title="Apply"
              onPress={() => setFilterSheetOpen(false)}
              style={{ flex: 1 }}
            />
          </View>
        </ScrollView>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  segmentedBar: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 4,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 12,
  },
});
