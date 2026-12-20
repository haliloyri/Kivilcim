import React from 'react';
import { AccessibilityInfo, Image, StyleSheet, Text, TouchableOpacity } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import LaunchScreen, { LAUNCH_THEMES } from '../LaunchScreen';

jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(() => Promise.resolve()) }));

let mockIsDark = false;
jest.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ isDark: mockIsDark, layout: require('../../theme/theme').layout, lang: 'tr' }),
}));

let tree;
let announce;

beforeEach(() => {
  jest.useFakeTimers();
  mockIsDark = false;
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const mount = async (props = {}, { reduceMotion = false } = {}) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduceMotion);
  await act(async () => { tree = TestRenderer.create(<LaunchScreen {...props} />); });
};

const advance = (ms) => act(() => { jest.advanceTimersByTime(ms); });
const dots = () => tree.root.findAll(
  (n) => n.props.importantForAccessibility === 'no-hide-descendants' && typeof n.type !== 'string'
).slice(0, 1);
const flat = (node) => StyleSheet.flatten(node.props.style);

test('light theme draws the light scene and logo on the cream fallback', async () => {
  await mount();
  const [background, logo] = tree.root.findAllByType(Image);
  expect(background.props.source).toBe(LAUNCH_THEMES.light.background);
  expect(logo.props.source).toBe(LAUNCH_THEMES.light.logo);
  expect(flat(tree.toJSON()).backgroundColor).toBe('#FFF9EF');
});

test('dark theme draws the dark scene and logo on the navy fallback', async () => {
  mockIsDark = true;
  await mount();
  const [background, logo] = tree.root.findAllByType(Image);
  expect(background.props.source).toBe(LAUNCH_THEMES.dark.background);
  expect(logo.props.source).toBe(LAUNCH_THEMES.dark.logo);
  expect(flat(tree.toJSON()).backgroundColor).toBe('#101E30');
});

test('background is anchored to the bottom and covers the screen', async () => {
  await mount();
  const style = flat(tree.root.findAllByType(Image)[0]);
  expect(style.bottom).toBe(0);
  expect(style.width / style.height).toBeCloseTo(596 / 1290, 5);
});

test('native splash is hidden once the scene has loaded', async () => {
  const SplashScreen = require('expo-splash-screen');
  await mount();
  act(() => { tree.root.findAllByType(Image)[0].props.onLoadEnd(); });
  expect(SplashScreen.hideAsync).toHaveBeenCalled();
});

test('a fast start shows no dots and announces nothing', async () => {
  await mount();
  advance(449);
  expect(dots()).toHaveLength(0);
  expect(announce).not.toHaveBeenCalled();
});

test('after 450 ms the three dots appear and loading is announced once', async () => {
  await mount();
  advance(450);
  expect(dots()).toHaveLength(1);
  expect(dots()[0].props.children).toHaveLength(3);
  advance(5000);
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenCalledWith('Albor yükleniyor');
});

test('reduced motion keeps the dots static', async () => {
  await mount({}, { reduceMotion: true });
  advance(450);
  const opacities = dots()[0].props.children.map((dot) => dot.props.style.opacity);
  expect(opacities).toEqual([0.7, 0.7, 0.7]);
});

test('an error replaces the dots with a retry button', async () => {
  const onRetry = jest.fn();
  await mount({ errorMessage: 'x', onRetry });
  advance(450);
  expect(dots()).toHaveLength(0);
  const button = tree.root.findByType(TouchableOpacity);
  expect(flat(button).backgroundColor).toBe('#A4431E');
  act(() => { button.props.onPress(); });
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('a load that never finishes ends in the retry state', async () => {
  await mount({ onRetry: jest.fn() });
  advance(12000);
  expect(dots()).toHaveLength(0);
  expect(tree.root.findAllByType(Text).some((n) => n.props.accessibilityLiveRegion === 'polite')).toBe(true);
  expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(1);
});
