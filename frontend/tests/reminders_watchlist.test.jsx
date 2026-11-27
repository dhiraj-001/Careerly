import { fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';
import * as opportunitiesApi from '../src/api/opportunities.api';
import * as remindersApi from '../src/api/reminders.api';
import * as watchlistApi from '../src/api/watchlist.api';
import { ReminderFormScreen } from '../src/screens/reminders/ReminderFormScreen';
import { RemindersScreen } from '../src/screens/reminders/RemindersScreen';
import { WatchFormScreen } from '../src/screens/watchlist/WatchFormScreen';
import { WatchlistScreen } from '../src/screens/watchlist/WatchlistScreen';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/reminders.api', () => ({
  listReminders: jest.fn(),
  getUpcomingReminders: jest.fn(),
  getOverdueReminders: jest.fn(),
  createReminder: jest.fn(),
  completeReminder: jest.fn(),
  dismissReminder: jest.fn(),
}));

jest.mock('../src/api/opportunities.api', () => ({
  listOpportunities: jest.fn(),
}));

jest.mock('../src/api/watchlist.api', () => ({
  listWatches: jest.fn(),
  createWatch: jest.fn(),
  checkWatch: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'u1', timezone: 'Asia/Kolkata' } }),
}));

describe('Reminders & Company Watchlist', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows overdue pending reminders and supports complete/dismiss', async () => {
    remindersApi.listReminders.mockResolvedValue({ items: [], meta: { page: 1, total: 0, totalPages: 0 } });
    remindersApi.getOverdueReminders.mockResolvedValue({
      items: [
        {
          _id: 'r1',
          title: 'Follow up with Acme',
          type: 'FOLLOW_UP',
          status: 'PENDING',
          isOverdue: true,
          remindAt: '2026-11-20T09:00:00Z',
          priority: 'HIGH',
        },
      ],
      meta: { page: 1, total: 1, totalPages: 1 },
    });
    remindersApi.completeReminder.mockResolvedValue({ _id: 'r1', status: 'COMPLETED' });

    const nav = createMockNavigation();
    const { getByText, getAllByText, getByLabelText } = renderWithProviders(<RemindersScreen navigation={nav} />);

    fireEvent.press(getByText('Overdue'));
    await waitFor(() => {
      expect(getByText('Follow up with Acme')).toBeTruthy();
      expect(getAllByText('Overdue').length).toBeGreaterThanOrEqual(2);
    });

    fireEvent.press(getByLabelText('Mark reminder complete'));
    await waitFor(() => {
      expect(remindersApi.completeReminder).toHaveBeenCalledWith('r1');
    });
  });

  it('creates a reminder without requiring an opportunity', async () => {
    opportunitiesApi.listOpportunities.mockResolvedValue({ items: [], meta: { page: 1, total: 0, totalPages: 0 } });
    remindersApi.createReminder.mockResolvedValue({ _id: 'r2', title: 'Check ABC Company' });

    const nav = createMockNavigation();
    const { getByLabelText, getByText } = renderWithProviders(
      <ReminderFormScreen route={{ params: {} }} navigation={nav} />
    );

    fireEvent.changeText(getByLabelText('Title'), 'Check ABC Company');
    fireEvent.press(getByText('Create Reminder'));

    await waitFor(() => {
      expect(remindersApi.createReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Check ABC Company',
          opportunity: null,
        })
      );
    });
  });

  it('creates and lists company watches without an existing opportunity and marks checked', async () => {
    watchlistApi.listWatches.mockResolvedValue({
      items: [
        {
          _id: 'w1',
          companyName: 'ABC Company',
          roleOrDepartment: 'Summer Internships',
          expectedAdDate: '2026-12-15T00:00:00Z',
          status: 'ACTIVE',
        },
      ],
      meta: { page: 1, total: 1, totalPages: 1 },
    });
    watchlistApi.checkWatch.mockResolvedValue({ _id: 'w1', status: 'CHECKED' });
    watchlistApi.createWatch.mockResolvedValue({ _id: 'w2', companyName: 'XYZ Corp' });

    const nav = createMockNavigation();
    const { getByText, getByLabelText } = renderWithProviders(<WatchlistScreen navigation={nav} />);

    await waitFor(() => {
      expect(getByText('ABC Company')).toBeTruthy();
    });

    fireEvent.press(getByLabelText('Mark watch checked'));
    await waitFor(() => {
      expect(watchlistApi.checkWatch).toHaveBeenCalledWith('w1');
    });

    const form = renderWithProviders(<WatchFormScreen route={{ params: {} }} navigation={nav} />);
    fireEvent.changeText(form.getByLabelText('Company Name'), 'XYZ Corp');
    fireEvent.press(form.getByText('Save Company Watch'));

    await waitFor(() => {
      expect(watchlistApi.createWatch).toHaveBeenCalledWith(
        expect.objectContaining({ companyName: 'XYZ Corp' })
      );
    });
  });
});

