import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const NOTIF_ENABLED_KEY = 'ct_notifications_enabled';
const ANDROID_CHANNEL_ID = 'career-tracker-reminders';

let handlerConfigured = false;

export function configureNotificationHandler() {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Reminders & Exams',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
    lightColor: '#5968D8',
  });
}

export async function isNotificationsEnabled() {
  try {
    const val = await AsyncStorage.getItem(NOTIF_ENABLED_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export async function setNotificationsEnabled(enabled) {
  try {
    await AsyncStorage.setItem(NOTIF_ENABLED_KEY, enabled ? 'true' : 'false');
    if (!enabled) {
      await clearAllScheduledNotifications();
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getNotificationPermissionStatus() {
  if (Platform.OS === 'web') {
    return { granted: false, status: 'unavailable', canAskAgain: false };
  }
  const settings = await Notifications.getPermissionsAsync();
  return {
    granted: settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL,
    status: settings.status,
    canAskAgain: settings.canAskAgain ?? true,
  };
}

export async function requestNotificationPermissions() {
  if (Platform.OS === 'web') {
    return { granted: false, status: 'unavailable', canAskAgain: false };
  }
  configureNotificationHandler();
  await ensureNotificationChannel();

  const current = await getNotificationPermissionStatus();
  if (current.granted) return current;

  const requested = await Notifications.requestPermissionsAsync();
  return {
    granted:
      requested.granted ||
      requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL,
    status: requested.status,
    canAskAgain: requested.canAskAgain ?? false,
  };
}

export async function clearAllScheduledNotifications() {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore on unsupported environments
  }
}

function buildDateTrigger(date) {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
  };
}

/**
 * Replaces all scheduled local notifications with a fresh, deduplicated schedule
 * derived from backend reminders, exams, and interviews.
 */
export async function syncLocalNotifications({ reminders = [], exams = [], interviews = [] } = {}) {
  if (Platform.OS === 'web') return { scheduled: 0, skippedReason: 'web' };

  const enabled = await isNotificationsEnabled();
  if (!enabled) {
    await clearAllScheduledNotifications();
    return { scheduled: 0, skippedReason: 'disabled' };
  }

  const perm = await getNotificationPermissionStatus();
  if (!perm.granted) {
    return { scheduled: 0, skippedReason: 'permission_denied' };
  }

  configureNotificationHandler();
  await ensureNotificationChannel();
  await clearAllScheduledNotifications();

  const nowMs = Date.now();
  let scheduled = 0;

  // 1. Pending future reminders
  for (const rem of reminders) {
    if (rem.status !== 'PENDING' || !rem.remindAt) continue;
    const fireAt = new Date(rem.remindAt);
    if (Number.isNaN(fireAt.getTime()) || fireAt.getTime() <= nowMs + 5000) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: rem.title || 'Reminder',
        body: rem.description || 'You have a Careerly reminder due.',
        sound: true,
        data: { type: 'reminder', id: rem._id },
      },
      trigger: buildDateTrigger(fireAt),
    });
    scheduled += 1;
  }

  // 2. Upcoming exams (notify 24h before if still in future)
  for (const exam of exams) {
    if (!['PLANNED', 'APPLIED', 'ADMIT_CARD_OUT'].includes(exam.status) || !exam.examDate) continue;
    const examMs = new Date(exam.examDate).getTime();
    if (Number.isNaN(examMs) || examMs <= nowMs) continue;

    const oneDayBeforeMs = examMs - 24 * 60 * 60 * 1000;
    const notifyAt = oneDayBeforeMs > nowMs + 5000 ? new Date(oneDayBeforeMs) : new Date(nowMs + 15000);
    if (oneDayBeforeMs <= nowMs && examMs - nowMs > 24 * 60 * 60 * 1000) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Upcoming Exam: ${exam.examName}`,
        body: exam.conductingBody
          ? `${exam.conductingBody} — check your admit card & preparation notes.`
          : 'Review your preparation notes and exam details.',
        sound: true,
        data: { type: 'exam', id: exam._id },
      },
      trigger: buildDateTrigger(notifyAt),
    });
    scheduled += 1;
  }

  // 3. Upcoming interviews (notify 1h before)
  for (const iv of interviews) {
    if (!['SCHEDULED', 'RESCHEDULED'].includes(iv.status) || !iv.scheduledAt) continue;
    const ivMs = new Date(iv.scheduledAt).getTime();
    if (Number.isNaN(ivMs)) continue;

    const oneHourBeforeMs = ivMs - 60 * 60 * 1000;
    if (oneHourBeforeMs <= nowMs + 5000) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Interview in 1 hour: ${iv.roundName}`,
        body: iv.application?.opportunity?.companyName
          ? `${iv.application.opportunity.companyName} — ${iv.application.opportunity.title || ''}`
          : 'Get ready for your upcoming interview.',
        sound: true,
        data: { type: 'interview', id: iv._id },
      },
      trigger: buildDateTrigger(new Date(oneHourBeforeMs)),
    });
    scheduled += 1;
  }

  return { scheduled };
}

export async function sendTestNotification() {
  const perm = await requestNotificationPermissions();
  if (!perm.granted) {
    return { ok: false, reason: 'permission_denied' };
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Careerly Notifications Active',
      body: 'You will be notified for upcoming reminders, exams, and interviews.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });

  return { ok: true };
}

