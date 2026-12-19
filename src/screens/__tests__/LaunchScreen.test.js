import React from 'react';
import { AccessibilityInfo, ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { LinearGradient } from 'expo-linear-gradient';
import { buildPalette, layout } from '../../theme/theme';
import LaunchScreen from '../LaunchScreen';

jest.mock('../../components/AnimatedLogo', () => ({
  __esModule: true,
  default: 'AnimatedLogo',
  LOGO_BACKGROUND: '#1D4A47',
}));

const mockColors = buildPalette('light');
jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ colors: mockColors, layout: require('../../theme/theme').layout, lang: 'tr' }),
}));

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  jest.restoreAllMocks();
});

const mount = async (props = {}) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await act(async () => { tree = TestRenderer.create(<LaunchScreen {...props} />); });
};

const textOf = (node) => [].concat(node.props.children).filter((c) => typeof c === 'string').join('');

test('brand block shows the wordmark only, no tagline', async () => {
  await mount();
  const texts = tree.root.findAllByType(Text).map(textOf);
  expect(texts).toContain('Albor');
  expect(texts).not.toContain('Her gün yeni bir ışık.');
  expect(texts).not.toContain('launch_tagline');
});

test('draws no gradient over the flat background', async () => {
  await mount();
  expect(tree.root.findAllByType(LinearGradient)).toHaveLength(0);
});

test('loading spinner and status text are visible on petrol', async () => {
  await mount({ errorMessage: 'x' });
  expect(tree.root.findByType(ActivityIndicator).props.color).toBe(mockColors.dawn);
  const status = tree.root.findAllByType(Text).find((n) => n.props.accessibilityLiveRegion === 'polite');
  expect(StyleSheet.flatten(status.props.style).color).toBe(mockColors.onHeroSoft);
});

test('retry button is a dawn-filled button with dark text', async () => {
  await mount({ errorMessage: 'x', onRetry: jest.fn() });
  const button = tree.root.findByType(TouchableOpacity);
  const buttonStyle = StyleSheet.flatten(button.props.style);
  expect(buttonStyle.backgroundColor).toBe(mockColors.dawn);
  expect(buttonStyle.borderRadius).toBe(layout.radius.button);
  expect(StyleSheet.flatten(button.findByType(Text).props.style).color).toBe(mockColors.onDawn);
});
