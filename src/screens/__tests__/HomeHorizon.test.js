let mockViewportWidth = 360;
let mockIsDark = false;

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 42, bottom: 0 }) }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockViewportWidth, height: 800, scale: 1, fontScale: 1 }),
}));
jest.mock('../../utils/categoryImages', () => ({
  getCategoryPillImage: () => ({ source: 17 }),
  getCategoryCoverId: () => 'general',
  getCategoryCoverColor: () => '#A4431E',
  getCategoryImage: () => ({ source: 18 }),
  getCategoryCover: () => null,
}));
jest.mock('../../components/cards/NativeAdCard', () => {
  const mockReact = require('react');
  const mockText = require('react-native').Text;
  return () => mockReact.createElement(mockText, null, 'Ad');
});
jest.mock('../../context/ThemeContext', () => {
  const theme = require('../../theme/theme');
  return {
    useTheme: () => ({
      colors: theme.buildPalette(mockIsDark ? 'dark' : 'light'),
      typography: theme.typography,
      layout: theme.layout,
      isDark: mockIsDark,
      lang: 'tr',
    }),
  };
});

import React from 'react';
import { Image, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import HomeHorizon from '../HomeHorizon';
import StoryCover from '../../components/home/StoryCover';
import { t } from '../../locales/i18n';

const story = { story_id: 7, title: 'Küçük bir adım', parent_cat: 'Growth', parent_cat_id: 1, min: 3, source_book: 'Atomik Alışkanlıklar', author: 'James Clear' };
const makePath = (step = {}) => ({
  header: { titleKey: 'careerNode.firstLight.title', progress: 0.34 },
  step: { kind: 'story', missingRequirement: 'stories', remaining: 2, story, route: null, ...step },
});

const emptySections = { curated: { stories: [], total: 0 }, newest: [], editor: [], conversation: [], voice: [] };

const baseProps = () => ({
  navigation: { navigate: jest.fn() },
  homePath: makePath(),
  nextRankTitle: 'Meraklı Zihin',
  streak: 4,
  loading: false,
  isOffline: false,
  openStory: jest.fn(),
  getCategoryLabel: (item) => item.parent_cat,
  defaultMinutes: 9,
  categories: [],
  activeFilter: 'all',
  onSelectFilter: jest.fn(),
  entries: [],
  hasStories: true,
  checkIfRead: jest.fn(() => false),
  onLockedPress: jest.fn(),
  onLoadMore: jest.fn(),
  isFetchingMore: false,
  onOpenPath: jest.fn(),
  onStepPress: jest.fn(),
  isLocked: jest.fn(() => false),
  sections: emptySections,
  onShowList: jest.fn(),
  isFavorite: jest.fn(() => false),
  onToggleFavorite: jest.fn(),
  onPremiumPress: jest.fn(),
});

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  mockViewportWidth = 360;
  mockIsDark = false;
});

const mount = (overrides = {}) => {
  const props = { ...baseProps(), ...overrides };
  act(() => { tree = TestRenderer.create(<HomeHorizon {...props} greeting="Guten Morgen" />); });
  return props;
};

const textOf = (node) => [].concat(node.props.children)
  .filter((child) => typeof child === 'string' || typeof child === 'number')
  .join('');
const texts = () => tree.root.findAllByType(Text).map(textOf);
const heroArt = () => tree.root.findAllByType(Image).filter((node) => node.props.testID === 'hero-story-art');
const button = (label) => tree.root.findAllByType(TouchableOpacity)
  .find((node) => node.props.accessibilityLabel === label);

test('hides the greeting and search field while showing rank progress and a search button', () => {
  const props = mount();

  expect(texts()).toContain('İlk Işık');
  expect(texts()).not.toContain('Guten Morgen');
  expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
  expect(button(t('searchInputAccessibility', 'tr'))).toBeTruthy();
  act(() => button(t('searchInputAccessibility', 'tr')).props.onPress());
  expect(props.navigation.navigate).toHaveBeenCalledWith('Search');
});

