import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatDateOnlyLabel, formatDateTime, toDateOnlyString } from '../utils/date';
import { PrimaryButton } from './Buttons';

/**
 * Date/Time picker supporting both date-only ("YYYY-MM-DD") and full ISO timestamps.
 */
export function DateTimeField({
  label,
  required = false,
  value,
  onChange,
  mode = 'date', // 'date' | 'datetime'
  placeholder = 'Select date',
  allowClear = true,
  error,
  helperText,
  style,
}) {
  const { theme } = useTheme();
  const { colors, radius, typography, spacing } = theme;
  const [showPicker, setShowPicker] = useState(false);
  const [androidStep, setAndroidStep] = useState('date'); // 'date' | 'time'

  const parsedDate = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const displayText = (() => {
    if (!value) return '';
    if (mode === 'date') {
      return /^\d{4}-\d{2}-\d{2}$/.test(String(value))
        ? formatDateOnlyLabel(value)
        : formatDateOnlyLabel(toDateOnlyString(value));
    }
    return formatDateTime(value);
  })();

  const handleNativeChange = (_event, selectedDate) => {
    if (Platform.OS === 'android') {
      if (!selectedDate) {
        setShowPicker(false);
        setAndroidStep('date');
        return;
      }

      if (mode === 'datetime' && androidStep === 'date') {
        onChange(selectedDate.toISOString());
        setAndroidStep('time');
        return;
      }

      setShowPicker(false);
      setAndroidStep('date');
      onChange(mode === 'date' ? toDateOnlyString(selectedDate) : selectedDate.toISOString());
      return;
    }

    if (selectedDate) {
      onChange(mode === 'date' ? toDateOnlyString(selectedDate) : selectedDate.toISOString());
    }
  };

  return (
    <View style={[{ marginBottom: spacing.base }, style]}>
      {label ? (
        <Text style={[typography.bodySmall, styles.label, { color: colors.textPrimary }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <View style={styles.row}>
        <Pressable
          onPress={() => {
            setAndroidStep('date');
            setShowPicker((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityLabel={label || placeholder}
          style={({ pressed }) => [
            styles.trigger,
            {
              backgroundColor: colors.surface,
              borderColor: error ? colors.danger : colors.border,
              borderRadius: radius.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Calendar size={17} color={colors.textSecondary} />
          <Text
            numberOfLines={1}
            style={[
              typography.body,
              { color: displayText ? colors.textPrimary : colors.textMuted, flex: 1 },
            ]}
          >
            {displayText || placeholder}
          </Text>
        </Pressable>

        {allowClear && value ? (
          <Pressable
            onPress={() => onChange(null)}
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label || 'date'}`}
            style={[
              styles.clearBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <X size={16} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={[typography.meta, { color: colors.danger, marginTop: 4 }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[typography.meta, { color: colors.textSecondary, marginTop: 4 }]}>
          {helperText}
        </Text>
      ) : null}

      {showPicker ? (
        <View style={{ marginTop: spacing.sm }}>
          <DateTimePicker
            value={safeDate}
            mode={Platform.OS === 'android' ? androidStep : mode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleNativeChange}
          />
          {Platform.OS === 'ios' ? (
            <PrimaryButton
              title="Done"
              onPress={() => setShowPicker(false)}
              style={{ marginTop: spacing.xs, minHeight: 40 }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontWeight: '600',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trigger: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearBtn: {
    width: 46,
    height: 46,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

