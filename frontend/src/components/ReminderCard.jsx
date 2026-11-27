import { Check, Clock, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getEnumLabel, REMINDER_TYPES } from '../constants/enums';
import { useTheme } from '../context/ThemeContext';
import { formatDateTime, formatRelativeDayLabel } from '../utils/date';
import { PriorityIndicator } from './PriorityIndicator';
import { StatusBadge } from './StatusBadge';

export function ReminderCard({ item, onPress, onComplete, onDismiss, timeZone }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const isPending = item.status === 'PENDING';
  const dateLabel = item.remindAtIsDateOnly
    ? formatRelativeDayLabel(item.remindAt, {
        isDateOnly: true,
        localDateStr: item.remindAtLocalDate,
        timeZone,
      })
    : formatDateTime(item.remindAt, timeZone);

  const linkedLabel = item.opportunity?.title
    ? `${item.opportunity.title} · ${item.opportunity.companyName || ''}`
    : item.application?.currentStage
      ? `Application: ${item.application.currentStage}`
      : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      style={({ pressed }) => [
        styles.card,
        shadowCard,
        {
          backgroundColor: colors.surface,
          borderColor: item.isOverdue ? colors.dangerSoft : colors.border,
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
          <Text numberOfLines={1} style={[typography.meta, { color: colors.textSecondary, marginTop: 2 }]}>
            {getEnumLabel(REMINDER_TYPES, item.type)}
            {linkedLabel ? ` · ${linkedLabel}` : ''}
          </Text>
        </View>
        <StatusBadge
          status={item.status}
          labelOverride={item.isOverdue && isPending ? 'Overdue' : undefined}
          toneOverride={item.isOverdue && isPending ? 'danger' : undefined}
        />
      </View>

      <View style={[styles.bottomRow, { marginTop: spacing.md }]}>
        <View style={styles.metaGroup}>
          <View style={styles.metaItem}>
            <Clock size={13} color={item.isOverdue ? colors.danger : colors.textMuted} />
            <Text
              style={[
                typography.meta,
                { color: item.isOverdue ? colors.danger : colors.textSecondary },
              ]}
            >
              {dateLabel}
            </Text>
          </View>
          {item.priority === 'HIGH' ? <PriorityIndicator priority="HIGH" /> : null}
        </View>

        {isPending ? (
          <View style={styles.actions}>
            {onDismiss ? (
              <Pressable
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onDismiss(item);
                }}
                accessibilityRole="button"
                accessibilityLabel="Dismiss reminder"
                hitSlop={6}
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.backgroundSecondary, borderRadius: radius.sm },
                ]}
              >
                <X size={15} color={colors.textSecondary} />
              </Pressable>
            ) : null}
            {onComplete ? (
              <Pressable
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onComplete(item);
                }}
                accessibilityRole="button"
                accessibilityLabel="Mark reminder complete"
                hitSlop={6}
                style={[
                  styles.actionBtn,
                  { backgroundColor: colors.successSoft, borderRadius: radius.sm },
                ]}
              >
                <Check size={15} color={colors.success} />
              </Pressable>
            ) : null}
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
  bottomRow: {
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
  actionBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

