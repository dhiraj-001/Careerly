import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { GlassCard } from './GlassCard';

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { colors, spacing, typography } = theme;

  const [mounted, setMounted] = useState(visible);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reducedMotion) {
        opacity.setValue(1);
        scale.setValue(1);
        return;
      }
      opacity.setValue(0);
      scale.setValue(0.94);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          damping: 20,
          stiffness: 260,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      if (reducedMotion) {
        setMounted(false);
        return;
      }
      Animated.timing(opacity, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
  }, [mounted, opacity, reducedMotion, scale, visible]);

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity }]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        </Animated.View>
        <Animated.View style={{ opacity, transform: [{ scale }] }}>
          <GlassCard style={styles.dialog} intensity={70}>
            <Text style={[typography.sectionHeading, { color: colors.textPrimary }]}>{title}</Text>
            {message ? (
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm }]}>
                {message}
              </Text>
            ) : null}
            <View style={[styles.actions, { marginTop: spacing.lg }]}>
              <SecondaryButton title={cancelLabel} onPress={onCancel} style={{ flex: 1 }} />
              <PrimaryButton
                title={confirmLabel}
                onPress={onConfirm}
                tone={tone}
                loading={loading}
                style={{ flex: 1 }}
              />
            </View>
          </GlassCard>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});
