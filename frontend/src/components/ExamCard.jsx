import { Calendar, ExternalLink, Hash } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatDateOnlyLabel, formatDateShort, formatRelativeDayLabel } from '../utils/date';
import { openExternalUrl } from '../utils/format';
import { StatusBadge } from './StatusBadge';

export function ExamCard({ item, onPress, timeZone }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const examDateText = item.examDate
    ? item.examDateIsDateOnly && item.examLocalDate
      ? `${formatRelativeDayLabel(item.examDate, {
          isDateOnly: true,
          localDateStr: item.examLocalDate,
          timeZone,
        })} · ${formatDateOnlyLabel(item.examLocalDate)}`
      : `${formatRelativeDayLabel(item.examDate, { timeZone })} · ${formatDateShort(item.examDate, timeZone)}`
    : 'Exam date TBA';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.examName}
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
            {item.examName}
          </Text>
          {item.conductingBody ? (
            <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
              {item.conductingBody}
              {item.examCenter ? ` · ${item.examCenter}` : ''}
            </Text>
          ) : null}
        </View>
        <StatusBadge status={item.status} />
      </View>

      {item.syllabusTopics?.length > 0 ? (
        <View style={[styles.topicsRow, { marginTop: spacing.sm }]}>
          {item.syllabusTopics.slice(0, 4).map((topic) => (
            <View
              key={topic}
              style={[styles.topicChip, { backgroundColor: colors.accentSoft, borderRadius: radius.sm }]}
            >
              <Text style={[typography.meta, { color: colors.accent }]}>{topic}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {item.preparationNotes ? (
        <Text numberOfLines={2} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: spacing.sm }]}>
          {item.preparationNotes}
        </Text>
      ) : null}

      <View style={[styles.footerRow, { marginTop: spacing.md }]}>
        <View style={styles.metaItem}>
          <Calendar size={13} color={item.examDate ? colors.accent : colors.textMuted} />
          <Text
            style={[
              typography.meta,
              { color: item.examDate ? colors.accent : colors.textMuted },
            ]}
          >
            {examDateText}
          </Text>
        </View>

        <View style={styles.rightMeta}>
          {item.registrationNumber ? (
            <View style={styles.metaItem}>
              <Hash size={12} color={colors.textMuted} />
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                {item.registrationNumber}
              </Text>
            </View>
          ) : null}
          {item.admitCardUrl || item.officialUrl ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                openExternalUrl(item.admitCardUrl || item.officialUrl);
              }}
              accessibilityRole="button"
              accessibilityLabel="Open exam link"
              hitSlop={6}
              style={[styles.linkBtn, { backgroundColor: colors.accentSoft, borderRadius: radius.sm }]}
            >
              <ExternalLink size={13} color={colors.accent} />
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
  topicsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  topicChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

