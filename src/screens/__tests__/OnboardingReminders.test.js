jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn().mockResolvedValue() }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../components/home/HomeDaily', () => ({ getDailyArt: () => 1 }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock('../../hooks/useReducedMotion', () => () => true);
jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({
    isDark: false,
    lang: 'tr',
    setLang: jest.fn(),
    setSelectedCategories: jest.fn().mockResolvedValue(),
  }),
}));
jest.mock('../../context/StoriesContext', () => ({
  useStories: () => ({
    storiesLoading: false, contentLang: 'tr',
    parentCategories: [{ id: 1, name: 'Bilim', raw_name: 'Science' }, { id: 2, name: 'Tarih', raw_name: 'History' }],
  }),
}));
jest.mock('../../utils/analytics', () => ({
  ANALYTICS_EVENTS: {}, trackEvent: jest.fn(), setAnalyticsContext: jest.fn(),
}));
jest.mock('../../services/billing', () => ({ BILLING_LIVE: false }));
jest.mock('../../services/supabase', () => ({ SUPABASE_LIVE: false, getCachedDeviceUserId: () => null }));
jest.mock('../../services/offlineQueue', () => ({ enqueueAndSync: jest.fn() }));
jest.mock('../../services/migrateCareerPath', () => ({ migrateLegacyCareerPath: jest.fn().mockResolvedValue() }));
jest.mock('../../services/careerEvents', () => ({}));
jest.mock('../../db/userDb', () => ({}));
jest.mock('../../db/db', () => ({
  getTotalReads: jest.fn().mockResolvedValue(0),
  getStreak: jest.fn().mockResolvedValue(0),
  getLongestStreak: jest.fn().mockResolvedValue(0),
  getReadsPerCategory: jest.fn().mockResolvedValue({}),
  getReadCountsByStory: jest.fn().mockResolvedValue({}),
  getTodayReadsCount: jest.fn().mockResolvedValue(0),
  getStreakFreezes: jest.fn().mockResolvedValue([]),
  getReadHistory: jest.fn().mockResolvedValue([]),
  setSelectedCategories: jest.fn().mockResolvedValue(),
}));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'undetermined' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'denied' }),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notification-id'),
}));

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { UserDataProvider, useUserData } from '../../context/UserDataContext';
import { translations } from '../../locales/i18n';
import OnboardingScreen, { ONBOARDING_SAMPLE_KEY } from '../OnboardingScreen';

let tree;
let userData;
const Probe = () => { userData = useUserData(); return null; };
const App = () => (
  <UserDataProvider>
    <Probe />
    <OnboardingScreen navigation={{}} />
  </UserDataProvider>
);
const press = async (button) => { await act(async () => { await button.props.onPress(); }); };
const button = (testID) => tree.root.findAll((node) => node.props.testID === testID && node.props.accessibilityRole === 'button')[0];
const checkbox = (label) => tree.root.findAll(
  (node) => node.props.accessibilityRole === 'checkbox' && node.props.accessibilityLabel === label && node.props.onPress,
)[0];
const mount = async () => { await act(async () => { tree = TestRenderer.create(<App />); }); };
const expectNoReminderPrompt = () => {
  expect(userData.preferences).toMatchObject({ remindersEnabled: false, reminderWindows: [] });
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  await mount();
}, 15000);
afterEach(async () => { await act(async () => { tree.unmount(); }); });

it('goes straight home without topics, reminders or a permission prompt', async () => {
  await press(button('onboarding-skip'));
  expect(userData.isOnboarded).toBe(true);
  expect(userData.preferences.categories).toEqual([]);
  expectNoReminderPrompt();
  expect(JSON.parse(await AsyncStorage.getItem(ONBOARDING_SAMPLE_KEY))).toMatchObject({ storyId: '1321' });

  await act(async () => { tree.unmount(); });
  await mount();
  expectNoReminderPrompt();
});

it('continues from the topic page with nothing selected', async () => {
  await press(button('onboarding-choose'));
  expect(button('onboarding-save').props.accessibilityLabel).toBe('Seçmeden devam et');
  await press(button('onboarding-save'));
  expect(userData.isOnboarded).toBe(true);
  expect(userData.preferences.categories).toEqual([]);
  expectNoReminderPrompt();
});

it('saves a single topic and lets the reader undo a choice', async () => {
  await press(button('onboarding-choose'));
  await press(checkbox('Bilim'));
  await press(checkbox('Tarih'));
  await press(checkbox('Tarih'));
  expect(checkbox('Bilim').props.accessibilityState.checked).toBe(true);
  expect(checkbox('Tarih').props.accessibilityState.checked).toBe(false);
  expect(button('onboarding-save').props.accessibilityLabel).toBe('Seçimlerimi kaydet');
  await press(button('onboarding-save'));
  expect(userData.isOnboarded).toBe(true);
  expect(userData.preferences.categories).toEqual([1]);
  expectNoReminderPrompt();
});

it('keeps the choices when the reader steps back to the first page', async () => {
  await press(button('onboarding-choose'));
  await press(checkbox('Bilim'));
  await press(button('onboarding-back'));
  await press(button('onboarding-choose'));
  expect(checkbox('Bilim').props.accessibilityState.checked).toBe(true);
});

it('keeps the legacy default when onboarding has no explicit reminder answer', async () => {
  await act(async () => { await userData.saveOnboarding([], { minutes: 6 }); });
  expect(userData.preferences).toMatchObject({
    remindersEnabled: true, reminderWindows: ['evening'], reminderHour: 21,
  });
});

it.each(['en', 'tr', 'es', 'de'])('has the disabled reminder hint in %s', (lang) => {
  expect(translations[lang].profileRemindersDisabledSub).toEqual(expect.any(String));
  expect(translations[lang].profileRemindersDisabledSub.length).toBeGreaterThan(0);
});
