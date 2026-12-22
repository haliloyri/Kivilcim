jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false }) }));
let mockUsed = 3;
jest.mock('../../context/UserDataContext', () => ({ useUserData: () => ({ freeQuotaUsed: mockUsed }) }));
jest.mock('../../hooks/useReducedMotion', () => () => false);
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));

import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AdOrPremiumSheet from '../AdOrPremiumSheet';

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  mockUsed = 3;
  jest.clearAllMocks();
});

const handlers = () => ({ onClose: jest.fn(), onGoPremium: jest.fn() });
const mount = (props = {}) => {
  act(() => {
    tree = TestRenderer.create(<AdOrPremiumSheet visible lang="tr" {...handlers()} {...props} />);
  });
  return tree;
};
// The outermost node with the testID carries the props the component passed.
const byId = (id) => tree.root.findAll((node) => node.props.testID === id)[0];
const texts = () => tree.root.findAllByType(Text).map((node) => [].concat(node.props.children).join(''));

describe('AdOrPremiumSheet', () => {
  it('shows the daily limit with the real counter and only a Premium offer', () => {
    mockUsed = 2;
    mount();
    expect(texts()).toEqual(expect.arrayContaining([
      'Bugünlük hakların doldu',
      'Ücretsiz hikâyeler',
      '2 / 3',
      'Yarın 3 yeni okuma hakkın olacak.',
      'ALBOR PREMIUM',
      'Sınırsız, reklamsız oku',
      'Tüm hikâyelere dilediğin zaman eriş.',
      'Premium planlarını gör',
      'Şimdi değil',
    ]));
    expect(byId('limit-quota').props.accessibilityLabel)
      .toBe('Bugün 3 ücretsiz hikâyenin 2 tanesini okudun. Yarın 3 yeni okuma hakkın olacak.');
    expect(byId('limit-watch-ad')).toBeUndefined();
  });

  it('sends Premium, Close and Not now to their handlers', () => {
    const props = handlers();
    mount(props);
    act(() => byId('limit-premium').props.onPress());
    act(() => byId('limit-close').props.onPress());
    act(() => byId('limit-later').props.onPress());
    expect(props.onGoPremium).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });

  it('drops the counter for another gate', () => {
    mount({ title: 'Paylaşılabilir kart oluştur', subtitle: 'Alt satır' });
    expect(tree.root.findAll((node) => node.props.testID === 'limit-quota')).toHaveLength(0);
    expect(texts()).toEqual(expect.arrayContaining(['Paylaşılabilir kart oluştur', 'Alt satır']));
  });
});
