let mockDark = false;
let mockFontScale = 1;

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));
jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: mockDark, lang: 'tr' }) }));
jest.mock('../../../context/UserDataContext', () => ({ useUserData: () => ({}) }));
jest.mock('../../../hooks/useReducedMotion', () => () => false);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 844, scale: 3, fontScale: mockFontScale }),
}));

import React from 'react';
import { ScrollView, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { CelebrationCard } from '../CelebrationHost';

const texts = (tree) => tree.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''));
const flat = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const render = async (pending, props = {}) => {
  let tree;
  await act(async () => { tree = TestRenderer.create(<CelebrationCard pending={pending} onContinue={jest.fn()} onSeeAll={jest.fn()} {...props} />); });
  return tree;
};
const byLabel = (tree, label) => tree.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function');
const cardStyle = (tree) => flat(tree.root.findAll((node) => node.props.accessibilityViewIsModal)[0].props.style);
const heroHeight = (tree) => flat(tree.root.findByType(ScrollView).props.children[0].props.style).height;

beforeEach(() => { mockDark = false; mockFontScale = 1; });

describe('CelebrationCard', () => {
  test('one award: kicker, title, text, Continue and Close; no extra row or collection link', async () => {
    const onContinue = jest.fn();
    const tree = await render({ txId: 'tx1', primary: 'rota', more: [] }, { onContinue });
    const shown = texts(tree);
    expect(shown).toContain('YENİ KİLOMETRE TAŞI');
    expect(shown).toContain('Devam et');
    expect(shown.some((line) => /daha kazandın/.test(line))).toBe(false);
    expect(byLabel(tree, 'Başarılarımı gör')).toHaveLength(0);
    await act(async () => { byLabel(tree, 'Kapat')[0].props.onPress(); });
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  test('several awards: count excludes the main badge and the collection link appears', async () => {
    const onSeeAll = jest.fn();
    const tree = await render({ txId: 'tx2', primary: 'rota', more: ['history_1', 'cat_variety_3'] }, { onSeeAll });
    expect(texts(tree)).toContain('2 rozet daha kazandın');
    await act(async () => { byLabel(tree, 'Başarılarımı gör')[0].props.onPress(); });
    expect(onSeeAll).toHaveBeenCalledTimes(1);
  });

  test('category medal names its category and metal above the title', async () => {
    const tree = await render({ txId: 'tx3', primary: 'philosophy_5', more: [] });
    expect(texts(tree)[0]).toMatch(/ · /);
  });

  test('surface follows the theme', async () => {
    expect(cardStyle(await render({ txId: 'a', primary: 'rota', more: [] })).backgroundColor).toBe('#FFF9EF');
    mockDark = true;
    expect(cardStyle(await render({ txId: 'b', primary: 'rota', more: [] })).backgroundColor).toBe('#1E3046');
  });

  test('large text shrinks the scene and keeps Continue outside the scroll view', async () => {
    const normal = heroHeight(await render({ txId: 'c', primary: 'rota', more: [] }));
    mockFontScale = 2;
    const tree = await render({ txId: 'd', primary: 'rota', more: [] });
    expect(heroHeight(tree)).toBeLessThan(normal);
    const scroll = tree.root.findByType(ScrollView);
    expect(scroll.findAll((node) => node.props.accessibilityLabel === 'Devam et')).toHaveLength(0);
    expect(byLabel(tree, 'Devam et')).toHaveLength(1);
  });
});
