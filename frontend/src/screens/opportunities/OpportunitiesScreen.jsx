import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Plus, SlidersHorizontal } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as opportunitiesApi from '../../api/opportunities.api';
import { AppHeader } from '../../components/AppHeader';
import { BottomSheet } from '../../components/BottomSheet';
import { IconButton, PrimaryButton, SecondaryButton } from '../../components/Buttons';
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
  const { colors, spacing } = theme;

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
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [sortBy, sortOrder] = filters.sortKey.split(':');

  const queryParams = useMemo(() => {
    const p = { sortBy, sortOrder, limit: 15 };
    if (debouncedSearch) p.search = debouncedSearch;
    if (filters.opportunityType) p.opportunityType = filters.opportunityType;
    if (filters.status) p.status = filters.status;
    if (filters.workMode) p.workMode = filters.workMode;
    if (filters.priority) p.priority = filters.priority;
    if (filters.isBookmarked !== undefined) p.isBookmarked = String(filters.isBookmarked);
    return p;
  }, [debouncedSearch, filters, sortBy, sortOrder]);

  const oppsQuery = useInfiniteQuery({
    queryKey: ['opportunities', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) =>
      opportunitiesApi.listOpportunities({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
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

  const items = useMemo(
    () => oppsQuery.data?.pages.flatMap((p) => p?.items || []) || [],
    [oppsQuery.data]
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
        subtitle="Saved ads to review or apply later"
        rightAction={
          <>
            <IconButton
              accessibilityLabel="Filter opportunities"
              icon={<SlidersHorizontal size={18} color={activeFilterCount > 0 ? colors.accent : colors.textPrimary} />}
              onPress={() => setFilterSheetOpen(true)}
            />
            <IconButton
              accessibilityLabel="Add opportunity"
              icon={<Plus size={20} color={colors.accent} />}
              onPress={() => navigation.navigate('OpportunityForm')}
            />
          </>
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search title, company, tags..."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={activeFilterCount === 0}
            onPress={clearFilters}
          />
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
      </View>

      {oppsQuery.isLoading ? (
        <LoadingSkeleton count={4} style={{ padding: spacing.base }} />
      ) : oppsQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={oppsQuery.error?.message} onRetry={() => oppsQuery.refetch()} />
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
              actionLabel={activeFilterCount > 0 || debouncedSearch ? 'Clear Filters' : 'Add Opportunity'}
              onAction={
                activeFilterCount > 0 || debouncedSearch
                  ? clearFilters
                  : () => navigation.navigate('OpportunityForm')
              }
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

