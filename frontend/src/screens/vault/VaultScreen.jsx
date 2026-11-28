import { useInfiniteQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, ExternalLink, Link2, Pin, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as vaultApi from '../../api/vault.api';
import { AppHeader } from '../../components/AppHeader';
import { IconButton } from '../../components/Buttons';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { FilterChip } from '../../components/FilterChip';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { StatusBadge } from '../../components/StatusBadge';
import { getEnumLabel, VAULT_CATEGORIES } from '../../constants/enums';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';
import { openExternalUrl } from '../../utils/format';

export function VaultScreen({ navigation }) {
  const { theme } = useTheme();
  const { colors, spacing, typography, radius, shadowCard } = theme;

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 350);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const queryParams = useMemo(() => {
    const p = { limit: 25 };
    if (debounced) p.search = debounced;
    if (categoryFilter) p.category = categoryFilter;
    return p;
  }, [debounced, categoryFilter]);

  const vaultQuery = useInfiniteQuery({
    queryKey: ['vault', 'list', queryParams],
    queryFn: ({ pageParam = 1 }) => vaultApi.listVaultItems({ ...queryParams, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta || meta.page >= meta.totalPages) return undefined;
      return meta.page + 1;
    },
  });

  const items = useMemo(
    () => vaultQuery.data?.pages.flatMap((p) => p?.items || []) || [],
    [vaultQuery.data]
  );

  const handleCopy = async (item) => {
    const valueToCopy = item.url || item.textValue;
    if (!valueToCopy) return;
    await Clipboard.setStringAsync(valueToCopy);
    setCopiedId(item._id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === item._id ? null : prev));
    }, 1800);
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Links & Resumes"
        subtitle="GitHub, LinkedIn, Drive resumes & pitches"
        onBack={() => navigation.goBack()}
        rightAction={
          <IconButton
            accessibilityLabel="Add link or resume"
            icon={<Plus size={20} color={colors.accent} />}
            onPress={() => navigation.navigate('VaultForm')}
          />
        }
      />

      <View style={{ paddingHorizontal: spacing.base, gap: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search GitHub, resume, portfolio..."
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={categoryFilter === ''}
            onPress={() => setCategoryFilter('')}
          />
          {VAULT_CATEGORIES.map((c) => (
            <FilterChip
              key={c.value}
              label={c.label}
              active={categoryFilter === c.value}
              onPress={() => setCategoryFilter((prev) => (prev === c.value ? '' : c.value))}
            />
          ))}
        </ScrollView>
      </View>

      {vaultQuery.isLoading ? (
        <LoadingSkeleton count={3} style={{ padding: spacing.base }} />
      ) : vaultQuery.isError ? (
        <View style={{ padding: spacing.base }}>
          <ErrorState message={vaultQuery.error?.message} onRetry={() => vaultQuery.refetch()} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: spacing.base, paddingBottom: 40, gap: spacing.sm }}
          refreshControl={
            <RefreshControl
              refreshing={vaultQuery.isRefetching && !vaultQuery.isFetchingNextPage}
              onRefresh={() => vaultQuery.refetch()}
            />
          }
          onEndReached={() => {
            if (vaultQuery.hasNextPage && !vaultQuery.isFetchingNextPage) {
              vaultQuery.fetchNextPage();
            }
          }}
          renderItem={({ item }) => {
            const isCopied = copiedId === item._id;
            return (
              <Pressable
                onPress={() => navigation.navigate('VaultForm', { item })}
                style={({ pressed }) => [
                  styles.card,
                  shadowCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                    padding: spacing.base,
                    opacity: pressed ? 0.92 : 1,
                  },
                ]}
              >
                <View style={styles.topRow}>
                  <View style={styles.titleBlock}>
                    <View style={styles.titleLine}>
                      {item.isPinned ? <Pin size={14} color={colors.accent} /> : null}
                      <Text numberOfLines={1} style={[typography.cardTitle, { color: colors.textPrimary, flex: 1 }]}>
                        {item.title}
                      </Text>
                    </View>
                    {item.tag ? (
                      <Text style={[typography.meta, { color: colors.textSecondary, marginTop: 2 }]}>
                        {item.tag}
                      </Text>
                    ) : null}
                  </View>
                  <StatusBadge
                    status={item.category}
                    labelOverride={getEnumLabel(VAULT_CATEGORIES, item.category)}
                    toneOverride={item.category === 'RESUME' ? 'accent' : 'neutral'}
                  />
                </View>

                {item.url || item.textValue ? (
                  <Text
                    numberOfLines={2}
                    style={[typography.bodySmall, { color: colors.textSecondary, marginTop: spacing.sm }]}
                  >
                    {item.url || item.textValue}
                  </Text>
                ) : null}

                <View style={[styles.actionsRow, { marginTop: spacing.md }]}>
                  <Pressable
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      handleCopy(item);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy ${item.title}`}
                    style={[
                      styles.actionPill,
                      {
                        backgroundColor: isCopied ? colors.successSoft : colors.backgroundSecondary,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    {isCopied ? (
                      <Check size={14} color={colors.success} />
                    ) : (
                      <Copy size={14} color={colors.textPrimary} />
                    )}
                    <Text
                      style={[
                        typography.meta,
                        { color: isCopied ? colors.success : colors.textPrimary },
                      ]}
                    >
                      {isCopied ? 'Copied!' : 'Copy'}
                    </Text>
                  </Pressable>

                  {item.url ? (
                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        openExternalUrl(item.url);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${item.title}`}
                      style={[
                        styles.actionPill,
                        { backgroundColor: colors.accentSoft, borderRadius: radius.md },
                      ]}
                    >
                      <ExternalLink size={14} color={colors.accent} />
                      <Text style={[typography.meta, { color: colors.accent }]}>
                        {item.category === 'RESUME' ? 'Open / Download' : 'Open Link'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<Link2 size={20} color={colors.accent} />}
              title="No saved links or resumes yet"
              description="Save your GitHub, LinkedIn, Portfolio, Resume Drive links, and short bio here for 1-tap copy or download."
              actionLabel="Add Link / Resume"
              onAction={() => navigation.navigate('VaultForm')}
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
});

