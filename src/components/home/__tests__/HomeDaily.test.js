let mockIsDark = false;
let mockLang = 'tr';
let mockFocused = true;
let mockWindow = { width: 390, height: 844, scale: 2, fontScale: 1 };

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));
jest.mock('../../../utils/categoryImages', () => ({ getCategoryCover: () => null, getCategoryCoverId: () => 'general', getCategoryCoverColor: () => '#A4431E' }));
jest.mock('../../../context/ThemeContext', () => ({
  useTheme: () => ({ isDark: mockIsDark, lang: mockLang }),
}));

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import HomeDaily from '../HomeDaily';
import { DAILY_PALETTE } from '../../../theme/theme';
import { t } from '../../../locales/i18n';

const daily = { story_id: 1321, title: 'Polaroid’in anlık cevabı', hook: 'Kızı hâlâ bekliyordu.', description: 'Uzun açıklama' };
const half = { story_id: 2, title: 'Son Yaklaşma', parent_cat: 'Psikoloji' };
const other = { story_id: 2401, title: 'Kodak kendi icadından neden korktu?', parent_cat: 'Strateji', min: 6 };
const picks = [3, 4, 5].map((id) => ({ story_id: id, title: `Seçki ${id}`, parent_cat: 'Liderlik' }));
const recallStory = { story_id: 9, title: 'Batık maliyet yanılgısı', description: 'Bir kararı savunmuş olman doğru olduğu anlamına gelmez.' };

const view = (overrides = {}) => ({
  hasConversation: true,
  lifeAction: '',
  continueStory: half,
  picks,
  recall: { story: recallStory, idea: recallStory.description },
  journey: { count: 9, topic: 'Karar Verme' },
  ...overrides,
});

const baseProps = () => ({
  status: 'ready',
  story: daily,
  dailyStory: daily,
  cardState: 'NOT_STARTED',
  hasConversation: true,
  view: view(),
  getTopicLabel: (story) => story.parent_cat,
  onRead: jest.fn(),
  onToggleSave: jest.fn(),
  onDiscover: jest.fn(),
  onPrevious: jest.fn(),
  onReturnDaily: jest.fn(),
  onUndoUsed: jest.fn(),
  onUseInConversation: jest.fn(),
  onOpenStory: jest.fn(),
  onOpenLibrary: jest.fn(),
  onOpenPath: jest.fn(),
  onRetry: jest.fn(),
  onScrolledToTop: jest.fn(),
});

const render = (props) => {
  let tree;
  act(() => { tree = TestRenderer.create(<HomeDaily {...baseProps()} {...props} />); });
  return tree;
};
const texts = (tree) => tree.root.findAllByType(Text).map((node) => [].concat(node.props.children).join(''));
const button = (tree, label) => tree.root.findAll((node) => (
  typeof node.type !== 'string' && node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function'
  && String(node.props.accessibilityLabel || '').startsWith(label)
))[0];
const press = (node) => act(() => { node.props.onPress(); });

beforeEach(() => {
  mockIsDark = false;
  mockLang = 'tr';
  mockFocused = true;
  mockWindow = { width: 390, height: 844, scale: 2, fontScale: 1 };
});

