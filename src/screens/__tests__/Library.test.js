const mockStore = { saved: [], listeners: new Set() };
let mockStories = [];
let mockStoriesLoading = false;
let mockErrorMsg = null;
let mockPreferences;

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) };
});
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true, useScrollToTop: jest.fn() }));
jest.mock('../../utils/categoryImages', () => ({ getCategoryCover: () => null, getCategoryCoverId: () => 'general', getCategoryCoverColor: () => '#A4431E' }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false, lang: 'tr' }) }));
jest.mock('../../context/StoriesContext', () => ({
  useStories: () => ({
    stories: mockStories,
    parentCategories: [
      { id: 2, name: 'Psikoloji', raw_name: 'Psychology' },
      { id: 3, name: 'Liderlik', raw_name: 'Leadership' },
    ],
    storiesLoading: mockStoriesLoading,
    errorMsg: mockErrorMsg,
    refreshStories: jest.fn(),
  }),
}));
jest.mock('../../context/UserDataContext', () => {
  const React = require('react');
  return {
    useUserData: () => {
      const [, rerender] = React.useReducer((count) => count + 1, 0);
      React.useEffect(() => {
        mockStore.listeners.add(rerender);
        return () => mockStore.listeners.delete(rerender);
      }, []);
      return {
        history: [],
        preferences: mockPreferences,
        careerTakeaways: { 3: { reference: 'takeaway' } },
        inProgressStories: [{ id: '3', progress: 0.65 }],
        readCountsByStory: { 2: 1 },
        completedStories: [],
        favoriteCollections: { saved_for_later: mockStore.saved },
        toggleReadLater: async (id) => {
          mockStore.saved = mockStore.saved.includes(id) ? mockStore.saved.filter((item) => item !== id) : [...mockStore.saved, id];
          mockStore.listeners.forEach((listener) => listener());
        },
        consumeFreeRead: async () => true,
      };
    },
  };
});

