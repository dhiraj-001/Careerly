import { fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';
import * as applicationsApi from '../src/api/applications.api';
import * as opportunitiesApi from '../src/api/opportunities.api';
import { ApplicationFormScreen } from '../src/screens/applications/ApplicationFormScreen';
import { ApplicationsScreen } from '../src/screens/applications/ApplicationsScreen';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/applications.api', () => ({
  listApplications: jest.fn(),
  createApplication: jest.fn(),
  updateApplication: jest.fn(),
}));

jest.mock('../src/api/opportunities.api', () => ({
  listOpportunities: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'u1', timezone: 'Asia/Kolkata' } }),
}));

describe('Applications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders applications list and filters by status', async () => {
    applicationsApi.listApplications.mockResolvedValue({
      items: [
        {
          _id: 'a1',
          status: 'INTERVIEW',
          appliedAt: '2026-11-20T10:00:00Z',
          currentStage: 'Tech Round 1',
          opportunity: { _id: 'o1', title: 'Backend Dev', companyName: 'CloudNine' },
        },
      ],
      meta: { page: 1, limit: 15, total: 1, totalPages: 1 },
    });

    const nav = createMockNavigation();
    const { getByText, getAllByText } = renderWithProviders(<ApplicationsScreen navigation={nav} />);

    await waitFor(() => {
      expect(getByText('Backend Dev')).toBeTruthy();
      expect(getAllByText('Interview').length).toBeGreaterThanOrEqual(2);
    });

    fireEvent.press(getByText('Offer'));
    await waitFor(() => {
      expect(applicationsApi.listApplications).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'OFFER' })
      );
    });
  });

  it('requires an opportunity and surfaces 409 conflict error clearly', async () => {
    opportunitiesApi.listOpportunities.mockResolvedValue({
      items: [{ _id: 'o1', title: 'Backend Dev', companyName: 'CloudNine' }],
      meta: { page: 1, total: 1, totalPages: 1 },
    });
    applicationsApi.createApplication.mockRejectedValue({
      status: 409,
      message: 'An active application already exists for this opportunity.',
    });

    const nav = createMockNavigation();
    const { getByText } = renderWithProviders(
      <ApplicationFormScreen
        route={{ params: { opportunity: { _id: 'o1', title: 'Backend Dev', companyName: 'CloudNine' } } }}
        navigation={nav}
      />
    );

    fireEvent.press(getByText('Submit Application Record'));

    await waitFor(() => {
      expect(getByText('An active application already exists for this opportunity.')).toBeTruthy();
    });
  });
});

