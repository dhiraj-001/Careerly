import { Calendar, MapPin, Video } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getEnumLabel, INTERVIEW_TYPES } from '../constants/enums';
import { useTheme } from '../context/ThemeContext';
import { formatDateTime } from '../utils/date';
import { openExternalUrl } from '../utils/format';
import { StatusBadge } from './StatusBadge';

export function InterviewCard({ item, onPress }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadowCard } = theme;

  const opp = item.application?.opportunity;
  const companyRole = opp ? `${opp.title} · ${opp.companyName}` : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.roundName}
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
            {item.roundName}
          </Text>
          {companyRole ? (
            <Text numberOfLines={1} style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 2 }]}>
              {companyRole}
            </Text>
          ) : null}
        </View>
        <StatusBadge status={item.status} />
      </View>

      <View style={[styles.footerRow, { marginTop: spacing.md }]}>
        <View style={styles.metaItem}>
          <Calendar size={13} color={colors.textMuted} />
          <Text style={[typography.meta, { color: colors.textSecondary }]}>
            {formatDateTime(item.scheduledAt, item.timezone)} ({item.timezone})
          </Text>
        </View>

        <View style={styles.metaItem}>
          {item.meetingUrl ? (
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                openExternalUrl(item.meetingUrl);
              }}
              style={styles.metaItem}
            >
              <Video size={13} color={colors.accent} />
              <Text style={[typography.meta, { color: colors.accent }]}>Join link</Text>
            </Pressable>
          ) : item.location ? (
            <>
              <MapPin size={13} color={colors.textMuted} />
              <Text style={[typography.meta, { color: colors.textSecondary }]}>
                {item.location}
              </Text>
            </>
          ) : (
            <Text style={[typography.meta, { color: colors.textSecondary }]}>
              {getEnumLabel(INTERVIEW_TYPES, item.interviewType)}
            </Text>
          )}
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
    flexWrap: 'wrap',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

