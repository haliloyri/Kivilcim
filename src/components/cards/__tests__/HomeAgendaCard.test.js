jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../../../utils/categoryImages', () => ({
  getCategoryCoverId: () => 'general',
  getCategoryCoverColor: () => '#A4431E',
  getCategoryCover: () => null,
}));
jest.mock('../../../context/ThemeContext', () => {
  const theme = require('../../../theme/theme');
  return {
    useTheme: () => ({ layout: theme.layout, isDark: false, lang: 'tr' }),
  };
});

import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import HomeAgendaCard from '../HomeAgendaCard';
import StoryCover from '../../home/StoryCover';
import { t } from '../../../locales/i18n';
import { toUpperFor } from '../../../utils/locale';

const nextStory = { story_id: 42, title: 'Sıradaki hikâye', parent_cat: 'Growth' };
const makePath = (overrides = {}) => ({
  id: 'agenda-2026-12',
  title: 'Yapay zekâ ve emeğin geleceği',
  publishMonth: '2026-12',
  total: 5,
  readCount: 2,
  stories: [],
  nextStory,
  hasDeep: false,
  completed: false,
  ...overrides,
});

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
});

const mount = (props) => {
  act(() => {
    tree = TestRenderer.create(<HomeAgendaCard onPress={jest.fn()} {...props} />);
  });
};
const texts = () => tree.root.findAllByType(Text).map((node) => [].concat(node.props.children).join(''));

describe('HomeAgendaCard', () => {
  test('path null: hiçbir şey çizmez', () => {
    mount({ path: null });
    expect(tree.toJSON()).toBeNull();
  });

  test('path tamamlanmış: hiçbir şey çizmez', () => {
    mount({ path: makePath({ completed: true, readCount: 5 }) });
    expect(tree.toJSON()).toBeNull();
  });

  test('nextStory yok (hepsi okunmuş, D eksik): hiçbir şey çizmez', () => {
    mount({ path: makePath({ readCount: 5, nextStory: null, hasDeep: false }) });
    expect(tree.toJSON()).toBeNull();
  });

  test('tema adı ve ilerleme görünür; basınca onPress(nextStory)', () => {
    const onPress = jest.fn();
    const path = makePath();
    mount({ path, onPress });

    const shown = texts();
    expect(shown).toContain(toUpperFor(t('agenda.thisMonth', 'tr'), 'tr'));
    expect(shown).toContain(path.title);
    expect(shown).toContain(t('agenda.progress', 'tr', { read: 2, total: 5 }));
    expect(tree.root.findByType(StoryCover).props.story).toBe(nextStory);

    const button = tree.root.findByType(TouchableOpacity);
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toContain(t('agenda.thisMonth', 'tr'));
    expect(button.props.accessibilityLabel).toContain(path.title);

    act(() => button.props.onPress());
    expect(onPress).toHaveBeenCalledWith(nextStory);
  });

  test('tema adı path.title ile birebir aynı çizilir', () => {
    const title = 'Künstliche Intelligenz und die Zukunft der Arbeit in Europa';
    mount({ path: makePath({ title }) });
    expect(texts()).toContain(title);
  });
});
