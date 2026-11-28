import { fireEvent, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import React from 'react';
import * as examsApi from '../src/api/exams.api';
import { ExamFormScreen } from '../src/screens/exams/ExamFormScreen';
import { ExamsScreen } from '../src/screens/exams/ExamsScreen';
import { syncLocalNotifications } from '../src/services/notificationService';
import { createMockNavigation, renderWithProviders } from './testUtils';

jest.mock('../src/api/exams.api', () => ({
  listExams: jest.fn(),
  createExam: jest.fn(),
  updateExam: jest.fn(),
  deleteExam: jest.fn(),
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'u1', timezone: 'Asia/Kolkata' } }),
}));

describe('Applied Exams & Local Notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders applied exams list with exam date and syllabus topics', async () => {
    examsApi.listExams.mockResolvedValue({
      items: [
        {
          _id: 'e1',
          examName: 'GATE CS 2027',
          conductingBody: 'IIT',
          examDate: '2027-02-07T18:29:59.999Z',
          examDateIsDateOnly: true,
          examLocalDate: '2027-02-07',
          status: 'APPLIED',
          registrationNumber: 'CS27S10042',
          syllabusTopics: ['Algorithms', 'OS'],
          preparationNotes: 'Revise DP and paging.',
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    const nav = createMockNavigation();
    const { getByText } = renderWithProviders(<ExamsScreen navigation={nav} />);

    await waitFor(() => {
      expect(getByText('GATE CS 2027')).toBeTruthy();
      expect(getByText('Algorithms')).toBeTruthy();
      expect(getByText('CS27S10042')).toBeTruthy();
    });
  });

  it('validates and creates a new applied exam', async () => {
    examsApi.createExam.mockResolvedValue({ _id: 'e2', examName: 'TCS NQT' });
    const nav = createMockNavigation();

    const { getByLabelText, getByText } = renderWithProviders(
      <ExamFormScreen route={{ params: {} }} navigation={nav} />
    );

    fireEvent.press(getByLabelText('Save Exam'));
    await waitFor(() => {
      expect(getByText('Exam name is required')).toBeTruthy();
    });

    fireEvent.changeText(getByLabelText('Exam Name'), 'TCS NQT');
    fireEvent.changeText(getByLabelText('Syllabus / Topics to Prepare'), 'Aptitude, Coding');
    fireEvent.press(getByLabelText('Save Exam'));

    await waitFor(() => {
      expect(examsApi.createExam).toHaveBeenCalledWith(
        expect.objectContaining({
          examName: 'TCS NQT',
          syllabusTopics: ['Aptitude', 'Coding'],
        })
      );
    });
  });

  it('deduplicates and schedules local notifications for future reminders, exams, and interviews', async () => {
    const futureReminder = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const pastReminder = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    const futureExam = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const futureInterview = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const res = await syncLocalNotifications({
      reminders: [
        { _id: 'r1', title: 'Future rem', status: 'PENDING', remindAt: futureReminder },
        { _id: 'r2', title: 'Past rem', status: 'PENDING', remindAt: pastReminder },
        { _id: 'r3', title: 'Done rem', status: 'COMPLETED', remindAt: futureReminder },
      ],
      exams: [{ _id: 'e1', examName: 'GATE CS', status: 'APPLIED', examDate: futureExam }],
      interviews: [{ _id: 'i1', roundName: 'Tech Round', status: 'SCHEDULED', scheduledAt: futureInterview }],
    });

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(res.scheduled).toBe(3);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
  });
});

