import { fireEvent, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import React from 'react';
import * as vaultApi from '../src/api/vault.api';
import { VaultFormScreen } from '../src/screens/vault/VaultFormScreen';
import { VaultScreen } from '../src/screens/vault/VaultScreen';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/vault.api', () => ({
  listVaultItems: jest.fn(),
  createVaultItem: jest.fn(),
  updateVaultItem: jest.fn(),
  deleteVaultItem: jest.fn(),
}));

describe('Career Vault (Links & Resumes)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders saved profiles and resumes and copies link in 1 tap', async () => {
    vaultApi.listVaultItems.mockResolvedValue({
      items: [
        {
          _id: 'v1',
          title: 'GitHub',
          category: 'PROFILE',
          url: 'https://github.com/dhiraj',
          isPinned: true,
        },
      ],
      meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
    });

    const nav = createMockNavigation();
    const { getByText, getByLabelText } = renderWithProviders(<VaultScreen navigation={nav} />);

    await waitFor(() => {
      expect(getByText('GitHub')).toBeTruthy();
    });

    fireEvent.press(getByLabelText('Copy GitHub'));
    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith('https://github.com/dhiraj');
    });
  });

  it('validates and saves a new resume Drive link', async () => {
    vaultApi.createVaultItem.mockResolvedValue({ _id: 'v2', title: 'Backend Resume' });
    const nav = createMockNavigation();
    const { getByLabelText } = renderWithProviders(
      <VaultFormScreen route={{ params: {} }} navigation={nav} />
    );

    fireEvent.changeText(getByLabelText('Title'), 'Backend Resume');
    fireEvent.changeText(getByLabelText('URL / Drive Link'), 'https://drive.google.com/file/d/abc/view');
    fireEvent.press(getByLabelText('Save to Vault'));

    await waitFor(() => {
      expect(vaultApi.createVaultItem).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Backend Resume',
          url: 'https://drive.google.com/file/d/abc/view',
        })
      );
    });
  });
});

