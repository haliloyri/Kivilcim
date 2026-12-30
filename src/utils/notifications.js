import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getReadHistory } from '../db/db';
import { t } from '../locales/i18n';
import { ANALYTICS_EVENTS, trackEvent } from './analytics';
import { SUPABASE_LIVE, upsertPushToken, removePushToken } from '../services/supabase';
import { getNotificationAttachments, clearNotificationImageCache } from './notificationImages';

export const WEEKLY_RECAP_NOTIFICATION_TYPE = 'weekly_recap';

const REMINDER_WINDOW_HOURS = {
  morning: 7,
  noon: 12,
  evening: 19,
};

const REMINDER_WINDOW_MINUTES = {
  morning: 42,
  noon: 35,
  evening: 45,
};

// Weekend (Sat/Sun) shifted hours — later start, relaxed schedule
const REMINDER_WINDOW_HOURS_WEEKEND = {
  morning: 9,
  noon: 13,
  evening: 20,
};

const REMINDER_WINDOW_MINUTES_WEEKEND = {
  morning: 30,
  noon: 5,
  evening: 15,
};

// expo-notifications weekday: 1=Sunday, 2=Monday, ..., 7=Saturday
const WEEKDAYS = [2, 3, 4, 5, 6]; // Mon–Fri
const WEEKEND_DAYS = [7, 1]; // Sat, Sun

const getReminderHour = (windowKey, explicitHour, isWeekend = false) => {
  // NOTE: `Number(null)` is 0, not NaN — so a null/undefined/'' explicitHour must
  // be rejected *before* coercion, otherwise every reminder collapses to hour 0
  // (midnight) and only the minute varies.
  const hasExplicit = explicitHour !== null && explicitHour !== undefined && explicitHour !== '';
  const parsedHour = hasExplicit ? Number(explicitHour) : NaN;
  if (!Number.isNaN(parsedHour) && parsedHour >= 0 && parsedHour <= 23) {
    return parsedHour;
  }
  if (isWeekend) {
    return REMINDER_WINDOW_HOURS_WEEKEND[windowKey] ?? REMINDER_WINDOW_HOURS_WEEKEND.evening;
  }
  return REMINDER_WINDOW_HOURS[windowKey] ?? REMINDER_WINDOW_HOURS.evening;
};

const getReminderMinute = (windowKey, isWeekend = false) => {
  if (isWeekend) {
    return REMINDER_WINDOW_MINUTES_WEEKEND[windowKey] ?? REMINDER_WINDOW_MINUTES_WEEKEND.evening;
  }
  return REMINDER_WINDOW_MINUTES[windowKey] ?? REMINDER_WINDOW_MINUTES.evening;
};

/**
 * The single daily reminder time picked on the Profile tab.
 * @returns {{hour: number, minute: number}|null} null when not set or not valid
 */
export const normalizeReminderTime = (time) => {
  const hour = Number(time?.hour);
  const minute = Number(time?.minute);
  const valid = time != null && Number.isInteger(hour) && Number.isInteger(minute)
    && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
  return valid ? { hour, minute } : null;
};

// Albi thumbnail pose per notification type (iOS only, see notificationImages.js).
const NOTIFICATION_POSE = { daily: 'okuma', streak: 'dark_mode', weekly: 'hedef_tamam' };

// Adds the Albi image when one could be prepared; without it the notification
// is scheduled exactly as before.
const withAttachments = async (content, kind) => {
  const attachments = await getNotificationAttachments(NOTIFICATION_POSE[kind]);
  return attachments.length > 0 ? { ...content, attachments } : content;
};

/**
 * Schedule a single notification for each day in `days` array at the given hour/minute.
 * Returns a promise that resolves when all are scheduled.
 */
const scheduleWeeklyForDays = async ({ days, hour, minute, makeContent }) => {
  for (const weekday of days) {
    await Notifications.scheduleNotificationAsync({
      // Built per day: each notification needs its own image file copy.
      content: await makeContent(),
      trigger: {
        type: 'weekly',
        weekday,
        hour,
        minute,
      },
    });
  }
};

