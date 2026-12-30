const mockUpdatePreferences = jest.fn().mockResolvedValue();
const mockUpdateUserProfile = jest.fn().mockResolvedValue();
const mockSetLang = jest.fn();
const mockSetSelectedCategories = jest.fn().mockResolvedValue();
const mockSetItem = jest.fn().mockResolvedValue();
let mockPreferences;
let mockPermission;

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../components/icons/LucideIcon', () => 'LucideIcon');
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: (...args) => mockSetItem(...args),
}));
jest.mock('expo-store-review', () => ({}));
jest.mock('expo-clipboard', () => ({}));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: mockPermission })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: mockPermission })),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(),
}));
jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: { modalOverlay: '#000' },
    isDark: false, lang: 'en', setLang: mockSetLang, themePreference: 'light', selectedCategories: [3],
    setSelectedCategories: mockSetSelectedCategories,
  }),
}));
jest.mock('../../context/UserDataContext', () => ({
  useUserData: () => ({
    isPremium: false, userProfile: { displayName: 'Ada' }, preferences: mockPreferences,
    updatePreferences: mockUpdatePreferences, updateUserProfile: mockUpdateUserProfile,
  }),
}));
jest.mock('../../context/StoriesContext', () => ({ useStories: () => ({ parentCategories: [{ id: 3, name: 'History' }] }) }));
jest.mock('../../utils/adsConsent', () => ({ isPrivacyOptionsRequired: () => false, showPrivacyOptions: jest.fn() }));

import React from 'react';
import { Alert, KeyboardAvoidingView, Text, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import ProfileScreen from '../ProfileScreen';

let tree;
const navigation = { navigate: jest.fn() };

const render = async (preferences = {}, permission = 'granted') => {
  mockPreferences = preferences;
  mockPermission = permission;
  await act(async () => { tree = TestRenderer.create(<ProfileScreen navigation={navigation} />); });
};
// A pressable found by its accessibility label, or by the text it shows.
const button = (label) => {
  const pressables = tree.root.findAll((node) => typeof node.props.onPress === 'function');
  return pressables.find((node) => node.props.accessibilityLabel === label)
    || pressables.find((node) => node.findAllByType(Text).some((text) => text.props.children === label));
};
const press = async (label) => { await act(async () => { await button(label).props.onPress(); }); };

afterEach(async () => {
  await act(async () => { tree.unmount(); });
  jest.clearAllMocks();
});

test('changed topics are also saved with the account preferences', async () => {
  await render();
  await press('My interests, 1 topic');
  await press('History');
  await press('Save');
  expect(mockSetSelectedCategories).toHaveBeenCalledWith([]);
  expect(mockUpdatePreferences).toHaveBeenCalledWith({ categories: [] });
});

test('the status bar keeps a page-coloured backdrop while scrolling', async () => {
  await render();
  expect(tree.root.findAll((node) => node.props.testID === 'status-backdrop').length).toBeGreaterThan(0);
});

test('rows show the current values', async () => {
  await render({ remindersEnabled: true, reminderWindows: ['morning', 'evening'] });
  ['My interests, 1 topic', 'Language, English', 'Appearance, Light', 'Text size, Medium', 'Read aloud, 1×',
    'Reading reminder, Morning, Evening', 'Account and privacy', 'Help and feedback']
    .forEach((label) => expect(button(label)).toBeTruthy());
});

test('a choice is applied on Save and dropped on Cancel', async () => {
  await render();
  await press('Language, English');
  await press('Deutsch');
  await press('Cancel');
  expect(mockSetLang).not.toHaveBeenCalled();
  expect(button('Deutsch')).toBeUndefined();

  await press('Language, English');
  await press('Deutsch');
  await press('Save');
  expect(mockSetLang).toHaveBeenCalledWith('de');
  expect(button('Deutsch')).toBeUndefined();
});

test('the name field opens above the keyboard, and an empty name is not saved', async () => {
  await render();
  await press('Edit profile');
  const input = tree.root.findByType(KeyboardAvoidingView).findByType(TextInput);
  expect(input.props.value).toBe('Ada');

  act(() => input.props.onChangeText('   '));
  expect(button('Save').props.disabled).toBe(true);

  act(() => input.props.onChangeText('  Ada Lovelace '));
  await press('Save');
  expect(mockUpdateUserProfile).toHaveBeenCalledWith({ displayName: 'Ada Lovelace' });
});

test('reminders are not saved as on when notification permission is refused', async () => {
  await render({ remindersEnabled: true, reminderWindows: ['evening'] }, 'denied');
  expect(button('Reading reminder, Off')).toBeTruthy();
  await press('Reading reminder, Off');
  expect(button('Hour +').props.disabled).toBe(true);
  await press('Every day');
  await press('Save');
  expect(mockUpdatePreferences).not.toHaveBeenCalled();
  expect(button('Every day')).toBeTruthy();
});

test('the reminder is saved with one time of day', async () => {
  await render({ remindersEnabled: true, reminderWindows: ['evening'] });
  await press('Reading reminder, Evening');
  await press('Hour +');
  await press('Minute −');
  await press('Save');
  expect(mockUpdatePreferences).toHaveBeenCalledWith({ remindersEnabled: true, reminderTime: { hour: 21, minute: 45 } });
});

test('the reminder row shows the saved time', async () => {
  await render({ remindersEnabled: true, reminderTime: { hour: 7, minute: 30 } });
  expect(button('Reading reminder, 07:30')).toBeTruthy();
});

test('a failed save keeps the panel and its draft, and offers a retry', async () => {
  await render();
  mockSetItem.mockRejectedValueOnce(new Error('disk'));
  await press('Text size, Medium');
  await press('Large');
  await press('Save');
  expect(button('Large').props.accessibilityState).toEqual({ selected: true });
  expect(button('Text size, Medium')).toBeTruthy();

  await press('Try again');
  expect(button('Text size, Large')).toBeTruthy();
  expect(button('Save')).toBeUndefined();
});

test('Go Premium opens the paywall; reset and delete ask for confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render();
  await press('Account and privacy');
  await press('Reset app data');
  await press('Delete account');
  expect(alert.mock.calls.map(([title]) => title)).toEqual(['Reset all app data?', 'Delete your account?']);
  await press('Go Premium');
  expect(navigation.navigate).toHaveBeenCalledWith('Paywall', { source: 'profile_settings', reason: 'profile_upgrade' });
});
