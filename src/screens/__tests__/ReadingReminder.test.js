jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn().mockResolvedValue() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false, lang: 'tr' }) }));
jest.mock('../../components/Albi', () => 'Albi');
jest.mock('../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('../../services/supabase', () => ({ getCachedDeviceUserId: () => null }));
const mockUpdatePreferences = jest.fn().mockResolvedValue();
jest.mock('../../context/UserDataContext', () => ({
  useUserData: () => ({ preferences: { remindersEnabled: false }, updatePreferences: mockUpdatePreferences }),
}));
const mockEnsurePermission = jest.fn();
jest.mock('../../utils/notifications', () => ({
  ensureNotificationPermission: (...args) => mockEnsurePermission(...args),
  registerAndSavePushToken: jest.fn().mockResolvedValue(),
}));

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReadingReminderScreen, { REMINDER_OFFER_KEY } from '../ReadingReminderScreen';

let tree;
const navigation = { goBack: jest.fn() };
const byId = (testID) => tree.root.findAll((node) => node.props.testID === testID && node.props.accessibilityRole)[0];
const press = async (testID) => { await act(async () => { await byId(testID).props.onPress(); }); };

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mockEnsurePermission.mockResolvedValue(true);
  await AsyncStorage.setItem(REMINDER_OFFER_KEY, 'pending');
  await act(async () => { tree = TestRenderer.create(<ReadingReminderScreen navigation={navigation} />); });
});
afterEach(async () => { await act(async () => { tree.unmount(); }); });

it('asks for permission only on confirm and saves the evening time by default', async () => {
  expect(mockEnsurePermission).not.toHaveBeenCalled();
  expect(byId('reminder-confirm').props.accessibilityLabel).toBe('21:00 için hatırlatma kur');
  await press('reminder-confirm');
  expect(mockEnsurePermission).toHaveBeenCalledTimes(1);
  expect(mockUpdatePreferences).toHaveBeenCalledWith({ remindersEnabled: true, reminderTime: { hour: 21, minute: 0 } });
  expect(await AsyncStorage.getItem(REMINDER_OFFER_KEY)).toBe('done');
  expect(navigation.goBack).toHaveBeenCalled();
});

it('saves a preset or a custom time', async () => {
  await press('reminder-morning');
  expect(byId('reminder-morning').props.accessibilityState.selected).toBe(true);
  expect(byId('reminder-confirm').props.accessibilityLabel).toBe('08:00 için hatırlatma kur');
  await press('reminder-custom');
  await press('reminder-hour-plus');
  await press('reminder-minute-plus');
  expect(byId('reminder-confirm').props.accessibilityLabel).toBe('22:15 için hatırlatma kur');
  await press('reminder-confirm');
  expect(mockUpdatePreferences).toHaveBeenCalledWith({ remindersEnabled: true, reminderTime: { hour: 22, minute: 15 } });
});

it('does not turn the reminder on when permission is denied', async () => {
  mockEnsurePermission.mockResolvedValue(false);
  await press('reminder-confirm');
  expect(mockUpdatePreferences).not.toHaveBeenCalled();
  expect(navigation.goBack).not.toHaveBeenCalled();
  expect(byId('reminder-denied')).toBeTruthy();
  expect(await AsyncStorage.getItem(REMINDER_OFFER_KEY)).toBe('done');
});

it('skips without asking for permission and does not offer again', async () => {
  await press('reminder-skip');
  expect(mockEnsurePermission).not.toHaveBeenCalled();
  expect(mockUpdatePreferences).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem(REMINDER_OFFER_KEY)).toBe('done');
  expect(navigation.goBack).toHaveBeenCalled();
});
