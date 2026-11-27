import { Check, ChevronDown } from 'lucide-react-native';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { BottomSheet } from './BottomSheet';

export function SelectField({
  label,
  required = false,
  value,
  options = [],
  onChange,
  placeholder = 'Select an option',
  error,
  style,
}) {
  const [open, setOpen] = useState(false);
  const { theme } = useTheme();
  const { colors, radius, typography, spacing } = theme;

  const selected = options.find((opt) => opt.value === value);

  return (
    <View style={[{ marginBottom: spacing.base }, style]}>
      {label ? (
        <Text style={[typography.bodySmall, styles.label, { color: colors.textPrimary }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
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
        <Text
          numberOfLines={1}
          style={[
            typography.body,
            { color: selected ? colors.textPrimary : colors.textMuted, flex: 1 },
          ]}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={18} color={colors.textSecondary} />
      </Pressable>

      {error ? (
        <Text style={[typography.meta, { color: colors.danger, marginTop: 4 }]}>{error}</Text>
      ) : null}

      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label || 'Select'}>
        <FlatList
          data={options}
          keyExtractor={(item) => String(item.value)}
          renderItem={({ item }) => {
            const isSelected = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: isSelected ? colors.accentSoft : 'transparent',
                    borderRadius: radius.md,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    {
                      color: isSelected ? colors.accent : colors.textPrimary,
                      fontWeight: isSelected ? '600' : '400',
                    },
                  ]}
                >
                  {item.label}
                </Text>
                {isSelected ? <Check size={18} color={colors.accent} /> : null}
              </Pressable>
            );
          }}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontWeight: '600',
    marginBottom: 6,
  },
  trigger: {
    minHeight: 46,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  optionRow: {
    minHeight: 46,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

