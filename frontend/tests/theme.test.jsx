import { fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../src/context/ThemeContext';
import { renderWithProviders } from './testUtils';

function ThemeProbe() {
  const { theme, preference, setPreference } = useTheme();
  return (
    <View>
      <Text testID="mode">{theme.mode}</Text>
      <Text testID="pref">{preference}</Text>
      <Pressable onPress={() => setPreference('dark')}>
        <Text>SetDark</Text>
      </Pressable>
    </View>
  );
}

describe('ThemeContext', () => {
  it('defaults to light mode and switches to dark mode', async () => {
    const { getByTestId, getByText } = renderWithProviders(<ThemeProbe />);
    expect(getByTestId('mode').props.children).toBe('light');

    fireEvent.press(getByText('SetDark'));
    await waitFor(() => {
      expect(getByTestId('mode').props.children).toBe('dark');
      expect(getByTestId('pref').props.children).toBe('dark');
    });
  });
});

