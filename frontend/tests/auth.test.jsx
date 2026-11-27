import { fireEvent, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import React from 'react';
import { Text, Pressable, View } from 'react-native';
import * as authApi from '../src/api/auth.api';
import { useAuth } from '../src/context/AuthContext';
import { LoginScreen } from '../src/screens/auth/LoginScreen';
import { RegisterScreen } from '../src/screens/auth/RegisterScreen';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/auth.api', () => ({
  login: jest.fn(),
  register: jest.fn(),
  logout: jest.fn(),
  getMe: jest.fn(),
}));

describe('Authentication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    SecureStore.__store.clear();
  });

  it('validates login inputs and submits normalized email', async () => {
    authApi.login.mockResolvedValue({
      user: { _id: 'u1', name: 'Dhiraj', email: 'dhiraj@example.com' },
      tokens: { accessToken: 'acc1', refreshToken: 'ref1' },
    });

    const nav = createMockNavigation();
    const { getByLabelText, getByText } = renderWithProviders(
      <LoginScreen navigation={nav} />,
      { withAuth: true }
    );

    fireEvent.press(getByText('Sign In'));
    await waitFor(() => {
      expect(getByText('Enter a valid email address')).toBeTruthy();
      expect(getByText('Password is required')).toBeTruthy();
    });

    fireEvent.changeText(getByLabelText('Email'), 'DHIRAJ@Example.com');
    fireEvent.changeText(getByLabelText('Password'), 'Password123');
    fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'dhiraj@example.com',
        password: 'Password123',
      });
    });
  });

  it('validates registration password policy', async () => {
    const nav = createMockNavigation();
    const { getByLabelText, getByText } = renderWithProviders(
      <RegisterScreen navigation={nav} />,
      { withAuth: true }
    );

    fireEvent.changeText(getByLabelText('Full Name'), 'Ada');
    fireEvent.changeText(getByLabelText('Email'), 'ada@example.com');
    fireEvent.changeText(getByLabelText('Password'), 'weak');
    fireEvent.press(getByLabelText('Create Account'));

    await waitFor(() => {
      expect(getByText('Password must be at least 8 characters')).toBeTruthy();
    });
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('restores session from SecureStore and clears tokens on logout', async () => {
    SecureStore.__store.set('ct_access_token', 'stored-access');
    SecureStore.__store.set('ct_refresh_token', 'stored-refresh');
    authApi.getMe.mockResolvedValue({ _id: 'u1', name: 'Dhiraj', email: 'dhiraj@example.com' });
    authApi.logout.mockResolvedValue(null);

    function SessionProbe() {
      const { user, isRestoring, logout } = useAuth();
      if (isRestoring) return <Text>Restoring</Text>;
      return (
        <View>
          <Text>{user ? user.email : 'LoggedOut'}</Text>
          <Pressable onPress={logout}>
            <Text>DoLogout</Text>
          </Pressable>
        </View>
      );
    }

    const { getByText } = renderWithProviders(<SessionProbe />, { withAuth: true });

    await waitFor(() => {
      expect(getByText('dhiraj@example.com')).toBeTruthy();
    });

    fireEvent.press(getByText('DoLogout'));
    await waitFor(() => {
      expect(getByText('LoggedOut')).toBeTruthy();
    });
    expect(SecureStore.__store.size).toBe(0);
  });
});

