let mockStories = [];
let mockStoriesLoading = false;
let mockErrorMsg = null;
let mockRead = {};
let mockCareerEvents = [];
const mockRefresh = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../components/BadgeShareSheet', () => 'BadgeShareSheet');
jest.mock('../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) };
});
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true, useScrollToTop: jest.fn() }));
jest.mock('../../utils/categoryImages', () => ({ getCategoryCover: () => null, getCategoryCoverId: () => 'general', getCategoryCoverColor: () => '#A4431E' }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false, lang: 'tr' }) }));
jest.mock('../../context/StoriesContext', () => ({
  useStories: () => ({ stories: mockStories, storiesLoading: mockStoriesLoading, errorMsg: mockErrorMsg, refreshStories: mockRefresh }),
}));
jest.mock('../../context/UserDataContext', () => ({
  useUserData: () => ({
    history: [], readCountsByStory: mockRead, completedStories: [], inProgressStories: [], variantUsage: [], consumeFreeRead: async () => true,
  }),
}));
jest.mock('../../context/CareerPathContext', () => ({ useCareerPath: () => ({ careerEvents: mockCareerEvents, markPathTabSeen: jest.fn() }) }));

import React from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';
import ProgressScreen from '../ProgressScreen';
import YolumHistoryScreen from '../YolumHistoryScreen';
import YolumRoutesScreen from '../YolumRoutesScreen';
import { resetYolumStore } from '../../hooks/useYolum';

const STORIES = [1, 2, 3, 4].map((id) => ({ story_id: String(id), title: `Hikâye ${id}`, cat: 'Liderlik', parent_cat: 'Liderlik', parent_cat_id: 3, source_book_id: id, source_book: 'Kitap' }));
const navigation = { navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn() };
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const texts = (tree) => tree.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''));
const press = (tree, label) => act(async () => {
  await tree.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0].props.onPress();
});
const render = async (Screen) => {
  let tree;
  await act(async () => { tree = TestRenderer.create(<Screen navigation={navigation} />); });
  await flush();
  return tree;
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  resetYolumStore();
  mockStories = STORIES;
  mockStoriesLoading = false;
  mockErrorMsg = null;
  mockRead = {};
  mockCareerEvents = [];
});

const LEAD = 'Liderlik, Ekibine ne zaman alan açarsın?';
const radio = (tree, prefix) => tree.root.findAll((node) => node.props.accessibilityRole === 'radio' && typeof node.props.onPress === 'function'
  && node.props.accessibilityLabel.startsWith(prefix))[0];
const pick = (tree, prefix) => act(async () => { radio(tree, prefix).props.onPress(); });

