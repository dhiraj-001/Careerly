import { Calendar, Clock } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatDateShort, formatRelativeDayLabel } from '../utils/date';
import { StatusBadge } from './StatusBadge';

export function ApplicationCard({ item, onPress, timeZone }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const opp = item.opportunity || {};
  const title = opp.title || 'Untitled Role';
  const company = opp.companyName || 'Unknown Company';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title} at ${company}`}
      style={({ pressed }) => [
        styles.card,
        shadowCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.base,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text numberOfLines={2} style={[typography.cardTitle, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
            {company}
            {item.currentStage ? ` · ${item.currentStage}` : ''}
          </Text>
        </View>
        <StatusBadge status={item.status} />
      </View>

      <View style={[styles.footerRow, { marginTop: spacing.md }]}>
        <View style={styles.metaItem}>
          <Calendar size={13} color={colors.textMuted} />
          <Text style={[typography.meta, { color: colors.textSecondary }]}>
            Applied {formatDateShort(item.appliedAt, timeZone)}
          </Text>
        </View>
        {item.followUpAt ? (
          <View style={styles.metaItem}>
            <Clock size={13} color={colors.warning} />
            <Text style={[typography.meta, { color: colors.warning }]}>
              Follow-up {formatRelativeDayLabel(item.followUpAt, { timeZone })}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