test('uses the path-start title when there is no rank and hides a zero streak', () => {
  mount({
    homePath: {
      ...makePath({ kind: 'choose_path', story: null, route: 'CareerPathSelection' }),
      header: { titleKey: null, progress: 0 },
    },
    streak: 0,
  });

  expect(texts()).toContain(t('homePath.header.start', 'tr'));
  expect(texts()).not.toContain('0');
});

test('pressing the story step calls onStepPress', () => {
  const props = mount();
  const label = `${t('homePath.step.ctaRead', 'tr')}: ${story.title}`;

  expect(heroArt()).toHaveLength(1);
  expect(texts()).toContain('Atomik Alışkanlıklar · James Clear');
  act(() => button(label).props.onPress());
  expect(props.onStepPress).toHaveBeenCalledTimes(1);
});

test('today-complete steps have no story drawing and open the path', () => {
  const props = mount({ homePath: makePath({ kind: 'today_complete', story: null, route: 'ProgressTab' }) });

  expect(texts()).toContain('Bugünkü adım tamam, yarın devam');
  expect(heroArt()).toHaveLength(0);
  const openPathButtons = tree.root.findAllByType(TouchableOpacity)
    .filter((node) => node.props.accessibilityLabel === 'Yolumu aç');
  expect(openPathButtons.length).toBeGreaterThan(0);
  act(() => openPathButtons[openPathButtons.length - 1].props.onPress());
  expect(props.onStepPress).toHaveBeenCalledTimes(1);
});

test('sections with no stories do not leave empty headings', () => {
  mount();

  ['homeNewestTitle', 'homeEditorTitle', 'homeConversationTitle', 'homeVoiceTitle'].forEach((key) => {
    expect(texts()).not.toContain(t(key, 'tr'));
  });
  expect(texts()).toContain(t('homeAllStoriesTitle', 'tr'));
});

test('the category selection names the active category and its size', () => {
  const props = mount({
    categories: [{ key: 'all', label: 'Tümü' }, { key: 1, label: 'Finans' }],
    activeFilter: 1,
    sections: { ...emptySections, curated: { stories: [story], total: 12 } },
  });

  expect(texts()).toContain('Finans seçkisi · 12 hikâye');
  act(() => button('Tümünü gör: Finans seçkisi · 12 hikâye').props.onPress());
  expect(props.onShowList).toHaveBeenCalledWith('all', 1);
});

test('section links open their list in the feed', () => {
  const props = mount({ sections: { ...emptySections, newest: [story], voice: [story] } });

  act(() => button(t('homeNewestTitle', 'tr')).props.onPress());
  expect(props.onShowList).toHaveBeenLastCalledWith('newest', 'all');
  act(() => button(t('homeVoiceTitle', 'tr')).props.onPress());
  expect(props.onShowList).toHaveBeenLastCalledWith('voice', 'all');
});

test('a locked section story opens the lock handler, not the story', () => {
  const props = mount({ isLocked: () => true, sections: { ...emptySections, newest: [story] } });

  act(() => button('Küçük bir adım, Growth · James Clear').props.onPress());
  expect(props.onLockedPress).toHaveBeenCalledWith('home_section_newest', story.story_id);
  expect(props.openStory).not.toHaveBeenCalled();
});

test('every locked card shows one lock, outside the artwork', () => {
  const lockCount = () => tree.root.findAllByType('Ionicons').filter((node) => node.props.name === 'lock-closed').length;
  const overrides = {
    sections: { curated: { stories: [story], total: 1 }, newest: [story], editor: [story], conversation: [story], voice: [story] },
    entries: [{ key: 7, kind: 'free', story }],
  };
  mount({ ...overrides, isLocked: () => true });
  expect(lockCount()).toBe(6);
  tree.root.findAllByType(StoryCover).forEach((cover) => {
    expect(cover.findAllByType('Ionicons')).toHaveLength(0);
  });

  act(() => tree.unmount());
  mount(overrides);
  expect(lockCount()).toBe(0);
});