describe('Yolum', () => {
  test('without a route it shows the first step and opens the route picker', async () => {
    const tree = await render(ProgressScreen);
    expect(texts(tree)).toContain('Nasıl bir yol seçersin?');
    await press(tree, 'Yolumu seç');
    expect(navigation.navigate).toHaveBeenCalledWith('YolumRoutes');
    act(() => tree.unmount());
  });

  test.each([[true], [false]])('the weekly recap notification opens the week card only when there is one (%s)', async (hasRead) => {
    mockCareerEvents = hasRead ? [{ storyId: '1', creditType: 'H', occurredAt: new Date().toISOString() }] : [];
    const nav = { ...navigation, setParams: jest.fn() };
    let tree;
    await act(async () => { tree = TestRenderer.create(<ProgressScreen navigation={nav} route={{ params: { openWeeklyRecap: 1 } }} />); });
    await flush();
    const sheet = tree.root.findByType('BadgeShareSheet');
    expect(sheet.props.visible).toBe(hasRead);
    expect(sheet.props.achievement?.kind).toBe(hasRead ? 'weekly' : undefined);
    expect(nav.setParams).toHaveBeenCalledWith({ openWeeklyRecap: undefined });
    act(() => tree.unmount());
  });

  test('picking a route saves it only on confirm and returns', async () => {
    const tree = await render(YolumRoutesScreen);
    const confirm = () => tree.root.findAll((node) => node.props.accessibilityLabel === 'Bu yolu seç' && node.props.accessibilityState)[0];
    expect(confirm().props.accessibilityState.disabled).toBe(true);
    await pick(tree, LEAD);
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBeNull();
    expect(confirm().props.accessibilityState.disabled).toBe(false);
    await press(tree, 'Bu yolu seç');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('lead');
    expect(navigation.goBack).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  test('leaving the picker with a draft keeps the active route', async () => {
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    const tree = await render(YolumRoutesScreen);
    expect(radio(tree, 'Liderlik').props.accessibilityLabel).toMatch(/Aktif/);
    await pick(tree, 'İletişim');
    expect(radio(tree, 'İletişim').props.accessibilityState.checked).toBe(true);
    act(() => tree.unmount());
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('lead');
  });

  test('a failed save keeps the old route and offers a retry', async () => {
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    const tree = await render(YolumRoutesScreen);
    await pick(tree, 'İletişim');
    AsyncStorage.setItem.mockRejectedValueOnce(new Error('offline'));
    await press(tree, 'Bu yolu seç');
    expect(texts(tree)).toContain('Rotan kaydedilemedi. Eski rotan duruyor.');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('lead');
    expect(navigation.goBack).not.toHaveBeenCalled();
    await press(tree, 'Tekrar dene');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('talk');
    act(() => tree.unmount());
  });

  test('switching routes and coming back keeps the progress of each route', async () => {
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    mockRead = { 1: 1, 2: 1 };
    let tree = await render(ProgressScreen);
    expect(texts(tree)).toContain('4 hikâyeden 2 tanesini tamamladın.');
    act(() => tree.unmount());

    tree = await render(YolumRoutesScreen);
    await pick(tree, 'İletişim');
    await press(tree, 'Bu yolu seç');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('talk');
    await pick(tree, 'Liderlik');
    expect(radio(tree, 'Liderlik').props.accessibilityLabel).toMatch(/2 \/ 4/);
    await press(tree, 'Bu yolu seç');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('lead');
    act(() => tree.unmount());

    tree = await render(ProgressScreen);
    expect(texts(tree)).toContain('4 hikâyeden 2 tanesini tamamladın.');
    expect(texts(tree)).toContain('Hikâye 3');
    act(() => tree.unmount());
  });

  test('all stops read shows the finished state without starting a new route', async () => {
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    mockRead = { 1: 1, 2: 1, 3: 2, 4: 1 };
    const tree = await render(ProgressScreen);
    expect(texts(tree)).toContain('4 hikâyenin tümünü tamamladın.');
    expect(texts(tree)).toContain('Yeni bir yol seç');
    expect(await AsyncStorage.getItem('@albor_yolum_route_v1')).toBe('lead');
    act(() => tree.unmount());
  });

  test('no stories and a load error shows the error state with a retry; it is not a finished route', async () => {
    mockStories = [];
    mockErrorMsg = 'offline';
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    const tree = await render(ProgressScreen);
    expect(texts(tree)).toContain('Rotan yüklenemedi');
    expect(texts(tree)).not.toContain('4 hikâyenin tümünü tamamladın.');
    await press(tree, 'Tekrar dene');
    expect(mockRefresh).toHaveBeenCalled();
    act(() => tree.unmount());
  });

  test('the next story card opens the reader', async () => {
    await AsyncStorage.setItem('@albor_yolum_route_v1', 'lead');
    const tree = await render(ProgressScreen);
    await press(tree, 'Sıradaki hikâye, Hikâye 1');
    expect(navigation.navigate).toHaveBeenCalledWith('StoryDetail', { story: STORIES[0] });
    act(() => tree.unmount());
  });

  test('history with no reads sends the reader to the Library', async () => {
    const tree = await render(YolumHistoryScreen);
    expect(texts(tree)).toContain('Henüz bir hikâye okumadın');
    await press(tree, 'Kitaplığa göz at');
    expect(navigation.navigate).toHaveBeenCalledWith('LibraryTab');
    act(() => tree.unmount());
  });
});