const getPlanNotificationKey = (dailyStoryTarget) => {
  if (dailyStoryTarget <= 1) return 'notif_plan_1';
  if (dailyStoryTarget === 2) return 'notif_plan_2';
  return 'notif_plan_3';
};

const NOTIFICATION_SEGMENTS = {
  NEW_USER: 'new_user',
  ACTIVE_3D: 'active_3d',
  CHURN_RISK: 'churn_risk',
  SHARER_NON_PREMIUM: 'sharer_non_premium',
  STREAK_RISK: 'streak_risk',
  DEFAULT: 'default',
};

const getDaysSinceLastRead = async () => {
  try {
    const history = await getReadHistory(30);
    for (let i = history.length - 1; i >= 0; i -= 1) {
      if ((history[i]?.count || 0) > 0) {
        const lastReadDate = new Date(`${history[i].day}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        // Rounded: a daylight-saving change makes one day 23 or 25 hours long.
        return Math.round((today - lastReadDate) / (1000 * 60 * 60 * 24));
      }
    }
    return null;
  } catch (error) {
    console.warn('Read history could not be loaded for notification segmentation:', error);
    return null;
  }
};

const resolveNotificationSegment = async ({
  totalReads = 0,
  streak = 0,
  isPremium = false,
  shareCount = 0,
}) => {
  const daysSinceLastRead = await getDaysSinceLastRead();

  if (!isPremium && shareCount > 0) {
    return {
      segment: NOTIFICATION_SEGMENTS.SHARER_NON_PREMIUM,
      daysSinceLastRead,
    };
  }

  if (daysSinceLastRead != null && daysSinceLastRead >= 3) {
    return {
      segment: NOTIFICATION_SEGMENTS.CHURN_RISK,
      daysSinceLastRead,
    };
  }

  if (streak >= 3) {
    return {
      segment: NOTIFICATION_SEGMENTS.ACTIVE_3D,
      daysSinceLastRead,
    };
  }

  if (totalReads <= 3) {
    return {
      segment: NOTIFICATION_SEGMENTS.NEW_USER,
      daysSinceLastRead,
    };
  }

  return {
    segment: NOTIFICATION_SEGMENTS.DEFAULT,
    daysSinceLastRead,
  };
};

const getSegmentTemplateKey = (segment) => {
  if (segment === NOTIFICATION_SEGMENTS.NEW_USER) return 'notif_seg_new_user';
  if (segment === NOTIFICATION_SEGMENTS.ACTIVE_3D) return 'notif_seg_active_3d';
  if (segment === NOTIFICATION_SEGMENTS.CHURN_RISK) return 'notif_seg_churn_risk';
  if (segment === NOTIFICATION_SEGMENTS.SHARER_NON_PREMIUM) return 'notif_seg_sharer_non_premium';
  if (segment === NOTIFICATION_SEGMENTS.STREAK_RISK) return 'notif_seg_streak_risk';
  return null;
};

const buildNotificationBody = ({
  segment,
  lang,
  dailyStoryTarget,
  streak,
  daysSinceLastRead,
}) => {
  const templateKey = getSegmentTemplateKey(segment);
  const fallbackPlanKey = getPlanNotificationKey(dailyStoryTarget);

  if (!templateKey) {
    return {
      body: t(fallbackPlanKey, lang),
      bodyKey: fallbackPlanKey,
    };
  }

  const template = t(templateKey, lang);
  const body = template
    .replace('{{target}}', String(dailyStoryTarget))
    .replace('{{streak}}', String(streak || 0))
    .replace('{{daysAway}}', String(Math.max(1, daysSinceLastRead || 1)));

  return {
    body,
    bodyKey: templateKey,
  };
};

// Runs one at a time: each run cancels everything and schedules again, so two
// overlapping runs would leave every reminder scheduled twice.
let lastScheduleRun = Promise.resolve();
export function scheduleDailyNotifications(options = 'tr') {
  const run = lastScheduleRun.then(() => applySchedule(options));
  lastScheduleRun = run.catch(() => {});
  return run;
}

async function applySchedule(options) {
  const normalized = typeof options === 'string' ? { lang: options } : (options || {});
  const lang = normalized.lang || 'tr';
  // Master switch off (Profile → Hatırlatmalar): clear everything, schedule nothing.
  if (normalized.remindersEnabled === false) {
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    return;
  }
  // Support multi-window array or legacy single window
  const reminderWindows = Array.isArray(normalized.reminderWindows) && normalized.reminderWindows.length > 0
    ? normalized.reminderWindows.filter(w => ['morning', 'noon', 'evening'].includes(w))
    : [normalized.reminderWindow || 'evening'];
  const reminderWindow = reminderWindows[0];
  // Explicit hour preference (0-23), if the user set one — overrides the
  // window's default weekday/weekend hours. Validated inside getReminderHour.
  const reminderHour = normalized.reminderHour;
  // Set on the Profile tab: one reminder a day at this local time, in place of
  // the windows.
  const reminderTime = normalizeReminderTime(normalized.reminderTime);
  const dailyStoryTarget = Number(normalized.dailyStoryTarget) || 3;
  const totalReads = Number(normalized.totalReads) || 0;
  const streak = Number(normalized.streak) || 0;
  const shareCount = Number(normalized.shareCount) || 0;
  const isPremium = Boolean(normalized.isPremium);

  const { segment, daysSinceLastRead } = await resolveNotificationSegment({
    totalReads,
    streak,
    isPremium,
    shareCount,
  });
  const { body, bodyKey } = buildNotificationBody({
    segment,
    lang,
    dailyStoryTarget,
    streak,
    daysSinceLastRead,
  });

  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: askStatus } = await Notifications.requestPermissionsAsync();
    if (askStatus !== 'granted') {
      await trackEvent(ANALYTICS_EVENTS.NOTIFICATION_SCHEDULED, {
        success: false,
        reason: 'permission_denied',
        platform: Platform.OS,
        lang,
        reminderWindow,
        reminderHourWeekday: getReminderHour(reminderWindow, reminderHour, false),
        reminderHourWeekend: getReminderHour(reminderWindow, reminderHour, true),
        dailyStoryTarget,
        segment,
        bodyKey,
      });
      return;
    }
  }

  // Clear existing scheduled notifications to avoid duplicates
  await Notifications.cancelAllScheduledNotificationsAsync();
  clearNotificationImageCache();

  // Android requires a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Daily Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#A4431E',
    });
  }

  const planKey = getPlanNotificationKey(dailyStoryTarget);

  const notifContent = (bodyText, kind) => withAttachments({
    title: t('brandText', lang),
    body: bodyText,
    sound: true,
    ...(Platform.OS === 'android' ? { channelId: 'default' } : {}),
  }, kind);

  if (reminderTime) {
    await Notifications.scheduleNotificationAsync({
      content: await notifContent(body, 'daily'),
      trigger: { type: 'daily', hour: reminderTime.hour, minute: reminderTime.minute },
    });
  }

  // Schedule weekday (Mon–Fri) and weekend (Sat–Sun) notifications per window
  for (const window of reminderTime ? [] : reminderWindows) {
    const weekdayHour = getReminderHour(window, reminderHour, false);
    const weekdayMinute = getReminderMinute(window, false);
    const weekendHour = getReminderHour(window, reminderHour, true);
    const weekendMinute = getReminderMinute(window, true);

    await scheduleWeeklyForDays({
      days: WEEKDAYS,
      hour: weekdayHour,
      minute: weekdayMinute,
      makeContent: () => notifContent(body, 'daily'),
    });

    await scheduleWeeklyForDays({
      days: WEEKEND_DAYS,
      hour: weekendHour,
      minute: weekendMinute,
      makeContent: () => notifContent(body, 'daily'),
    });
  }

  // Streak-risk night reminder if streak >= 2, once, on the next evening the
  // streak can end: today if nothing was read yet, otherwise tomorrow. Reading
  // reschedules it (UserDataContext).
  // Weekday: 22:30 — Weekend: 21:45 (earlier, people sleep earlier on weekends)
  const streakRiskAt = new Date();
  if (daysSinceLastRead === 0) streakRiskAt.setDate(streakRiskAt.getDate() + 1);
  if ([0, 6].includes(streakRiskAt.getDay())) streakRiskAt.setHours(21, 45, 0, 0);
  else streakRiskAt.setHours(22, 30, 0, 0);
  if (streak >= 2 && streakRiskAt > new Date()) {
    const { body: streakRiskBody } = buildNotificationBody({
      segment: NOTIFICATION_SEGMENTS.STREAK_RISK,
      lang,
      dailyStoryTarget,
      streak,
      daysSinceLastRead,
    });
    await Notifications.scheduleNotificationAsync({
      content: await notifContent(streakRiskBody, 'streak'),
      trigger: { type: 'date', date: streakRiskAt },
    });
  }

  // Weekly recap ("Haftam"): Sunday 18:30, only for readers with something to
  // look back on. Tapping it deep-links to Yolum and opens the share card.
  if (totalReads > 0) {
    await Notifications.scheduleNotificationAsync({
      content: await withAttachments({
        title: t('career.notif.weeklyTitle', lang),
        body: t('career.notif.weeklyBody', lang),
        sound: true,
        data: { type: WEEKLY_RECAP_NOTIFICATION_TYPE },
        ...(Platform.OS === 'android' ? { channelId: 'default' } : {}),
      }, 'weekly'),
      trigger: { type: 'weekly', weekday: 1, hour: 18, minute: 30 },
    });
  }

  await trackEvent(ANALYTICS_EVENTS.NOTIFICATION_SCHEDULED, {
    success: true,
    platform: Platform.OS,
    lang,
    reminderWindows,
    reminderWindow,
    reminderTime,
    reminderHourWeekday: getReminderHour(reminderWindow, reminderHour, false),
    reminderHourWeekend: getReminderHour(reminderWindow, reminderHour, true),
    dailyStoryTarget,
    totalReads,
    streak,
    shareCount,
    isPremium,
    segment,
    bodyKey,
    daysSinceLastRead,
    planKey,
  });
}

export function setupNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // Register default Android channel immediately at app launch
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'Daily Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#A4431E',
    }).catch(() => {});
  }
}

/**
 * Get next scheduled notification time for a reminder window.
 * @param {string} window - 'morning' | 'noon' | 'evening'
 * @returns {Date} Next scheduled notification date/time
 */
export const getNextNotificationTime = (window) => {
  const hour = REMINDER_WINDOW_HOURS[window] ?? REMINDER_WINDOW_HOURS.evening;
  const now = new Date();
  const next = new Date();
  next.setHours(hour, 0, 0, 0);

  // If time has already passed today, schedule for tomorrow
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  return next;
};

/**
 * Check if current local time falls within notification display windows.
 * Shows notification if within 1 hour before/after scheduled time.
 * @param {string} window - 'morning' | 'noon' | 'evening'
 * @returns {boolean}
 */
export const shouldShowNotificationNow = (window) => {
  const hour = REMINDER_WINDOW_HOURS[window] ?? REMINDER_WINDOW_HOURS.evening;
  const now = new Date();
  const currentHour = now.getHours();

  // Show notification 1 hour before to 2 hours after scheduled time
  const startHour = (hour - 1 + 24) % 24;
  const endHour = (hour + 2) % 24;

  if (startHour < endHour) {
    return currentHour >= startHour && currentHour < endHour;
  } else {
    // Wraps around midnight
    return currentHour >= startHour || currentHour < endHour;
  }
};

/**
 * Get formatted display time for a notification window.
 * @param {string} window - 'morning' | 'noon' | 'evening'
 * @param {string} lang - Language code ('tr', 'en', etc.)
 * @returns {string} Formatted time string (e.g., "08:00" or "8:00 AM")
 */
export const getNotificationWindowDisplayTime = (window, lang = 'tr') => {
  const hour = REMINDER_WINDOW_HOURS[window] ?? REMINDER_WINDOW_HOURS.evening;
  const pad = (n) => String(n).padStart(2, '0');

  if (lang === 'en') {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:00 ${ampm}`;
  }

  // Turkish 24-hour format
  return `${pad(hour)}:00`;
};

/**
 * Get human-readable window label.
 * @param {string} window - 'morning' | 'noon' | 'evening'
 * @param {string} lang - Language code
 * @returns {string} Window label (e.g., "Sabah", "Morning")
 */
export const getNotificationWindowLabel = (window, lang = 'tr') => {
  const labels = {
    tr: { morning: 'Sabah', noon: 'Öğlen', evening: 'Akşam' },
    en: { morning: 'Morning', noon: 'Noon', evening: 'Evening' },
    es: { morning: 'Mañana', noon: 'Mediodía', evening: 'Tarde' },
    de: { morning: 'Morgen', noon: 'Mittag', evening: 'Abend' },
  };

  const langLabels = labels[lang] || labels.en;
  return langLabels[window] || langLabels.evening;
};

/**
 * Ensure notification permission, prompting the OS dialog in-context if undetermined.
 * Safe to call multiple times: iOS/Android only surface the system dialog once.
 * @returns {Promise<boolean>} whether permission is granted
 */
export async function ensureNotificationPermission() {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return true;
    const { status: askStatus } = await Notifications.requestPermissionsAsync();
    return askStatus === 'granted';
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    return false;
  }
}

/**
 * Cancel all scheduled notifications.
 */
export async function cancelAllNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('Failed to cancel notifications:', error);
  }
}

