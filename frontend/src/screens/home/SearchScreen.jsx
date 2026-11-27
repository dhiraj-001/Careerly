import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as applicationsApi from '../../api/applications.api';
import * as notesApi from '../../api/notes.api';
import * as opportunitiesApi from '../../api/opportunities.api';
import * as watchlistApi from '../../api/watchlist.api';
import { AppHeader } from '../../components/AppHeader';
import { ApplicationCard } from '../../components/ApplicationCard';
import { CompanyWatchCard } from '../../components/CompanyWatchCard';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { OpportunityCard } from '../../components/OpportunityCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SearchBar } from '../../components/SearchBar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';

export function SearchScreen({ navigation }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const [queryText, setQueryText] = useState('');
  const debounced = useDebounce(queryText.trim(), 350);
  const enabled = debounced.length >= 2;

  const oppQuery = useQuery({
    queryKey: ['search', 'opportunities', debounced],
    queryFn: () => opportunitiesApi.listOpportunities({ search: debounced, limit: 10 }),
    enabled,
  });

  const appQuery = useQuery({
    queryKey: ['search', 'applications', debounced],
    queryFn: () => applicationsApi.listApplications({ search: debounced, limit: 10 }),
    enabled,
  });

  const watchQuery = useQuery({
    queryKey: ['search', 'watches', debounced],
    queryFn: () => watchlistApi.listWatches({ search: debounced, limit: 10 }),
    enabled,
  });

  const notesQuery = useQuery({
    queryKey: ['search', 'notes', debounced],
    queryFn: () => notesApi.listNotes({ search: debounced, limit: 10 }),
    enabled,
  });

  const isLoading =
    enabled &&
    (oppQuery.isLoading || appQuery.isLoading || watchQuery.isLoading || notesQuery.isLoading);

  const opps = oppQuery.data?.items || [];
  const apps = appQuery.data?.items || [];
  const watches = watchQuery.data?.items || [];
  const notes = notesQuery.data?.items || [];
  const totalResults = opps.length + apps.length + watches.length + notes.length;

  return (
    <ScreenContainer>
      <AppHeader title="Search" onBack={() => navigation.goBack()} />
      <View style={{ paddingHorizontal: spacing.base }}>
        <SearchBar
          value={queryText}
          onChangeText={setQueryText}
          placeholder="Search roles, companies, watches, notes..."
          autoFocus
        />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.base, paddingBottom: 40 }}>
        {!enabled ? (
          <EmptyState
            icon={<Search size={20} color={colors.accent} />}
            title="Search your career tracker"
            description="Type at least 2 characters to search across opportunities, applications, watchlist, and notes."
          />
        ) : isLoading ? (
          <LoadingSkeleton count={3} />
        ) : totalResults === 0 ? (
          <EmptyState
            title="No matches found"
            description={`Nothing matched "${debounced}". Try another keyword.`}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            {opps.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
                  Opportunities ({opps.length})
                </Text>
                {opps.map((item) => (
                  <OpportunityCard
                    key={item._id}
                    item={item}
                    timeZone={user?.timezone}
                    onPress={() => navigation.navigate('OpportunityDetail', { id: item._id })}
                  />
                ))}
              </View>
            ) : null}

            {apps.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
                  Applications ({apps.length})
                </Text>
                {apps.map((item) => (
                  <ApplicationCard
                    key={item._id}
                    item={item}
                    timeZone={user?.timezone}
                    onPress={() => navigation.navigate('ApplicationDetail', { id: item._id })}
                  />
                ))}
              </View>
            ) : null}

            {watches.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
                  Company Watchlist ({watches.length})
                </Text>
                {watches.map((item) => (
                  <CompanyWatchCard
                    key={item._id}
                    item={item}
                    timeZone={user?.timezone}
                    onPress={() => navigation.navigate('WatchForm', { watch: item })}
                  />
                ))}
              </View>
            ) : null}

            {notes.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>
                  Notes ({notes.length})
                </Text>
                {notes.map((note) => (
                  <View
                    key={note._id}
                    style={[
                      styles.noteCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: theme.radius.md,
                        padding: spacing.base,
                      },
                    ]}
                  >
                    <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                      {note.title}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}
                    >
                      {note.content}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  noteCard: {
    borderWidth: 1,
  },
});