describe('HomeDaily before the story is finished', () => {
  it('shows today\'s story with one main button, the quieter "another story" button and the unfinished row', () => {
    const props = baseProps();
    const tree = render(props);
    const shown = texts(tree);
    expect(shown).toEqual(expect.arrayContaining(['GÜNÜN HİKÂYESİ', daily.title, daily.hook, 'Okumaya başla', 'Başka bir hikâye', 'Kaldığın yerden', 'Son Yaklaşma']));
    expect(shown).not.toContain('Sohbette kullan');

    press(button(tree, 'Okumaya başla'));
    expect(props.onRead).toHaveBeenCalledWith(daily);
    press(button(tree, 'Başka bir hikâye'));
    expect(props.onDiscover).toHaveBeenCalled();
    press(button(tree, 'Kaldığın yerden'));
    expect(props.onOpenStory).toHaveBeenCalledWith(half, 'home_daily_continue');
    press(button(tree, 'Sonra okumak için kaydet'));
    expect(props.onToggleSave).toHaveBeenCalledWith(daily);
  });

  it('shows progress and "continue" for a started story, without the conversation button', () => {
    const tree = render({ cardState: 'IN_PROGRESS', progress: { percent: 55, chapter: 5, chapters: 9, minutesLeft: 2 } });
    const shown = texts(tree);
    expect(shown).toEqual(expect.arrayContaining(['Okumaya devam et', '5 / 9 bölüm · 2 dk kaldı', 'Başka bir hikâye']));
    expect(shown).not.toContain('Sohbette kullan');
    const percentOnly = render({ cardState: 'IN_PROGRESS', progress: { percent: 40, minutesLeft: null } });
    expect(texts(percentOnly)).toContain('%40 okundu');
  });

  it('locks the discover button while a story is loading', () => {
    const tree = render({ isDiscovering: true });
    expect(tree.root.findByProps({ testID: 'home-story-discover' }).props.disabled).toBe(true);
  });

  it('never shows the life action before completion', () => {
    const tree = render({ view: view({ lifeAction: 'Hangi şartlarda mümkün olurdu?' }) });
    expect(texts(tree)).not.toContain(t('homeDailyLifeTitle', 'tr'));
  });
});

describe('HomeDaily after the story is finished', () => {
  const doneProps = { cardState: 'COMPLETED', view: view({ continueStory: null, lifeAction: 'Peki, hangi şartlarda mümkün olurdu?' }) };

  it('keeps the story and leads with the conversation, then discovery', () => {
    const props = { ...baseProps(), ...doneProps };
    const tree = render(props);
    const shown = texts(tree);
    expect(shown).toEqual(expect.arrayContaining([
      'GÜNÜN HİKÂYESİ', daily.title, 'Bugünün hikâyesini tamamladın.', 'Sohbette kullan', 'Yeni hikâye keşfet',
      'Bugün hayatına taşı', '“Peki, hangi şartlarda mümkün olurdu?”',
    ]));
    expect(shown).not.toContain('Kaldığın yerden');

    press(button(tree, 'Sohbette kullan'));
    expect(props.onUseInConversation).toHaveBeenCalledWith(daily);
    press(button(tree, 'Yeni hikâye keşfet'));
    expect(props.onDiscover).toHaveBeenCalled();
    press(button(tree, 'Hikâyeyi yeniden oku'));
    expect(props.onRead).toHaveBeenCalledWith(daily);
  });

  it('says "again" on the picture and title only for a finished story', () => {
    expect(button(render(baseProps()), 'Hikâyeyi yeniden oku')).toBeUndefined();
    expect(button(render({ ...baseProps(), ...doneProps }), 'Hikâyeyi yeniden oku')).toBeTruthy();
  });

  it('says "you finished the story" for a discovered story', () => {
    const tree = render({ ...doneProps, story: other, isDiscovery: true });
    expect(texts(tree)).toContain('Hikâyeyi tamamladın.');
  });

  it('leads with discovery when the story has no conversation content', () => {
    const props = { ...baseProps(), ...doneProps, hasConversation: false };
    const tree = render(props);
    expect(texts(tree)).not.toContain('Sohbette kullan');
    press(button(tree, 'Yeni hikâye keşfet'));
    expect(props.onDiscover).toHaveBeenCalled();
    expect(tree.root.findAllByProps({ testID: 'home-story-discover' })).toHaveLength(0);
  });

  it('shows the used state with undo, one main button and no conversation button', () => {
    const props = { ...baseProps(), ...doneProps, cardState: 'USED_IN_CONVERSATION' };
    const tree = render(props);
    const shown = texts(tree);
    expect(shown).toEqual(expect.arrayContaining(['Bu hikâyeyi bir sohbete taşıdın.', 'Yeni hikâye keşfet', 'Geri al']));
    expect(shown).not.toContain('Sohbette kullan');
    expect(tree.root.findAllByProps({ testID: 'home-story-discover' })).toHaveLength(0);
    press(button(tree, 'Geri al'));
    expect(props.onUndoUsed).toHaveBeenCalledWith(daily);
    press(button(tree, 'Bu hikâyeyi bir sohbete taşıdın.'));
    expect(props.onUseInConversation).toHaveBeenCalledWith(daily);
  });

  it('opens at the top on the first focused return and reports it once', () => {
    const props = { ...baseProps(), ...doneProps, scrollToTop: true };
    mockFocused = false;
    const tree = render(props);
    expect(props.onScrolledToTop).not.toHaveBeenCalled();
    mockFocused = true;
    act(() => { tree.update(<HomeDaily {...props} />); });
    expect(props.onScrolledToTop).toHaveBeenCalledTimes(1);
  });
});