test('a feed card shows the book under the title and a status only when there is one', () => {
  const noStep = makePath({ kind: 'today_complete', story: null });
  const entries = [{ key: 7, kind: 'free', story }];
  mount({ homePath: noStep, entries });
  const all = texts();
  expect(all[all.indexOf(story.title) + 1]).toBe('Atomik Alışkanlıklar');
  expect(button('Küçük bir adım, Growth')).toBeTruthy();

  act(() => tree.unmount());
  mount({ homePath: noStep, entries, isLocked: () => true });
  expect(texts()).toContain(t('homePathStatusLocked', 'tr'));
});

test('the bookmark toggles the favourite without opening the story', () => {
  const props = mount({ isFavorite: () => true, sections: { ...emptySections, editor: [story] } });
  const bookmark = button('Favorilere ekle: Küçük bir adım');

  expect(bookmark.props.accessibilityState).toEqual({ selected: true });
  act(() => bookmark.props.onPress());
  expect(props.onToggleFavorite).toHaveBeenCalledWith(story.story_id);
  expect(props.openStory).not.toHaveBeenCalled();
});

test('the conversation shelf shows the hook, or the description without one', () => {
  const withHook = { ...story, story_id: 'h', hook: 'Hook', description: 'Hidden description' };
  const without = { ...story, story_id: 'd', hook: '', description: 'Description' };
  mount({ sections: { ...emptySections, conversation: [withHook, without] } });

  expect(texts()).toEqual(expect.arrayContaining(['Hook', 'Description']));
  expect(texts()).not.toContain('Hidden description');
});

test('the Premium banner shows only when asked and opens the paywall', () => {
  mount();
  expect(texts()).not.toContain(t('homePremiumTitle', 'tr'));
  act(() => tree.unmount());
  const props = mount({ showPremiumBanner: true, dailyQuota: 3 });
  const banner = tree.root.findAllByType(TouchableOpacity)
    .find((node) => String(node.props.accessibilityLabel).startsWith("Albor Premium'a Geç"));

  expect(banner.props.accessibilityLabel).toContain('Günlük 3 hikâye');
  act(() => banner.props.onPress());
  expect(props.onPremiumPress).toHaveBeenCalledTimes(1);
});

test('small dark screens show the offline state without a greeting', () => {
  mockViewportWidth = 360;
  mockIsDark = true;
  mount({ isOffline: true });

  expect(texts()).toContain('Çevrimdışısın. Bu cihazda kayıtlı hikâyeleri gösteriyoruz.');
  expect(texts()).not.toContain('Guten Morgen');
  expect(tree.root.findByType(StatusBar).props.barStyle).toBe('light-content');
  const rankTitle = tree.root.findAllByType(Text).find((node) => node.props.children === 'İlk Işık');
  expect(StyleSheet.flatten(rankTitle.props.style).fontSize).toBe(22);
});

test('the feed keeps an ad slot after the fifth story entry', () => {
  const feedStories = Array.from({ length: 6 }, (_, index) => ({
    ...story,
    story_id: index + 1,
    title: `Feed story ${index + 1}`,
  }));
  mount({
    
    entries: [
      ...feedStories.slice(0, 5).map((item) => ({ key: item.story_id, kind: 'free', story: item })),
      { key: 'ad-1', adSlot: true },
      { key: feedStories[5].story_id, kind: 'free', story: feedStories[5] },
    ],
  });
  const feedText = texts().filter((text) => text.startsWith('Feed story') || text === 'Ad');

  expect(feedText).toEqual([
    'Feed story 1', 'Feed story 2', 'Feed story 3', 'Feed story 4', 'Feed story 5', 'Ad', 'Feed story 6',
  ]);
});
