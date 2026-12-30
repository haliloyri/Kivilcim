import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { AchievementsProvider, useAchievements } from '../AchievementsContext';

import { ACHIEVEMENTS } from '../catalog';
import { YOLUM_ROUTES } from '../../../constants/yolumRoutes';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockUser = {
  isLoadingUserData: false, history: [], readCountsByStory: {}, variantUsage: [], favorites: [],
  totalReads: 0, streak: 0, longestStreak: 0, categoryStats: {}, shareCount: 0, badgePresentationBlockers: {},
};
const mockStories = { stories: [] };
const mockCareer = { careerEvents: [] };
jest.mock('../../../context/UserDataContext', () => ({ useUserData: () => mockUser }));
jest.mock('../../../context/StoriesContext', () => ({ useStories: () => mockStories }));
jest.mock('../../../context/CareerPathContext', () => ({ useCareerPath: () => mockCareer }));
jest.mock('../../../services/supabase', () => ({
  // Resolves after React has re-rendered, as the real session lookup does.
  getCurrentUser: () => new Promise((resolve) => { setTimeout(() => resolve(null), 20); }),
  getSeenBadgeIdsFromServer: jest.fn(async () => []),
  markBadgesSeenOnServer: jest.fn(async () => {}),
}));

const Probe = () => {
  const { status, stats } = useAchievements();
  return <Text saved={stats.saved}>{status}</Text>;
};

it('becomes ready after the ledger loads', async () => {
  let tree;
  await act(async () => { tree = renderer.create(<AchievementsProvider><Probe /></AchievementsProvider>); });
  await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 100); }); });
  expect(tree.root.findByType(Text).props.children).toBe('ready');
  act(() => tree.unmount());
});

it('counts bookmarks and hearts once each as saved stories', async () => {
  mockUser.favorites = ['1', '2'];
  mockUser.favoriteCollections = { saved_for_later: ['2', '3'] };
  let tree;
  await act(async () => { tree = renderer.create(<AchievementsProvider><Probe /></AchievementsProvider>); });
  await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 100); }); });
  expect(tree.root.findByType(Text).props.saved).toBe(3);
  act(() => tree.unmount());
});

it('asks for no more routes than the app has', () => {
  const targets = ACHIEVEMENTS.filter((def) => def.metric === 'routes').map((def) => def.target);
  expect(Math.max(...targets)).toBeLessThanOrEqual(YOLUM_ROUTES.length);
});
