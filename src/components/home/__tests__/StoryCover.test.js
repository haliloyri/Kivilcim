jest.mock('../../../context/ThemeContext', () => ({
  useTheme: () => ({ colors: require('../../../theme/theme').colors.light, isDark: false }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../../../utils/categoryImages', () => ({
  getCategoryImage: jest.fn(() => ({ source: 17 })),
  getCategoryTheme: jest.fn(() => ({ strongBackgroundColor: '#334455', textColor: '#F5F1E8' })),
}));

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import StoryCover from '../StoryCover';
import { getCategoryImage } from '../../../utils/categoryImages';

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  getCategoryImage.mockReturnValue({ source: 17 });
});

const mount = (props = {}) => {
  act(() => {
    tree = TestRenderer.create(
      <StoryCover story={{ title: 'A useful idea', parent_cat: 'Growth' }} width={180} height={220} {...props} />
    );
  });
};

const texts = () => tree.root.findAllByType(Text).map((node) => node.props.children);

describe('StoryCover', () => {
  it('renders the title and lock marker without fading the cover', () => {
    mount({ locked: true, categoryLabel: 'Growth' });

    expect(texts()).toContain('A useful idea');
    expect(tree.root.findByType('Ionicons').props.name).toBe('lock-closed');
    expect(StyleSheet.flatten(tree.root.findByType(View).props.style).opacity).toBeUndefined();
  });

  it('does not render a lock marker when unlocked', () => {
    mount();

    expect(tree.root.findAllByType('Ionicons')).toHaveLength(0);
  });

  it('renders the category background without artwork when the category has no drawing', () => {
    getCategoryImage.mockReturnValue({ source: null });
    mount({ story: { title: 'Unknown', parent_cat: 'unknown' } });

    expect(StyleSheet.flatten(tree.root.findByType(View).props.style).backgroundColor).toBe('#334455');
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
  });

  it('hides the title when showTitle is false', () => {
    mount({ showTitle: false });

    expect(texts()).not.toContain('A useful idea');
  });
});
