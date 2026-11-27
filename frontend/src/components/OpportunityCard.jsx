import { Bookmark, Calendar, MapPin } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getEnumLabel, OPPORTUNITY_TYPES, WORK_MODES } from '../constants/enums';
import { useTheme } from '../context/ThemeContext';
import { formatRelativeDayLabel } from '../utils/date';
import { PriorityIndicator } from './PriorityIndicator';
import { StatusBadge } from './StatusBadge';

export function OpportunityCard({ item, onPress, onToggleBookmark, timeZone }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const deadlineText = item.deadline
    ? formatRelativeDayLabel(item.deadline, {
        isDateOnly: item.deadlineIsDateOnly,
        localDateStr: item.deadlineLocalDate,
        timeZone,
      })
    : null;

  const locationOrMode =
    item.location ||
    (item.workMode && item.workMode !== 'NOT_SPECIFIED'
      ? getEnumLabel(WORK_MODES, item.workMode)
      : null);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title} at ${item.companyName}`}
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
            {item.title}
          </Text>
          <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
            {item.companyName} · {getEnumLabel(OPPORTUNITY_TYPES, item.opportunityType)}
          </Text>
        </View>
        {onToggleBookmark ? (
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onToggleBookmark(item);
            }}
            accessibilityRole="button"
            accessibilityLabel={item.isBookmarked ? 'Remove bookmark' : 'Bookmark opportunity'}
            hitSlop={8}
            style={styles.bookmarkBtn}
          >
            <Bookmark
              size={19}
              color={item.isBookmarked ? colors.accent : colors.textMuted}
              fill={item.isBookmarked ? colors.accent : 'transparent'}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.metaRow, { marginTop: spacing.sm }]}>
        <StatusBadge status={item.status} />
        {item.priority === 'HIGH' ? <PriorityIndicator priority="HIGH" /> : null}
      </View>

      {locationOrMode || deadlineText ? (
        <View style={[styles.footerRow, { marginTop: spacing.sm }]}>
          {locationOrMode ? (
            <View style={styles.metaItem}>
              <MapPin size={13} color={colors.textMuted} />
              <Text numberOfLines={1} style={[typography.meta, { color: colors.textSecondary }]}>
                {locationOrMode}
              </Text>
            </View>
          ) : null}
          {deadlineText ? (
            <View style={styles.metaItem}>
              <Calendar size={13} color={colors.textMuted} />
              <Text numberOfLines={1} style={[typography.meta, { color: colors.textSecondary }]}>
                Due {deadlineText}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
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
  bookmarkBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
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