describe('HomeDaily discovery', () => {
  it('shows the discovered story, the way back and today\'s story once in a compact row', () => {
    const props = { ...baseProps(), story: other, isDiscovery: true, canGoBack: true, dailyState: 'COMPLETED' };
    const tree = render(props);
    const shown = texts(tree);
    expect(shown).toEqual(expect.arrayContaining(['STRATEJİ', other.title, '6 dk', 'Önceki hikâye', 'BUGÜNÜN HİKÂYESİ', daily.title, 'Tamamlandı']));
    expect(shown.filter((line) => line === daily.title)).toHaveLength(1);
    press(button(tree, 'Önceki hikâye'));
    expect(props.onPrevious).toHaveBeenCalled();
    press(button(tree, 'Bugünün hikâyesi'));
    expect(props.onReturnDaily).toHaveBeenCalled();
  });

  it('hides the compact row and the way back on today\'s story without history', () => {
    const tree = render();
    expect(tree.root.findAllByProps({ testID: 'home-story-today' })).toHaveLength(0);
    expect(texts(tree)).not.toContain('Önceki hikâye');
  });

  it('says when every new story was discovered and offers the Library, or a retry on error', () => {
    const props = { ...baseProps(), discoveryNotice: 'allDiscovered' };
    const done = render(props);
    expect(texts(done)).toContain('Tüm yeni hikâyeleri keşfettin.');
    press(button(done, 'Kitaplığıma git'));
    expect(props.onOpenLibrary).toHaveBeenCalled();

    const failed = render({ ...props, discoveryNotice: 'error' });
    expect(texts(failed)).toContain('Şu anda yeni bir hikâye getiremedik.');
    expect(texts(failed)).toContain(daily.title);
    press(button(failed, 'Tekrar dene'));
    expect(props.onDiscover).toHaveBeenCalled();
  });
});

describe('HomeDaily shared sections', () => {
  it('lists up to three picks and sends "explore" to the Library', () => {
    const props = baseProps();
    const tree = render(props);
    expect(texts(tree)).toEqual(expect.arrayContaining(['Senin için seçtik', 'Seçki 3', 'Seçki 4', 'Seçki 5']));
    press(button(tree, 'Liderlik, Seçki 4'));
    expect(props.onOpenStory).toHaveBeenCalledWith(picks[1], 'home_daily_picks');
    press(button(tree, 'Tüm hikâyeleri keşfet'));
    expect(props.onOpenLibrary).toHaveBeenCalled();
  });

  it('shows the Albi recall with pose 11 only when there is an older read', () => {
    const withRecall = render();
    const sources = withRecall.root.findAllByType(Image).map((node) => node.props.source);
    expect(sources).toContain(require('../../../../assets/albi/11-albi-ayrac-hatirlama.webp'));
    expect(texts(withRecall)).toEqual(expect.arrayContaining(['Bir zamanlar okumuştun', `“${recallStory.description}”`]));

    const newReader = render({ view: view({ recall: null, journey: null }) });
    expect(texts(newReader)).not.toContain('Bir zamanlar okumuştun');
    expect(newReader.root.findAllByType(Image).map((node) => node.props.source))
      .not.toContain(require('../../../../assets/albi/11-albi-ayrac-hatirlama.webp'));
  });

  it('reports the real journey and hides the count for a new reader', () => {
    const props = baseProps();
    const tree = render(props);
    expect(texts(tree)).toEqual(expect.arrayContaining(['9 hikâye okudun.', 'En çok okuduğun konu: Karar Verme.']));
    press(button(tree, 'Yolculuğun'));
    expect(props.onOpenPath).toHaveBeenCalled();

    const empty = render({ view: view({ journey: null }) });
    expect(texts(empty)).toContain(t('homeDailyJourneyEmpty', 'tr'));
    expect(texts(empty).some((line) => /\d+ hikâye/.test(line))).toBe(false);
  });
});

