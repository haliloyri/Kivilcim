jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false }) }));
let mockUsed = 3;
jest.mock('../../context/UserDataContext', () => ({ useUserData: () => ({ freeQuotaUsed: mockUsed }) }));
jest.mock('../../utils/ads', () => ({ preloadRewarded: jest.fn() }));
jest.mock('../../hooks/useReducedMotion', () => () => false);
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));

import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AdOrPremiumSheet from '../AdOrPremiumSheet';
import { preloadRewarded } from '../../utils/ads';

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
  mockUsed = 3;
  jest.clearAllMocks();
});

const handlers = () => ({ onClose: jest.fn(), onWatchAd: jest.fn(), onGoPremium: jest.fn() });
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
  it('shows the daily limit with the real counter and starts loading an ad', () => {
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
      'veya',
      'Reklam izle ve devam et',
      'Reklamı tamamladığında bu hikâyeyi bir kez açabilirsin.',
      'Şimdi değil',
    ]));
    expect(byId('limit-quota').props.accessibilityLabel)
      .toBe('Bugün 3 ücretsiz hikâyenin 2 tanesini okudun. Yarın 3 yeni okuma hakkın olacak.');
    expect(preloadRewarded).toHaveBeenCalled();
  });

  it('sends Premium, ad, Close and Not now to their handlers', () => {
    const props = handlers();
    mount(props);
    act(() => byId('limit-premium').props.onPress());
    act(() => byId('limit-watch-ad').props.onPress());
    act(() => byId('limit-close').props.onPress());
    act(() => byId('limit-later').props.onPress());
    expect(props.onGoPremium).toHaveBeenCalledTimes(1);
    expect(props.onWatchAd).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });

  it('marks the buttons busy while the ad is loading', () => {
    mount({ isAdLoading: true });
    expect(texts()).toContain('Reklam hazırlanıyor…');
    expect(byId('limit-watch-ad').props.disabled).toBe(true);
    expect(byId('limit-premium').props.disabled).toBe(true);
  });

  it('offers a retry after a failed ad load', () => {
    mount({ adUnavailable: true });
    expect(texts()).toEqual(expect.arrayContaining(['Tekrar dene', 'Reklam şu an yüklenemedi.']));
    expect(byId('limit-watch-ad').props.disabled).toBe(false);
  });

  it('drops the counter for another gate and says what the ad unlocks', () => {
    mount({ title: 'Paylaşılabilir kart oluştur', subtitle: 'Alt satır', adHint: 'Kartı bir kez oluşturabilirsin.' });
    expect(tree.root.findAll((node) => node.props.testID === 'limit-quota')).toHaveLength(0);
    expect(texts()).toEqual(expect.arrayContaining(['Paylaşılabilir kart oluştur', 'Alt satır', 'Kartı bir kez oluşturabilirsin.']));
  });
});
