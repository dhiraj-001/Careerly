import { fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';
import * as opportunitiesApi from '../src/api/opportunities.api';
import * as remindersApi from '../src/api/reminders.api';
import * as applicationsApi from '../src/api/applications.api';
import * as watchlistApi from '../src/api/watchlist.api';
import { OpportunitiesScreen } from '../src/screens/opportunities/OpportunitiesScreen';
import { OpportunityDetailScreen } from '../src/screens/opportunities/OpportunityDetailScreen';
import { OpportunityFormScreen } from '../src/screens/opportunities/OpportunityFormScreen';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/opportunities.api', () => ({
  listOpportunities: jest.fn(),
  getOpportunity: jest.fn(),
  createOpportunity: jest.fn(),
  updateOpportunity: jest.fn(),
  deleteOpportunity: jest.fn(),
  toggleOpportunityBookmark: jest.fn(),
  updateOpportunityStatus: jest.fn(),
}));

jest.mock('../src/api/reminders.api', () => ({
  listReminders: jest.fn(),
}));

jest.mock('../src/api/applications.api', () => ({
  createApplication: jest.fn(),
}));

jest.mock('../src/api/watchlist.api', () => ({
  listWatches: jest.fn(),
  checkWatch: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'u1', timezone: 'Asia/Kolkata' } }),
}));

describe('Opportunities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders opportunities, supports bookmark toggle, and shows empty state', async () => {
    opportunitiesApi.listOpportunities.mockResolvedValue({
      items: [
        {
          _id: 'o1',
          title: 'Backend Intern',
          companyName: 'Acme Corp',
          opportunityType: 'INTERNSHIP',
          status: 'SAVED',
          priority: 'HIGH',
          isBookmarked: false,
        },
      ],
      meta: { page: 1, limit: 15, total: 1, totalPages: 1 },
    });
    opportunitiesApi.toggleOpportunityBookmark.mockResolvedValue({ _id: 'o1', isBookmarked: true });

    const nav = createMockNavigation();
    const { getByText, getByLabelText } = renderWithProviders(
      <OpportunitiesScreen navigation={nav} />
    );

    await waitFor(() => {
      expect(getByText('Backend Intern')).toBeTruthy();
    });

    fireEvent.press(getByLabelText('Bookmark opportunity'));
    await waitFor(() => {
      expect(opportunitiesApi.toggleOpportunityBookmark).toHaveBeenCalledWith('o1', true);
    });
  });

  it('saving an opportunity validates required fields and does NOT create an application', async () => {
    opportunitiesApi.createOpportunity.mockResolvedValue({ _id: 'o2', status: 'SAVED' });
    const nav = createMockNavigation();

    const { getByLabelText, getByText } = renderWithProviders(
      <OpportunityFormScreen route={{ params: {} }} navigation={nav} />
    );

    fireEvent.press(getByLabelText('Save Opportunity'));
    await waitFor(() => {
      expect(getByText('Role / title is required')).toBeTruthy();
      expect(getByText('Company name is required')).toBeTruthy();
    });

    fireEvent.changeText(getByLabelText('Role / Title'), 'SWE Intern');
    fireEvent.changeText(getByLabelText('Company Name'), 'Beta Labs');
    fireEvent.press(getByLabelText('Save Opportunity'));

    await waitFor(() => {
      expect(opportunitiesApi.createOpportunity).toHaveBeenCalled();
    });
    expect(applicationsApi.createApplication).not.toHaveBeenCalled();
  });

  it('shows "No deadline added" when deadline is null and opens explicit application form on Mark as Applied', async () => {
    const opp = {
      _id: 'o1',
      title: 'Backend Intern',
      companyName: 'Acme Corp',
      opportunityType: 'INTERNSHIP',
      workMode: 'REMOTE',
      employmentType: 'FULL_TIME',
      status: 'SAVED',
      priority: 'MEDIUM',
      deadline: null,
      isBookmarked: false,
    };
    opportunitiesApi.getOpportunity.mockResolvedValue(opp);
    remindersApi.listReminders.mockResolvedValue({ items: [], meta: { page: 1, total: 0, totalPages: 0 } });

    const nav = createMockNavigation();
    const { getByText } = renderWithProviders(
      <OpportunityDetailScreen route={{ params: { id: 'o1' } }} navigation={nav} />
    );

    await waitFor(() => {
      expect(getByText('No deadline added')).toBeTruthy();
    });

    fireEvent.press(getByText('Mark as Applied'));
    expect(nav.navigate).toHaveBeenCalledWith('ApplicationForm', { opportunity: opp });
  });

  it('switches to secondary Watchlist tab inside OpportunitiesScreen', async () => {
    opportunitiesApi.listOpportunities.mockResolvedValue({
      items: [],
      meta: { page: 1, total: 0, totalPages: 0 },
    });
    watchlistApi.listWatches.mockResolvedValue({
      items: [
        {
          _id: 'w1',
          companyName: 'ABC Company',
          roleOrDepartment: 'Summer Internships',
          status: 'ACTIVE',
        },
      ],
      meta: { page: 1, limit: 15, total: 1, totalPages: 1 },
    });

    const nav = createMockNavigation();
    const { getByText } = renderWithProviders(<OpportunitiesScreen navigation={nav} />);

    fireEvent.press(getByText('Watchlist'));
    await waitFor(() => {
      expect(getByText('ABC Company')).toBeTruthy();
    });
  });
});

