jest.mock('../../../context/ThemeContext', () => {
  const theme = require('../../../theme/theme');
  return { useTheme: () => ({ colors: theme.colors.light, layout: theme.layout, isDark: false }) };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 20, bottom: 20 }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Icon' }));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  useReducedMotion: () => false,
}));
jest.mock('../../home/StoryCover', () => 'StoryCover');

import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import CardReader from '../CardReader';
import { parseStoryMarkup } from '../../../utils/storyMarkup';

const BODY = `[[story]]
${'a'.repeat(400)}

${'b'.repeat(400)}

[[lessons]]
$$**Başlık.** Ders.$$

[[reflect]]
&&Soru?&&`;
const VIEWPORT = 500;
const scrollTo = jest.fn();
const onFinish = jest.fn();
const onConversation = jest.fn();
const props = {
  story: { story_id: 1 }, title: 'Metrodaki kemancı', segments: parseStoryMarkup(BODY).segments,
  meta: 'Psikoloji', lang: 'tr', fontSize: 17, lineSpacing: 1.55, categoryTheme: {},
  listen: { playing: false, disabled: false, label: 'Dinle', onPress: jest.fn() },
  onOpenMenu: jest.fn(), onClose: jest.fn(),
  onConversation, onFinish, onScroll: jest.fn(), onViewportLayout: jest.fn(), onContentSizeChange: jest.fn(),
};

let tree;
const scroll = () => tree.root.findByType(ScrollView);
const button = (label) => tree.root.findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityLabel === label)[0];
const text = () => JSON.stringify(tree.toJSON());
// Cards are the direct children of the scroll view; each one measures itself.
const layoutCards = (height) => act(() => {
  React.Children.toArray(scroll().props.children).forEach((card, i) => {
    card.props.onLayout({ nativeEvent: { layout: { y: 16 + i * (height + 16), height } } });
  });
});
const scrollToY = (y) => act(() => scroll().props.onScroll({ nativeEvent: { contentOffset: { y } } }));

beforeEach(() => {
  jest.clearAllMocks();
  act(() => { tree = TestRenderer.create(<CardReader {...props} />); });
  scroll().instance.scrollTo = scrollTo; // the ref points at the mocked ScrollView
  act(() => scroll().props.onLayout({ nativeEvent: { layout: { height: VIEWPORT } } }));
  layoutCards(468);
});
afterEach(() => act(() => tree.unmount()));

it('starts on the first card with the title in the header and the cover shown', () => {
  expect(text()).toContain('Bölüm 1 / 4');
  expect(text()).toContain('Metrodaki kemancı');
  expect(text()).not.toContain('Önceki kart');
  expect(tree.root.findAllByType('StoryCover')).toHaveLength(1);
});

it('moves the progress line with the scroll and names the lesson card', () => {
  scrollToY(968);
  expect(text()).toContain('Bölüm 3 / 4');
  expect(text()).toContain('Bu hikâyeden ne çıkarıyoruz?');
});

it('jumps to the personal section from the pill, then offers to finish on the last card', () => {
  expect(text()).toContain('Sana Özel');
  expect(text()).not.toContain('Hikâyeyi tamamla');
  const pill = button('Sana Özel');
  act(() => pill.props.onPress());
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 1452, animated: true });
  scrollToY(1452);
  expect(text()).toContain('Hikâyeyi tamamla');
  expect(text()).not.toContain('Sana Özel');
});

it('stays on the same card when the text size changes', () => {
  scrollToY(484);
  scrollTo.mockClear();
  act(() => tree.update(<CardReader {...props} fontSize={22} />));
  layoutCards(800);
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 816, animated: false });
});

it('closes with the question, the first step and one main action', () => {
  const body = `${BODY}\n\n[[use]]\n%%context:self | Bir işte tıkandığında :: "Bu kez neyi farklı yapabilirim?"%%`;
  act(() => tree.update(<CardReader {...props} segments={parseStoryMarkup(body).segments} />));
  layoutCards(468);
  scrollToY(1452);
  expect(text()).toContain('Soru?');
  expect(text()).toContain('İlk adımın');
  expect(text()).toContain('“Bu kez neyi farklı yapabilirim?”');
  // The conversation link lives in the card, not as a second filled button.
  expect(text()).toContain('Sohbette kullan');
  expect(button('Sohbette Kullan')).toBeUndefined();
  act(() => tree.update(<CardReader {...props} segments={parseStoryMarkup(body).segments} finished />));
  expect(text()).toContain('Ana sayfaya dön');
  expect(text()).not.toContain('Hikâyeyi tamamla');
});

it('shows labelled question layers on their own card and sends the pill there first', () => {
  const layered = BODY.replace('&&Soru?&&', '**Günlük hayat**\n- Bir?\n- İki?\n\n**Dönüş**\n- Üç?\n\n&&Soru?&&');
  act(() => tree.update(<CardReader {...props} segments={parseStoryMarkup(layered).segments} />));
  layoutCards(468);
  expect(text()).toContain('Bölüm 1 / 5');
  ['Kendine Sor', 'Günlük hayat', 'Bir?', 'İki?', 'Dönüş', 'Üç?', 'Soru?'].forEach((s) => expect(text()).toContain(s));
  act(() => button('Sana Özel').props.onPress());
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 1452, animated: true });
  scrollToY(1452);
  expect(text()).toContain('Bölüm 4 / 5');
  act(() => button('Sana Özel').props.onPress());
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 1936, animated: true });
});
