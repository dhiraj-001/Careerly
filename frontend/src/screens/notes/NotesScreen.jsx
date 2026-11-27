import { useInfiniteQuery } from '@tanstack/react-query';
import { FileText, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as notesApi from '../../api/notes.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { StatusBadge } from '../../components/StatusBadge';
import { getEnumLabel, NOTE_ENTITY_TYPES } from '../../constants/enums';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateShort } from '../../utils/date';

export function NotesScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing, typography, radius, shadowCard } = theme;

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 350);
  const [typeFilter, setTypeFilter] = useState('');

  const queryParams = useMemo(() => {
    const p = { sortBy: 'updatedAt', sortOrder: 'desc', limit: 20 };
    if (debounced) p.search = debounced;
    if (typeFilter) p.relatedEntityType = typeFilter;
    return p;
  }, [debounced, typeFilter]);

  const notesQuery = useInfiniteQuery({
    queryKey: ['notes', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) => notesApi.listNotes({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const items = useMemo(
    () => notesQuery.data?.pages.flatMap((p) => p.items) || [],
    [notesQuery.data]
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Notes"
        subtitle="Research, prep, and reflections"
        onBack={() => navigation.goBack()}
        rightAction={
          <IconButton
            accessibilityLabel="Add note"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('NoteForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search notes..." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip label="All" active={typeFilter === ''} onPress={() => setTypeFilter('')} />
          {NOTE_ENTITY_TYPES.map((t) => (
            <FilterChip
              key={t.value}
              label={t.label}
              active={typeFilter === t.value}
              onPress={() => setTypeFilter((prev) => (prev === t.value ? '' : t.value))}
            />
          ))}
        </ScrollView>
      </View>

      {notesQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : notesQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={notesQuery.error?.message} onRetry={() => notesQuery.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: spacing.base, paddingBottom: 40, gap: spacing.sm }}
          refreshControl={
            <RefreshControl
              refreshing={notesQuery.isRefetching && !notesQuery.isFetchingNextPage}
              onRefresh={() => notesQuery.refetch()}
            />
          }
          onEndReached={() => {
            if (notesQuery.hasNextPage && !notesQuery.isFetchingNextPage) {
              notesQuery.fetchNextPage();
            }
          }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('NoteForm', { note: item })}
              style={[
                styles.card,
                shadowCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.lg,
                  padding: spacing.base,
                },
              ]}
            >
              <View style={styles.topRow}>
                <Text numberOfLines={1} style={[typography.cardTitle, { color: colors.textPrimary, flex: 1 }]}>
                  {item.title}
                </Text>
                <StatusBadge
                  status={item.relatedEntityType}
                  labelOverride={getEnumLabel(NOTE_ENTITY_TYPES, item.relatedEntityType)}
                  toneOverride="neutral"
                />
              </View>
              <Text
                numberOfLines={3}
                style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 6 }]}
              >
                {item.content}
              </Text>
              <Text style={[typography.meta, { color: colors.textMuted, marginTop: 8 }]}>
                Updated {formatDateShort(item.updatedAt, user?.timezone)}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={<FileText size={20} color={colors.accent} />}
              title="No notes yet"
              description="Keep general job-search notes or link notes to an opportunity or application."
              actionLabel="New Note"
              onAction={() => navigation.navigate('NoteForm')}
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
  card: {
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});