/**
 * Get all scheduled notifications.
 * @returns {Promise<Array>} Array of scheduled notification objects
 */
export async function getScheduledNotifications() {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('Failed to get scheduled notifications:', error);
    return [];
  }
}

// ─── Push token (server-side notifications) ───────────────────────────────────

/**
 * Register this device for remote push notifications and save the Expo
 * push token to Supabase so the server can reach it.
 *
 * Call on app startup (after auth) and whenever the user logs in.
 *
 * @param {string|null} userId — Supabase auth user ID, or null for anonymous
 * @returns {string|null} The Expo push token, or null if unavailable
 */
export async function registerAndSavePushToken(userId = null) {
  // Offline build: no server stores the token, so do not hand it to Expo either.
  if (!SUPABASE_LIVE) return null;
  try {
    // Push notifications only work on physical devices
    const isDevice = Constants.isDevice ?? !Constants.expoGoConfig;
    if (!isDevice) {
      console.log('[push] Skipping push token — simulator/Expo Go');
      return null;
    }

    // Check only — never request here. This runs on every cold start, so a
    // request would put the OS prompt over the welcome screen with no context,
    // and an iOS denial is permanent (the in-context ask in onboarding would
    // then never get a chance). Onboarding registers the token itself once the
    // user grants permission there.
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      console.log('[push] Skipping push token — permission not granted yet');
      return null;
    }

    // Android requires a notification channel for push as well
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Albor Notifications',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#A4431E',
      });
    }

    const { data: tokenData } = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });

    if (!tokenData) return null;

    // Persist to Supabase push_tokens table
    await upsertPushToken(userId, tokenData, Platform.OS);

    console.log('[push] Token registered:', tokenData);
    return tokenData;
  } catch (error) {
    console.warn('[push] registerAndSavePushToken failed:', error?.message);
    return null;
  }
}

/**
 * Remove this device's push token from Supabase (call on logout).
 * The device will stop receiving server-side push notifications.
 *
 * @param {string|null} token — the token returned by registerAndSavePushToken
 */
export async function unregisterPushToken(token) {
  if (!token) return;
  try {
    await removePushToken(token);
    console.log('[push] Token removed from Supabase');
  } catch (error) {
    console.warn('[push] unregisterPushToken failed:', error?.message);
  }
}
