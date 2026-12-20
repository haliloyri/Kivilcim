import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import StoryCard from '../StoryCard';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../../utils/categoryImages', () => ({
  getCategoryImage: () => ({ source: null }),
  getCategoryTheme: () => ({ borderColor: '#445566', backgroundColor: '#EEEEEE', accent: '#112233', textColor: '#112233' }),
  getCategoryCover: () => null,
}));
jest.mock('../../../context/ThemeContext', () => {
  const theme = require('../../../theme/theme');
  return {
    useTheme: () => ({
      colors: theme.buildPalette('light'),
      typography: theme.typography,
      layout: theme.layout,
      isDark: false,
      lang: 'tr',
    }),
  };
});

const story = { story_id: 7, title: 'Hurdalıktaki parça listesi', parent_cat: 'Büyüme', cat: 'Büyüme', min: 3 };

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
});

const mount = (props = {}) => {
  act(() => {
    tree = TestRenderer.create(
      <StoryCard story={story} type="ready" onPress={jest.fn()} onUseInConversation={jest.fn()} {...props} />,
    );
  });
  const touchables = tree.root.findAllByType(TouchableOpacity);
  const title = tree.root.findAllByType(Text).find((n) => n.props.children === story.title);
  return {
    row: StyleSheet.flatten(touchables[0].props.style),
    chat: StyleSheet.flatten(touchables[touchables.length - 1].props.style),
    title: StyleSheet.flatten(title.props.style),
    thumb: tree.root.findAllByType(View).map((n) => StyleSheet.flatten(n.props.style) || {}).find((s) => s.backgroundColor === '#EEEEEE'),
    chatIcon: tree.root.findAllByType('Ionicons').find((n) => n.props.name === 'chatbubble-ellipses-outline').props.color,
  };
};

test('ready row stays a bordered card by default', () => {
  const { row, chat, title, thumb, chatIcon } = mount();
  expect(thumb.borderRadius).toBe(14);
  expect(chatIcon).toBe('#112233');
  expect(row.borderWidth).toBe(1);
  expect(row.borderRadius).toBe(18);
  expect(title.fontFamily).toBe('PlayfairDisplay_700Bold');
  expect(chat.width).toBe(40);
});

test('flat ready row drops the card box and the tinted chat tile', () => {
  const { row, chat, title, thumb, chatIcon } = mount({ flat: true });
  expect(thumb.borderRadius).toBe(8);
  expect(chatIcon).toBe('#6B625A');
  expect(row.borderWidth).toBe(0);
  expect(row.backgroundColor).toBe('transparent');
  expect(row.paddingHorizontal).toBe(0);
  expect(title.fontFamily).toBe('PlayfairDisplay_600SemiBold');
  expect(chat.backgroundColor).toBe('transparent');
  expect(chat.width).toBe(44);
  expect(chat.height).toBe(44);
});
