import { BlurView } from 'expo-blur';
import { Bell, BookmarkCheck, Briefcase, Home } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

const TAB_ICONS = {
  HomeTab: Home,
  OpportunitiesTab: BookmarkCheck,
  ApplicationsTab: Briefcase,
  RemindersTab: Bell,
};

function TabItem({ route, label, isFocused, onPress }) {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { colors, radius } = theme;
  const Icon = TAB_ICONS[route.name] || Home;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reducedMotion) return;
    if (isFocused) {
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 0.94,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          damping: 14,
          stiffness: 260,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocused, reducedMotion, scale]);

  return (
    <Animated.View style={{ flex: 1, transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tabButton,
          {
            borderRadius: radius.lg,
            backgroundColor: isFocused ? colors.accentSoft : 'transparent',
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Icon
          size={20}
          strokeWidth={isFocused ? 2.2 : 1.8}
          color={isFocused ? colors.accent : colors.textSecondary}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            {
              color: isFocused ? colors.accent : colors.textSecondary,
              fontWeight: isFocused ? '600' : '500',
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function GlassTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { colors, radius, spacing, shadowGlass } = theme;

  const bottomOffset = Math.max(insets.bottom, 10);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingBottom: bottomOffset, paddingHorizontal: spacing.base }]}
    >
      <View
        style={[
          styles.bar,
          shadowGlass,
          {
            borderRadius: radius.xl,
            borderColor: colors.borderGlass,
            backgroundColor:
              Platform.OS === 'ios' ? colors.surfaceGlass : colors.surfaceGlassFallback,
          },
        ]}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={60}
            tint={theme.isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label = options.tabBarLabel ?? options.title ?? route.name;
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TabItem
                key={route.key}
                route={route}
                label={label}
                isFocused={isFocused}
                onPress={onPress}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    overflow: 'hidden',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 3,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});
