import { Calendar, Check, ExternalLink } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatDateShort } from '../utils/date';
import { openExternalUrl } from '../utils/format';
import { StatusBadge } from './StatusBadge';

export function CompanyWatchCard({ item, onPress, onMarkChecked, timeZone }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const expectedText = item.expectedAdDate
    ? `Expected ${formatDateShort(item.expectedAdDate, timeZone)}`
    : item.expectedAdRangeStart && item.expectedAdRangeEnd
      ? `${formatDateShort(item.expectedAdRangeStart, timeZone)} - ${formatDateShort(item.expectedAdRangeEnd, timeZone)}`
      : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.companyName}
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
          <Text numberOfLines={1} style={[typography.cardTitle, { color: colors.textPrimary }]}>
            {item.companyName}
          </Text>
          {item.roleOrDepartment ? (
            <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
              {item.roleOrDepartment}
            </Text>
          ) : null}
        </View>
        <StatusBadge status={item.status} />
      </View>

      {item.notes ? (
        <Text numberOfLines={2} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: spacing.sm }]}>
          {item.notes}
        </Text>
      ) : null}

      <View style={[styles.footerRow, { marginTop: spacing.md }]}>
        <View style={styles.metaGroup}>
          {expectedText ? (
            <View style={styles.metaItem}>
              <Calendar size={13} color={colors.textMuted} />
              <Text style={[typography.meta, { color: colors.textSecondary }]}>{expectedText}</Text>
            </View>
          ) : null}
          {item.reminderDate ? (
            <Text style={[typography.meta, { color: colors.accent }]}>
              Check {formatDateShort(item.reminderDate, timeZone)}
            </Text>
          ) : null}
        </View>

        <View style={styles.actions}>
          {item.careersPageUrl ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                openExternalUrl(item.careersPageUrl);
              }}
              accessibilityRole="button"
              accessibilityLabel="Open careers page"
              hitSlop={6}
              style={[styles.iconBtn, { backgroundColor: colors.accentSoft, borderRadius: radius.sm }]}
            >
              <ExternalLink size={14} color={colors.accent} />
            </Pressable>
          ) : null}
          {item.status === 'ACTIVE' && onMarkChecked ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                onMarkChecked(item);
              }}
              accessibilityRole="button"
              accessibilityLabel="Mark watch checked"
              hitSlop={6}
              style={[styles.iconBtn, { backgroundColor: colors.successSoft, borderRadius: radius.sm }]}
            >
              <Check size={15} color={colors.success} />
            </Pressable>
          ) : null}
        </View>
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
    justifyContent: 'space-between',
    gap: 8,
  },
  metaGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

