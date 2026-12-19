jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false }) }));
jest.mock('../../../utils/categoryImages', () => ({
  getCategoryEmblem: jest.fn(() => ({ source: 17 })),
}));

import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import StoryCover from '../StoryCover';
import { getCategoryEmblem } from '../../../utils/categoryImages';

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  getCategoryEmblem.mockReturnValue({ source: 17 });
});

const mount = (props = {}) => {
  act(() => {
    tree = TestRenderer.create(
      <StoryCover story={{ story_id: '10', parent_cat: 'Growth' }} width={180} height={90} {...props} />
    );
  });
};
const coverStyle = () => StyleSheet.flatten(tree.root.findAllByType(View)[0].props.style);

describe('StoryCover', () => {
  it('keeps the same scene for a story and varies it between stories', () => {
    mount();
    const first = coverStyle().backgroundColor;
    act(() => tree.unmount());
    mount();
    expect(coverStyle().backgroundColor).toBe(first);
    act(() => tree.unmount());
    mount({ story: { story_id: '11', parent_cat: 'Growth' } });
    expect(coverStyle().backgroundColor).not.toBe(first);
  });

  it('renders without artwork when there is no drawing', () => {
    getCategoryEmblem.mockReturnValue({ source: null });
    mount({ story: {} });
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
  });

  it.each([
    [82, 84, '1456-1x1.webp'],
    [62, 46, '1456-4x3.webp'],
    [170, 84, '1456-16x9.webp'],
    [undefined, 150, '1456-16x9.webp'],
  ])('shows the story image cropped for a %s x %s box', (width, height, file) => {
    mount({ story: { story_id: '1456', parent_cat: 'Growth' }, width, height });
    const images = tree.root.findAllByType(Image);
    expect(images).toHaveLength(1);
    expect(images[0].props.source.uri).toContain(file);
  });
});