describe('HomeDaily states, themes, languages and sizes', () => {
  it('keeps the picture area while loading and offers retry and the Library on error', () => {
    const loading = render({ status: 'loading', story: null, dailyStory: null, view: null });
    const skeleton = loading.root.findByProps({ testID: 'home-daily-skeleton' });
    expect(skeleton.props.accessibilityLabel).toBe(t('homeDailyLoading', 'tr'));
    expect(texts(loading)).not.toContain(t('homeDailyLoading', 'tr'));

    const props = { ...baseProps(), status: 'error', story: null, dailyStory: null, view: null };
    const error = render(props);
    press(button(error, 'Tekrar dene'));
    expect(props.onRetry).toHaveBeenCalled();
    press(button(error, 'Tüm hikâyeleri keşfet'));
    expect(props.onOpenLibrary).toHaveBeenCalled();
  });

  it('uses the dark palette and the night picture in the dark theme', () => {
    mockIsDark = true;
    const tree = render();
    // The picture and the title carry the same label; the main button is the one with a fill.
    const main = tree.root.findAll((node) => String(node.props.accessibilityLabel || '').startsWith('Okumaya başla')
      && typeof node.props.style === 'function' && StyleSheet.flatten(node.props.style({ pressed: false }))?.backgroundColor)[0];
    const style = StyleSheet.flatten(main.props.style({ pressed: false }));
    expect(style.backgroundColor).toBe(DAILY_PALETTE.dark.primary);
    expect(tree.root.findAllByType(Image)[0].props.source).toBe(require('../../../../assets/stories/Polaroid-Koyu.png'));
  });

  it.each(['tr', 'en', 'es', 'de'])('renders %s without truncating any text', (lang) => {
    mockLang = lang;
    const tree = render({ cardState: 'COMPLETED', story: other, isDiscovery: true, canGoBack: true, view: view({ lifeAction: 'Q?' }) });
    expect(texts(tree)).toEqual(expect.arrayContaining([
      t('homeDailyUseInConversation', lang), t('homeStoryDiscover', lang), t('homeStoryPrevious', lang), t('homeStoryCompleted', lang),
    ]));
    tree.root.findAllByType(Text).forEach((node) => {
      expect(node.props.numberOfLines).toBeUndefined();
      expect(node.props.adjustsFontSizeToFit).toBeUndefined();
    });
  });

  it('shortens the picture on a short screen but not with large text', () => {
    const heroHeight = (tree) => StyleSheet.flatten(tree.root.findAll((node) => node.props.testID === 'home-daily-hero')[0].props.style).height;
    mockWindow = { width: 320, height: 568, scale: 2, fontScale: 1 };
    // Status bar inset (47) and the logo row (56) sit above the 4:3 picture.
    const short = heroHeight(render()) - 47 - 56;
    expect(short).toBeLessThan(320 / (4 / 3));
    expect(short).toBeGreaterThanOrEqual(160);

    mockWindow = { width: 320, height: 568, scale: 2, fontScale: 1.6 };
    const big = render();
    expect(heroHeight(big) - 47 - 56).toBeCloseTo(320 / (4 / 3));
    // Size and line height are left to the platform's own text scaling, never shrunk.
    const title = big.root.findAllByType(Text).find((node) => node.props.children === daily.title);
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontSize: 33.5, lineHeight: 37 });
    expect(title.props.allowFontScaling).not.toBe(false);
  });
});