import React from 'react';
import { StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import LibraryScreen from '../LibraryScreen';
import LibrarySavedScreen from '../LibrarySavedScreen';
import { BookGridCard, BookRow, StoryArt } from '../../components/library/LibraryParts';
import SearchScreen, { SEARCH_DEBOUNCE_MS } from '../SearchScreen';

const STORIES = [
  { story_id: 1, title: 'Kodak kendi icadından korktu', parent_cat: 'Liderlik', parent_cat_id: 3, source_book_id: 10, source_book: 'Yenilikçinin İkilemi', author: 'Clayton Christensen' },
  { story_id: 2, title: 'Işık ve gölge', parent_cat: 'Psikoloji', parent_cat_id: 2, source_book_id: 11, source_book: 'Hızlı ve Yavaş Düşünme', author: 'Daniel Kahneman' },
  { story_id: 3, title: 'Son yaklaşma', parent_cat: 'Psikoloji', parent_cat_id: 2, source_book_id: 11, source_book: 'Hızlı ve Yavaş Düşünme', author: 'Daniel Kahneman' },
];

const makeNavigation = () => ({
  navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn(), setParams: jest.fn(),
});

const render = (element) => {
  let tree;
  act(() => { tree = TestRenderer.create(element); });
  return tree;
};
const texts = (tree) => tree.root.findAllByType(Text).map((node) => [].concat(node.props.children).join(''));
const control = (tree, label, role) => tree.root.findAll((node) => (
  typeof node.type !== 'string' && typeof node.props.onPress === 'function'
  && (!role || node.props.accessibilityRole === role)
  && String(node.props.accessibilityLabel || '').startsWith(label)
))[0];
const press = async (node) => { await act(async () => { await node.props.onPress(); }); };
const isHidden = (tree, testID) => StyleSheet.flatten(tree.root.findByProps({ testID }).props.style).display === 'none';
const visibleStoryTitles = (tree) => tree.root.findByProps({ testID: 'library-tab-stories' })
  .findAllByType(Text)
  .map((node) => [].concat(node.props.children).join(''))
  .filter((text) => STORIES.some((story) => story.title === text));

beforeEach(() => {
  mockStore.saved = [];
  mockStore.listeners.clear();
  mockStories = STORIES;
  mockStoriesLoading = false;
  mockErrorMsg = null;
  mockPreferences = undefined;
});

describe('LibraryScreen', () => {
  it('shows a picture on every story row, but not with very large text', () => {
    const dimensions = jest.spyOn(require('react-native'), 'useWindowDimensions');
    const window = { width: 390, height: 844, scale: 3 };
    dimensions.mockReturnValue({ ...window, fontScale: 1 });
    const screen = <LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />;
    expect(render(screen).root.findAllByType(StoryArt).map((node) => node.props.story.story_id)).toEqual([1, 2, 3]);
    dimensions.mockReturnValue({ ...window, fontScale: 1.6 });
    const large = render(screen);
    expect(large.root.findAllByType(StoryArt)).toHaveLength(0);
    expect(visibleStoryTitles(large)).toHaveLength(3);
    dimensions.mockRestore();
  });

  it('shows books as a cover grid, and as rows with very large text', () => {
    const dimensions = jest.spyOn(require('react-native'), 'useWindowDimensions');
    const window = { width: 390, height: 844, scale: 3 };
    dimensions.mockReturnValue({ ...window, fontScale: 1 });
    const screen = <LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />;
    const grid = render(screen);
    expect(grid.root.findAllByType(BookGridCard).map((node) => node.props.book.id)).toEqual(['11', '10']);
    expect(grid.root.findAllByType(BookRow)).toHaveLength(0);
    dimensions.mockReturnValue({ ...window, fontScale: 1.6 });
    const large = render(screen);
    expect(large.root.findAllByType(BookGridCard)).toHaveLength(0);
    expect(large.root.findAllByType(BookRow)).toHaveLength(2);
    dimensions.mockRestore();
  });

  it('uses the three shortcuts without opening the filter sheet', async () => {
    const navigation = makeNavigation();
    const tree = render(<LibraryScreen navigation={navigation} route={{ params: {} }} />);
    await press(control(tree, 'Okuduklarım', 'button'));
    expect(visibleStoryTitles(tree)).toEqual(['Işık ve gölge']);
    await press(control(tree, 'Okuduklarım', 'button'));
    await press(control(tree, 'Çıkarımlarım', 'button'));
    expect(visibleStoryTitles(tree)).toEqual(['Son yaklaşma']);
    expect(control(tree, 'Psikoloji, Son yaklaşma', 'button').props.accessibilityHint).toContain('65% · Çıkarım saklandı');
    await press(control(tree, 'Kaydettiklerim', 'button'));
    expect(navigation.navigate).toHaveBeenCalledWith('LibrarySaved');
  });

  it('lists only the selected story collections, but keeps read stories and notes', async () => {
    mockStories = STORIES.map((story, index) => ({ ...story, version: index === 0 ? 'Opus56' : 'SON55' }));
    mockPreferences = { storyCollections: ['opus56'] };
    const tree = render(<LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />);
    expect(visibleStoryTitles(tree)).toEqual(['Kodak kendi icadından korktu']);
    await press(control(tree, 'Okuduklarım', 'button'));
    expect(visibleStoryTitles(tree)).toEqual(['Işık ve gölge']);
    await press(control(tree, 'Okuduklarım', 'button'));
    await press(control(tree, 'Çıkarımlarım', 'button'));
    expect(visibleStoryTitles(tree)).toEqual(['Son yaklaşma']);
  });

  it('follows the selected collections in books, topics and search too', async () => {
    mockStories = STORIES.map((story, index) => ({ ...story, version: index === 0 ? 'Opus56' : 'SON55' }));
    mockPreferences = { storyCollections: ['opus56'] };
    const tree = render(<LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />);
    // Story 2 of the second book is read, so the book stays with that one story.
    expect(control(tree, 'Hızlı ve Yavaş Düşünme', 'button').props.accessibilityLabel).toContain('1 hikâye');
    mockStore.saved = ['3'];
    await act(async () => { mockStore.listeners.forEach((listener) => listener()); });
    expect(control(tree, 'Hızlı ve Yavaş Düşünme', 'button').props.accessibilityLabel).toContain('2 hikâye');
  });

  it('switches tabs without losing the other lists', async () => {
    const tree = render(<LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />);
    expect(isHidden(tree, 'library-tab-stories')).toBe(false);
    expect(isHidden(tree, 'library-tab-books')).toBe(true);

    await press(control(tree, 'Kitaplar', 'tab'));
    expect(isHidden(tree, 'library-tab-stories')).toBe(true);
    expect(isHidden(tree, 'library-tab-books')).toBe(false);
    expect(texts(tree)).toContain('Hızlı ve Yavaş Düşünme');
    expect(texts(tree)).toContain('2 hikâye');
    // The stories list stays mounted (its scroll position survives).
    expect(visibleStoryTitles(tree)).toHaveLength(3);
  });

  it('opens the tab that Home or the saved page asks for', () => {
    const navigation = makeNavigation();
    const tree = render(<LibraryScreen navigation={navigation} route={{ params: { tab: 'topics' } }} />);
    expect(isHidden(tree, 'library-tab-topics')).toBe(false);
    expect(navigation.setParams).toHaveBeenCalledWith({ tab: undefined });
  });

  it('discards the filter draft when the sheet is closed and applies it on "Sonuçları göster"', async () => {
    const tree = render(<LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />);

    await press(control(tree, 'Filtrele', 'button'));
    await press(control(tree, 'Okuduklarım', 'radio'));
    await press(tree.root.findAll((node) => node.props.accessibilityLabel === 'Kapat' && typeof node.props.onPress === 'function').pop());
    expect(visibleStoryTitles(tree)).toHaveLength(3);

    await press(control(tree, 'Filtrele', 'button'));
    expect(control(tree, 'Tümü', 'radio').props.accessibilityState.checked).toBe(true);
    await press(control(tree, 'Okuduklarım', 'radio'));
    await press(control(tree, 'Sonuçları göster', 'button'));
    expect(visibleStoryTitles(tree)).toEqual(['Işık ve gölge']);
    expect(control(tree, 'Filtrele, 1 filtre açık', 'button')).toBeTruthy();
  });

  it('keeps the bookmark separate from opening the story and syncs it', async () => {
    const navigation = makeNavigation();
    const tree = render(<LibraryScreen navigation={navigation} route={{ params: {} }} />);
    await press(control(tree, 'Kaydet: Son yaklaşma', 'button'));
    expect(mockStore.saved).toEqual(['3']);
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(control(tree, 'Kaydı kaldır: Son yaklaşma', 'button')).toBeTruthy();

    await press(control(tree, 'Psikoloji, Son yaklaşma', 'button'));
    expect(navigation.navigate).toHaveBeenCalledWith('StoryDetail', { story: STORIES[2] });
  });

  it('opens a book or topic inside the Library stack', async () => {
    const navigation = makeNavigation();
    const tree = render(<LibraryScreen navigation={navigation} route={{ params: {} }} />);
    await press(control(tree, 'Hızlı ve Yavaş Düşünme', 'button'));
    expect(navigation.navigate).toHaveBeenCalledWith('LibraryStories', { kind: 'book', id: '11', title: 'Hızlı ve Yavaş Düşünme' });
    await press(tree.root.findAll((node) => node.props.accessibilityLabel === 'Liderlik' && typeof node.props.onPress === 'function')[0]);
    expect(navigation.navigate).toHaveBeenCalledWith('LibraryStories', { kind: 'topic', id: '3', title: 'Liderlik' });
  });

  it('shows a retry instead of an empty list when stories fail to load', () => {
    mockStories = [];
    mockErrorMsg = 'offline';
    const tree = render(<LibraryScreen navigation={makeNavigation()} route={{ params: {} }} />);
    expect(texts(tree)).toContain('Kitaplık yüklenemedi');
    expect(control(tree, 'Yeniden dene', 'button')).toBeTruthy();
  });
});

describe('LibrarySavedScreen', () => {
  it('shows the empty state after the last saved story is removed', async () => {
    mockStore.saved = ['1', '2'];
    const navigation = makeNavigation();
    const tree = render(<LibrarySavedScreen navigation={navigation} />);
    expect(texts(tree)).toContain('Kaydedilen hikâyeler');

    await press(control(tree, 'Kaydı kaldır: Kodak', 'button'));
    expect(texts(tree)).not.toContain('İlk hikâyeni kaydet');
    await press(control(tree, 'Kaydı kaldır: Işık', 'button'));
    expect(texts(tree)).toContain('İlk hikâyeni kaydet');
    expect(texts(tree)).not.toContain('Kaydedilen hikâyeler');

    await press(control(tree, 'Hikâyeleri keşfet', 'button'));
    expect(navigation.popTo).toHaveBeenCalledWith('LibraryHome', { tab: 'stories' });
    await press(control(tree, 'Geri', 'button'));
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('does not show the empty state while loading', () => {
    mockStories = [];
    mockStoriesLoading = true;
    const tree = render(<LibrarySavedScreen navigation={makeNavigation()} />);
    expect(texts(tree)).not.toContain('İlk hikâyeni kaydet');
  });
});

describe('SearchScreen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const type = (tree, value) => act(() => { tree.root.findByProps({ accessibilityLabel: 'Hikâye, kitap veya yazar ara', placeholder: 'Hikâye, kitap veya yazar ara' }).props.onChangeText(value); });
  const wait = (ms) => act(() => { jest.advanceTimersByTime(ms); });

  it('searches only the latest text after the pause', async () => {
    const tree = render(<SearchScreen navigation={makeNavigation()} route={{}} />);
    type(tree, 'ışık');
    wait(100);
    type(tree, 'kahneman');
    wait(SEARCH_DEBOUNCE_MS - 1);
    expect(texts(tree)).not.toContain('Hızlı ve Yavaş Düşünme');
    wait(1);
    expect(texts(tree)).toContain('Hızlı ve Yavaş Düşünme');
    expect(texts(tree)).not.toContain('Işık ve gölge');
  });

  it('keeps the query when nothing matches and clears it separately from closing', async () => {
    const navigation = makeNavigation();
    const tree = render(<SearchScreen navigation={navigation} route={{}} />);
    type(tree, 'zzz');
    wait(SEARCH_DEBOUNCE_MS);
    expect(texts(tree)).toContain('“zzz” için sonuç yok');

    await press(control(tree, 'Aramayı temizle', 'button'));
    expect(texts(tree)).toContain('Kitap, yazar ya da hikâye adı yaz.');
    expect(navigation.goBack).not.toHaveBeenCalled();

    await press(control(tree, 'Aramayı kapat', 'button'));
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('opens a book in the Library tab and a story in the reader', async () => {
    const navigation = makeNavigation();
    const tree = render(<SearchScreen navigation={navigation} route={{}} />);
    type(tree, 'IŞIK');
    wait(SEARCH_DEBOUNCE_MS);
    await press(control(tree, 'Psikoloji, Işık ve gölge', 'button'));
    expect(navigation.navigate).toHaveBeenCalledWith('StoryDetail', { story: STORIES[1] });

    type(tree, 'yenilikçi');
    wait(SEARCH_DEBOUNCE_MS);
    await press(control(tree, 'Yenilikçinin İkilemi', 'button'));
    expect(navigation.navigate).toHaveBeenCalledWith('MainTabs', {
      screen: 'LibraryTab',
      params: { screen: 'LibraryStories', params: { kind: 'book', id: '10', title: 'Yenilikçinin İkilemi' } },
    });
  });
});
