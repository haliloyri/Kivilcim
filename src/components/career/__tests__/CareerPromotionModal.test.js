jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-haptics', () => ({ notificationAsync: jest.fn(() => Promise.resolve()), NotificationFeedbackType: { Success: 'success' } }));
jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ colors: { mutedText: '#777', textSecondary: '#777' }, isDark: false, lang: 'tr' }) }));
jest.mock('../../../context/UserDataContext', () => ({ useUserData: () => mockUserData }));
jest.mock('../../../context/CareerPathContext', () => ({ useCareerPath: () => ({ career: {}, careerEvents: [], unseenPromotions: [{ nodeId: 'common_first_light' }], markPromotionsSeen: mockMarkSeen, requestPathSwitch: jest.fn(), milestoneVisible: false }) }));
jest.mock('../../../context/StoriesContext', () => ({ useStories: () => ({ stories: [] }) }));
jest.mock('../../../navigation/AppNavigator', () => ({ appNavigationRef: { current: { getCurrentRoute: () => ({ name: mockRoute }) } } }));
jest.mock('../../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('../../BadgeShareSheet', () => 'BadgeShareSheet');
jest.mock('../../../hooks/useReducedMotion', () => () => true);
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));

const mockMarkSeen = jest.fn(() => Promise.resolve());
let mockRoute = 'StoryDetail';
let mockUserData;

import React from 'react';
import { Modal } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import CareerPromotionModal from '../CareerPromotionModal';

const texts = (tree) => tree.root.findAll((n) => n.type === 'Text' && typeof n.props.children === 'string').map((n) => n.props.children);
const press = (tree, label) => act(async () => {
  tree.root.findAll((n) => typeof n.props.onPress === 'function' && texts({ root: n }).includes(label))[0].props.onPress();
});
const render = async () => { let tree; await act(async () => { tree = TestRenderer.create(<CareerPromotionModal />); }); return tree; };

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute = 'StoryDetail';
  mockUserData = { isLoadingUserData: false, activeBadgeModal: null, setBadgePresentationBlocked: jest.fn(), badgePresentationBlockers: {}, userProfile: {} };
});

it('names the title, gives its reason in one sentence and returns to the story', async () => {
  const tree = await render();
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
  expect(texts(tree)).toEqual(expect.arrayContaining(['YENİ UNVAN', 'İlk Işık', 'İlk hikâyeni tamamladın.\nUnvanını Yolum’da görebilirsin.', 'Hikâyeye dön', 'Unvanını paylaş']));
  await press(tree, 'Hikâyeye dön');
  expect(mockMarkSeen).toHaveBeenCalledWith(['common_first_light']);
});

it('waits while the reader is still on its closing card', async () => {
  mockUserData.badgePresentationBlockers = { story_ending: true };
  const tree = await render();
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
});

it('says Continue away from the reader and keeps the title unseen while sharing', async () => {
  mockRoute = 'MainTabs';
  const tree = await render();
  expect(texts(tree)).toContain('Devam et');
  await press(tree, 'Unvanını paylaş');
  expect(mockMarkSeen).not.toHaveBeenCalled();
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  await act(async () => tree.root.findByType('BadgeShareSheet').props.onClose());
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
});
