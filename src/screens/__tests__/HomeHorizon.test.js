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
  getCategoryImage: () => ({ source: null }),
  getCategoryTheme: () => ({ strongBackgroundColor: '#334455', textColor: '#F5F1E8' }),
}));
jest.mock('../../components/NativeAdCard', () => {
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
import { StatusBar, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import HomeHorizon from '../HomeHorizon';
import StoryCover from '../../components/home/StoryCover';
import { t } from '../../locales/i18n';

const story = { story_id: 7, title: 'Küçük bir adım', parent_cat: 'Growth', parent_cat_id: 1, min: 3 };
const makePath = (step = {}) => ({
  header: { titleKey: 'careerNode.firstLight.title', progress: 0.34 },
  step: { kind: 'story', missingRequirement: 'stories', remaining: 2, story, route: null, ...step },
  sameCategory: null,
  newCategories: [],
  deepen: [],
});

const baseProps = () => ({
  navigation: { navigate: jest.fn() },
  homePath: makePath(),
  nextRankTitle: 'Meraklı Zihin',
  streak: 4,
  loading: false,
  isOffline: false,
  resumeItem: null,
  openStory: jest.fn(),
  getCategoryLabel: (item) => item.parent_cat,
  doneCount: 1,
  dailyTarget: 3,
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

  expect(tree.root.findAllByType(StoryCover)).toHaveLength(1);
  act(() => button(label).props.onPress());
  expect(props.onStepPress).toHaveBeenCalledTimes(1);
});

test('today-complete steps have no cover and open the path', () => {
  const props = mount({ homePath: makePath({ kind: 'today_complete', story: null, route: 'ProgressTab' }) });

  expect(texts()).toContain('Bugünkü adım tamam, yarın devam');
  expect(tree.root.findAllByType(StoryCover)).toHaveLength(0);
  const openPathButtons = tree.root.findAllByType(TouchableOpacity)
    .filter((node) => node.props.accessibilityLabel === 'Yolumu aç');
  expect(openPathButtons.length).toBeGreaterThan(0);
  act(() => openPathButtons[openPathButtons.length - 1].props.onPress());
  expect(props.onStepPress).toHaveBeenCalledTimes(1);
});

test('sections with no data do not leave empty headings', () => {
  mount({ homePath: { ...makePath(), sameCategory: null, newCategories: [], deepen: [] } });

  expect(texts()).not.toContain('Yeni bir kategori dene');
  expect(texts()).not.toContain('Bir hikâyeyi derinleştir');
  expect(texts().some((text) => text.includes('Category 1 içinde devam et'))).toBe(false);
});

test('resume strip appears below the next-step card', () => {
  mount({ resumeItem: { story, percent: 45, minutesLeft: 2 } });

  expect(texts()).toContain('Küçük bir adım');
  expect(texts().some((text) => text.includes('2 dk kaldı'))).toBe(true);
  expect(texts()).toContain(t('homePath.step.label', 'tr'));
});

test('a locked shelf story opens the lock handler, not the story', () => {
  const props = mount({
    isLocked: () => true,
    homePath: { ...makePath(), sameCategory: { categoryId: 1, stories: [story] } },
  });
  const storyButton = button('Küçük bir adım, Growth');

  expect(storyButton).toBeTruthy();
  act(() => storyButton.props.onPress());
  expect(props.onLockedPress).toHaveBeenCalledWith('home_path_shelf', story.story_id);
  expect(props.openStory).not.toHaveBeenCalled();
});

test('a conversation deepening story opens through the shared story handler', () => {
  const props = mount({
    homePath: { ...makePath(), deepen: [{ story, action: 'conversation' }] },
  });
  const deepenButton = button('Sohbette kullan: Küçük bir adım, Growth');

  expect(deepenButton).toBeTruthy();
  act(() => deepenButton.props.onPress());
  expect(props.openStory).toHaveBeenCalledWith(story, { source: 'home_path_deepen' });
  expect(props.navigation.navigate).not.toHaveBeenCalled();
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
    homePath: { ...makePath(), sameCategory: null },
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
