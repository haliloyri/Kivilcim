const mockUpdatePreferences = jest.fn().mockResolvedValue();
let mockPreferences;

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }));
jest.mock('expo-store-review', () => ({}));
jest.mock('expo-clipboard', () => ({}));
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
}));
jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: { modalOverlay: '#000' },
    layout: { padding: { horizontal: 20, screenTop: 12 } },
    isDark: false, lang: 'en', themePreference: 'light', selectedCategories: [],
  }),
}));
jest.mock('../../context/UserDataContext', () => ({
  useUserData: () => ({
    isPremium: false, userProfile: {}, preferences: mockPreferences, updatePreferences: mockUpdatePreferences,
  }),
}));
jest.mock('../../context/StoriesContext', () => ({ useStories: () => ({ parentCategories: [] }) }));
jest.mock('../../context/CareerPathContext', () => ({ useCareerPath: () => ({ career: null }) }));
jest.mock('../../components/CategoryPill', () => 'CategoryPill');
jest.mock('../../utils/categoryImages', () => ({ getCategoryPillImage: () => ({ source: null }) }));
jest.mock('../../utils/adsConsent', () => ({ isPrivacyOptionsRequired: () => false, showPrivacyOptions: jest.fn() }));

import React from 'react';
import { Alert, KeyboardAvoidingView, Text, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import ProfileScreen from '../ProfileScreen';

let tree;
const navigation = { navigate: jest.fn() };

const render = async (preferences) => {
  mockPreferences = preferences;
  await act(async () => { tree = TestRenderer.create(<ProfileScreen navigation={navigation} />); });
};
const button = (label) => tree.root.findAllByType(TouchableOpacity)
  .find((node) => node.findAllByType(Text).some((text) => text.props.children === label));

afterEach(async () => {
  await act(async () => { tree.unmount(); });
  jest.clearAllMocks();
});

test('reminder times stay visible but disabled while reminders are off', async () => {
  await render({ remindersEnabled: false, reminderWindows: ['evening'] });
  ['Morning', 'Noon', 'Evening'].forEach((label) => expect(button(label).props.disabled).toBe(true));
});

test('a reminder time can be picked while reminders are on', async () => {
  await render({ remindersEnabled: true, reminderWindows: ['evening'] });
  expect(button('Morning').props.disabled).toBe(false);
  await act(async () => { await button('Morning').props.onPress(); });
  expect(mockUpdatePreferences).toHaveBeenCalledWith({ reminderWindows: ['evening', 'morning'] });
});

test('Go Premium opens the paywall; reset and delete ask for confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render({});
  act(() => button('Go Premium').props.onPress());
  expect(navigation.navigate).toHaveBeenCalledWith('Paywall', { source: 'profile_upsell', reason: 'profile_upgrade' });
  act(() => button('Reset app data').props.onPress());
  act(() => button('Delete account').props.onPress());
  expect(alert.mock.calls.map(([title]) => title)).toEqual(['Reset all app data?', 'Delete your account?']);
});

test('the name field opens inside a keyboard-avoiding sheet', async () => {
  await render({});
  act(() => button('Add your name →').props.onPress());
  const sheet = tree.root.findByType(KeyboardAvoidingView);
  expect(sheet.findAllByType(TextInput)).toHaveLength(1);
});
