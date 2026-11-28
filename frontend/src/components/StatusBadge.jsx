import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const TONE_MAP = {
  // Opportunity
  SAVED: { tone: 'neutral', label: 'Saved' },
  PLANNED: { tone: 'accent', label: 'Planned' },
  READY_TO_APPLY: { tone: 'warning', label: 'Ready to Apply' },
  APPLIED: { tone: 'accent', label: 'Applied' },
  CLOSED: { tone: 'neutral', label: 'Closed' },
  NOT_INTERESTED: { tone: 'neutral', label: 'Not Interested' },
  ARCHIVED: { tone: 'neutral', label: 'Archived' },

  // Application
  ASSESSMENT: { tone: 'warning', label: 'Assessment' },
  INTERVIEW: { tone: 'accent', label: 'Interview' },
  OFFER: { tone: 'success', label: 'Offer' },
  REJECTED: { tone: 'danger', label: 'Rejected' },
  WITHDRAWN: { tone: 'neutral', label: 'Withdrawn' },
  NO_RESPONSE: { tone: 'neutral', label: 'No Response' },

  // Reminder
  PENDING: { tone: 'warning', label: 'Pending' },
  COMPLETED: { tone: 'success', label: 'Completed' },
  DISMISSED: { tone: 'neutral', label: 'Dismissed' },

  // Watchlist
  ACTIVE: { tone: 'accent', label: 'Active' },
  CHECKED: { tone: 'success', label: 'Checked' },
  CANCELLED: { tone: 'neutral', label: 'Cancelled' },

  // Interview
  SCHEDULED: { tone: 'accent', label: 'Scheduled' },
  RESCHEDULED: { tone: 'warning', label: 'Rescheduled' },

  // Exam
  ADMIT_CARD_OUT: { tone: 'warning', label: 'Admit Card Out' },
  APPEARED: { tone: 'accent', label: 'Appeared' },
  RESULT_OUT: { tone: 'warning', label: 'Result Out' },
  PASSED: { tone: 'success', label: 'Passed' },
  MISSED: { tone: 'danger', label: 'Missed' },
};

export function StatusBadge({ status, labelOverride, toneOverride, style }) {
  const { theme } = useTheme();
  const { colors, radius } = theme;

  const meta = TONE_MAP[status] || { tone: 'neutral', label: status || 'Unknown' };
  const tone = toneOverride || meta.tone;
  const label = labelOverride || meta.label;

  const palette = {
    accent: { bg: colors.accentSoft, fg: colors.accent },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    neutral: { bg: colors.backgroundSecondary, fg: colors.textSecondary },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderRadius: radius.sm }, style]}>
      <Text numberOfLines={1} style={[styles.text, { color: palette.fg }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: '600',
  },
});

