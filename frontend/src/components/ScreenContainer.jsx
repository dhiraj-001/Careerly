import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

export function ScreenContainer({
  children,
  edges = ['top'],
  keyboardAvoiding = false,
  style,
}) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const paddingStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    backgroundColor: theme.colors.background,
  };

  if (keyboardAvoiding) {
    return (
      <KeyboardAvoidingView
        style={[styles.flex, paddingStyle, style]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {children}
      </KeyboardAvoidingView>
    );
  }

  return <View style={[styles.flex, paddingStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});

