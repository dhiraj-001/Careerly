import { useInfiniteQuery } from '@tanstack/react-query';
import { GraduationCap, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as examsApi from '../../api/exams.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ExamCard } from '../../components/ExamCard';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { EXAM_STATUSES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';

export function ExamsScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);

  const queryParams = useMemo(() => {
    const p = { sortBy: 'examDate', sortOrder: 'asc', limit: 20 };
    if (debounced) p.search = debounced;
    if (statusFilter) p.status = statusFilter;
    if (upcomingOnly) p.upcomingOnly = 'true';
    return p;
  }, [debounced, statusFilter, upcomingOnly]);

  const examsQuery = useInfiniteQuery({
    queryKey: ['exams', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) => examsApi.listExams({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const items = useMemo(
    () => examsQuery.data?.pages.flatMap((p) => p?.items || []) || [],
    [examsQuery.data]
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Applied Exams"
        subtitle="Exam dates, syllabus & preparation"
        onBack={() => navigation.goBack()}
        rightAction={
          <IconButton
            accessibilityLabel="Add exam"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('ExamForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search exam, conducting body, syllabus..."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={statusFilter === '' && !upcomingOnly}
            onPress={() => {
              setStatusFilter('');
              setUpcomingOnly(false);
            }}
          />
          <FilterChip
            label="Upcoming"
            active={upcomingOnly}
            onPress={() => setUpcomingOnly((prev) => !prev)}
          />
          {EXAM_STATUSES.map((s) => (
            <FilterChip
              key={s.value}
              label={s.label}
              active={statusFilter === s.value}
              onPress={() => setStatusFilter((prev) => (prev === s.value ? '' : s.value))}
            />
          ))}
        </ScrollView>
      </View>

      {examsQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : examsQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={examsQuery.error?.message} onRetry={() => examsQuery.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: spacing.base, paddingBottom: 40, gap: spacing.sm }}
          refreshControl={
            <RefreshControl
              refreshing={examsQuery.isRefetching && !examsQuery.isFetchingNextPage}
              onRefresh={() => examsQuery.refetch()}
            />
          }
          onEndReached={() => {
            if (examsQuery.hasNextPage && !examsQuery.isFetchingNextPage) {
              examsQuery.fetchNextPage();
            }
          }}
          renderItem={({ item }) => (
            <ExamCard
              item={item}
              timeZone={user?.timezone}
              onPress={() => navigation.navigate('ExamForm', { exam: item })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<GraduationCap size={20} color={colors.accent} />}
              title="No exams recorded yet"
              description="Track exams you have applied for, their exam dates, syllabus topics, and what you prepared."
              actionLabel="Add Exam"
              onAction={() => navigation.navigate('ExamForm')}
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

