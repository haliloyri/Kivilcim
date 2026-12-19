jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-haptics', () => ({ notificationAsync: jest.fn(() => Promise.resolve()), NotificationFeedbackType: { Success: 'success' } }));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Circle: 'Circle', Line: 'Line' }));
jest.mock('../../BadgeShareSheet', () => 'BadgeShareSheet');
jest.mock('../../../hooks/useReducedMotion', () => () => false);
jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ colors: { primary: '#134E5E', text: '#222', textSecondary: '#777', border: '#E4DBCB', modalSurface: '#FFF', dawn: '#E8A33C', dawnText: '#8A5A0B', primaryContainer: '#E6EFF1', success: '#2E7D32', surfaceContainerHigh: '#EEE' }, isDark: false, lang: 'tr' }) }));
jest.mock('../../../context/UserDataContext', () => ({ useUserData: () => mockUserData }));
jest.mock('../../../context/CareerPathContext', () => ({ useCareerPath: () => mockCareer }));
jest.mock('../../../context/StoriesContext', () => ({ useStories: () => ({ storiesLoading: false }) }));
jest.mock('../../../hooks/useAgendaPaths', () => ({ __esModule: true, default: () => mockAgenda, useAgendaPaths: () => mockAgenda }));

let mockUserData;
let mockCareer;
let mockAgenda;

import React from 'react';
import { Modal } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AgendaPageModal from '../AgendaPageModal';
import { toLocalDay } from '../../../utils/localDate';

const today = toLocalDay(new Date());
const story = (id) => ({ story_id: id, title: `Hikaye ${id}`, lesson: `Ders ${id}` });
const page = (id, overrides = {}) => ({
  id,
  title: `Yol ${id}`,
  idea: `Fikir ${id}`,
  publishMonth: '2026-12',
  total: 2,
  readCount: 2,
  stories: [{ story: story(`${id}-a`), read: true }, { story: story(`${id}-b`), read: true }],
  nextStory: null,
  hasDeep: true,
  completed: true,
  completedDay: today,
  inWindow: false,
  ...overrides,
});

const texts = (tree) => tree.root.findAll((n) => n.type === 'Text').map((n) => [].concat(n.props.children).join(''));
const shownModal = (tree) => tree.root.findAllByType(Modal).filter((n) => n.props.visible === true);
const button = (tree, label) => tree.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];

const render = () => {
  let tree;
  act(() => { tree = TestRenderer.create(<AgendaPageModal />); });
  return tree;
};
const rerender = (tree) => act(() => { tree.update(<AgendaPageModal />); });

beforeEach(() => {
  mockUserData = { isLoadingUserData: false, activeBadgeModal: null, setBadgePresentationBlocked: jest.fn(), badgePresentationBlockers: {}, userProfile: { displayName: 'Halil' }, careerTakeaways: {} };
  mockCareer = { loading: false, refreshing: false, unseenPromotions: [], milestoneVisible: false };
  mockAgenda = { current: null, archive: [], pages: [] };
});

test('ilk yüklemede tamamlanmış yol varsa ekran açılmaz', () => {
  mockAgenda = { ...mockAgenda, pages: [page('p1')] };
  const tree = render();
  expect(shownModal(tree)).toHaveLength(0);
  expect(texts(tree)).not.toContain('Deftere yeni bir sayfa');
  // A later render with the same pages still opens nothing.
  mockAgenda = { ...mockAgenda, pages: [page('p1')] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(0);
});

test('kariyer verisi yüklenirken beliren yol başlangıç kümesine girer', () => {
  mockCareer = { ...mockCareer, loading: true };
  const tree = render();
  mockAgenda = { ...mockAgenda, pages: [page('p1')] };
  mockCareer = { ...mockCareer, loading: false };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(0);
});

test('pages bugün tamamlanan yeni bir yol kazanınca ekran açılır', () => {
  const tree = render();
  mockUserData = { ...mockUserData, careerTakeaways: { 'p2-a': { reference: 'takeaway', savedAt: '2026-12-10T08:00:00Z' }, 'p2-b': { reference: 'takeaway', savedAt: '2026-12-18T08:00:00Z' }, other: { savedAt: '2026-12-19T08:00:00Z' } } };
  mockAgenda = { ...mockAgenda, pages: [page('p2', { inWindow: true })] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(1);
  const shown = texts(tree);
  expect(shown).toContain('Deftere yeni bir sayfa');
  expect(shown).toContain('Yol p2');
  expect(shown).toContain('Fikir p2');
  expect(shown).toContain('“Ders p2-b”');
  expect(shown).not.toContain('“Ders p2-a”');
  expect(shown).toContain('Gündemdeyken tamamlandı');
  expect(mockUserData.setBadgePresentationBlocked).toHaveBeenLastCalledWith('agenda_page', true);

  act(() => { button(tree, 'Kapat').props.onPress(); });
  expect(shownModal(tree)).toHaveLength(0);
});

test('takeaway yoksa içgörü bloğu ve pencere dışı işaret çizilmez', () => {
  const tree = render();
  mockAgenda = { ...mockAgenda, pages: [page('p2')] };
  rerender(tree);
  const shown = texts(tree);
  expect(shown).toContain('Yol p2');
  expect(shown.some((text) => text.startsWith('“'))).toBe(false);
  expect(shown).not.toContain('Gündemdeyken tamamlandı');
});

test('sonradan beliren eski tamamlanma için ekran açılmaz', () => {
  const tree = render();
  mockAgenda = { ...mockAgenda, pages: [page('old', { completedDay: '2026-11-02' })] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(0);
});

test('başlangıçtaki yol bir an düşüp bugün tarihiyle geri gelirse ekran açılmaz', () => {
  mockAgenda = { ...mockAgenda, pages: [page('p1')] };
  const tree = render();
  mockAgenda = { ...mockAgenda, pages: [] };
  rerender(tree);
  mockAgenda = { ...mockAgenda, pages: [page('p1', { completedDay: today })] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(0);
  expect(texts(tree)).not.toContain('Yol p1');
});

test('unvan ekranı bekliyorsa sayfa tutulur, liste boşalınca gösterilir', () => {
  const tree = render();
  mockCareer = { ...mockCareer, unseenPromotions: [{ nodeId: 'curious' }] };
  mockAgenda = { ...mockAgenda, pages: [page('p3')] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(0);
  expect(texts(tree)).not.toContain('Yol p3');
  mockCareer = { ...mockCareer, unseenPromotions: [] };
  rerender(tree);
  expect(shownModal(tree)).toHaveLength(1);
  expect(texts(tree)).toContain('Yol p3');
});

test('paylaş düğmesi paylaşım yüzeyini açar', () => {
  const tree = render();
  mockAgenda = { ...mockAgenda, pages: [page('p4', { inWindow: true })] };
  rerender(tree);
  const sheet = () => tree.root.findByType('BadgeShareSheet');
  expect(sheet().props.visible).toBe(false);
  act(() => { button(tree, 'Sayfayı paylaş').props.onPress(); });
  expect(shownModal(tree)).toHaveLength(0);
  expect(sheet().props.visible).toBe(true);
  expect(sheet().props.achievement).toEqual(expect.objectContaining({ rankTitle: 'Yol p4', line: '"Yol p4" yolunu tamamladım.', pathLabel: 'Gündemdeyken tamamlandı' }));
  expect(sheet().props.name).toBe('Halil');
  act(() => { sheet().props.onClose(); });
  expect(tree.root.findAllByType('BadgeShareSheet')).toHaveLength(0);
});
