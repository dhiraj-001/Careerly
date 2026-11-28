import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import * as examsApi from '../api/exams.api';
import * as interviewsApi from '../api/interviews.api';
import * as remindersApi from '../api/reminders.api';
import { useAuth } from '../context/AuthContext';
import {
  configureNotificationHandler,
  requestNotificationPermissions,
  syncLocalNotifications,
} from '../services/notificationService';

export function useNotificationSync() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;
    configureNotificationHandler();
    requestNotificationPermissions().catch(() => {});
  }, [isAuthenticated]);

  const remindersQuery = useQuery({
    queryKey: ['reminders', 'for-notifications'],
    queryFn: () => remindersApi.listReminders({ status: 'PENDING', limit: 50 }),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });

  const examsQuery = useQuery({
    queryKey: ['exams', 'for-notifications'],
    queryFn: () => examsApi.getUpcomingExams({ days: 90, limit: 30 }),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });

  const interviewsQuery = useQuery({
    queryKey: ['interviews', 'for-notifications'],
    queryFn: () => interviewsApi.getUpcomingInterviews({ days: 30, limit: 20 }),
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    if (remindersQuery.isLoading || examsQuery.isLoading || interviewsQuery.isLoading) return;

    syncLocalNotifications({
      reminders: remindersQuery.data?.items || [],
      exams: examsQuery.data?.items || [],
      interviews: interviewsQuery.data?.items || [],
    }).catch(() => {});
  }, [
    isAuthenticated,
    remindersQuery.data,
    remindersQuery.isLoading,
    examsQuery.data,
    examsQuery.isLoading,
    interviewsQuery.data,
    interviewsQuery.isLoading,
  ]);
}

