jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(() => Promise.resolve(false)), shareAsync: jest.fn() }));
jest.mock('../../hooks/useReducedMotion', () => () => false);
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ colors: { text: '#222', textSecondary: '#777', modalSurface: '#FFF', surfaceContainerHigh: '#EEE', primary: '#134E5E', onPrimary: '#FFF', primaryText: '#134E5E', dawn: '#E8A33C' }, lang: 'tr', isDark: false }) }));

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import BadgeShareSheet from '../BadgeShareSheet';
import { buildAgendaPageShare, buildRankShare } from '../../utils/careerShare';

const heading = (achievement) => {
  let tree;
  act(() => { tree = TestRenderer.create(<BadgeShareSheet visible achievement={achievement} name="Halil" onClose={jest.fn()} />); });
  const header = tree.root.findAll((n) => n.type === 'Text' && n.props.accessibilityRole === 'header')[0];
  const text = [].concat(header.props.children).join('');
  act(() => { tree.unmount(); });
  return text;
};

test('gündem sayfası paylaşımı kendi başlığını kullanır', () => {
  const path = { id: 'p1', title: 'Yapay zekâ ve iş', completedDay: '2026-12-19', inWindow: false };
  expect(heading(buildAgendaPageShare({ path, lang: 'tr' }))).toBe('Sayfayı paylaş');
});

test('unvan paylaşımının başlığı değişmez', () => {
  expect(heading(buildRankShare({ titleKey: 'careerNode.firstLight.title', pathId: 'common', name: 'Halil', lang: 'tr' }))).toBe('Unvanını paylaş');
});
