import React from 'react';
import { Alert, Share, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { t } from '../../locales/i18n';
import UseInConversationScreen from '../UseInConversationScreen';

const mockAudio = { granted: true };
jest.mock('expo-audio', () => ({
  useAudioRecorder: () => ({ prepareToRecordAsync: jest.fn(), record: jest.fn(), stop: jest.fn(() => Promise.resolve()), uri: 'file:///tmp/p.m4a' }),
  useAudioRecorderState: () => ({ durationMillis: 0, isRecording: false }),
  RecordingPresets: { HIGH_QUALITY: {} },
  AudioModule: { requestRecordingPermissionsAsync: jest.fn(() => Promise.resolve({ granted: mockAudio.granted })) },
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(),
}));
jest.mock('expo-file-system', () => ({ File: jest.fn(() => ({ exists: false, delete: jest.fn() })) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('../../components/Albi', () => () => null);
jest.mock('../../components/story/VoiceRecorderSheet', () => ({
  __esModule: true,
  default: () => null,
  useStoryVoiceRecorder: () => ({}),
  MAX_DURATION_MS: 90000,
}));
jest.mock('../../components/home/HomeDaily', () => ({ getDailyArt: () => null }));
jest.mock('../../components/AdOrPremiumSheet', () => (props) => {
  const { Text } = require('react-native');
  return props.visible ? <Text accessibilityLabel={props.title} onPress={props.onGoPremium}>{props.title}</Text> : null;
});
jest.mock('../../utils/analytics', () => ({ ANALYTICS_EVENTS: {}, trackEvent: jest.fn() }));
jest.mock('../../utils/categoryImages', () => ({ getCategoryTheme: () => ({ accent: '#000' }), getCategoryCover: () => null, getCategoryCoverId: () => 'general', getCategoryCoverColor: () => '#A4431E' }));
const mockFullStory = { story_id: 7, body: '[[lessons]]\n\n$$**Metinle gelen ders.** Açıklama.$$', body_pending: false };
jest.mock('../../services/remoteStories', () => ({ loadStory: jest.fn(async () => mockFullStory) }));
jest.mock('../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false, lang: 'tr' }) }));

let mockUser;
jest.mock('../../context/UserDataContext', () => ({ useUserData: () => mockUser }));

const LANG = 'tr';
const story = {
  story_id: 7,
  title: 'Metrodaki kemancı',
  parent_cat: 'Psikoloji',
  min: 4,
  conversation_thirty_sec: 'Bir sabah Washington metrosunda bir adam keman çalıyor.',
  body: [
    '[[story]]',
    'Hikâye metni.',
    '[[use]]',
    '%%context:meeting | Ekibe yeni katılan biri bir fikir sunuyor. :: "Slaytları bir kenara bırakalım. Bu fikri nasıl test edebiliriz?"%%',
    '%%context:oneonone | Bir arkadaşın fikrini anlatamıyor. :: "Sunuma sonra bakarız. Bu fikrin seni en çok heyecanlandıran yanı ne?"%%',
  ].join('\n\n'),
};

let tree;
let navigation;
const texts = () => tree.root.findAllByType(Text).map(n => [].concat(n.props.children).join(''));
const hasText = (s) => texts().some(x => x.includes(s));
const press = async (label) => {
  const node = tree.root.find(n => n.props.accessibilityLabel === label && n.props.onPress);
  await act(async () => { await node.props.onPress(); });
};

const mount = async (user = {}) => {
  mockUser = {
    isPremium: true,
    variantUsage: [],
    recordVariantUsage: jest.fn(() => Promise.resolve({ saved: true })),
    removeVariantUsage: jest.fn(() => Promise.resolve()),
    incrementShareCount: jest.fn(),
    isStoryCompleted: () => true,
    setBadgePresentationBlocked: jest.fn(),
    ...user,
  };
  navigation = { goBack: jest.fn(), navigate: jest.fn(), addListener: jest.fn(() => () => {}) };
  await act(async () => {
    tree = TestRenderer.create(<UseInConversationScreen route={{ params: { story } }} navigation={navigation} />);
  });
};

afterEach(() => { if (tree) act(() => tree.unmount()); tree = null; mockAudio.granted = true; });

test('switching context changes situation and line together', async () => {
  await mount();
  expect(hasText('Bu fikri nasıl test edebiliriz?')).toBe(true);
  await press(t('mv_storyteller_context_oneonone', LANG));
  expect(hasText('heyecanlandıran yanı ne?')).toBe(true);
  expect(hasText('Bu fikri nasıl test edebiliriz?')).toBe(false);
  const tab = tree.root.find(n => n.props.accessibilityRole === 'tab' && n.props.accessibilityState?.selected);
  expect(tab.props.accessibilityLabel).toBe(t('mv_storyteller_context_oneonone', LANG));
});

test('copy and share use only the active text', async () => {
  await mount();
  const Clipboard = require('expo-clipboard');
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  await press(t('convo_short_title', LANG));
  await press(t('mv_copy', LANG));
  expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith(story.conversation_thirty_sec);
  await press(t('mv_share_sheet_title', LANG));
  expect(share.mock.calls[0][0].message).toBe(story.conversation_thirty_sec);
});

test('"I used it" records once and undo removes it', async () => {
  await mount();
  await press(t('mv_used_cta', LANG));
  expect(mockUser.recordVariantUsage).toHaveBeenCalledTimes(1);
  expect(mockUser.recordVariantUsage.mock.calls[0][0]).toMatchObject({ action: 'mark_used', variantKey: '7:used' });
  expect(hasText(t('convo_used_title', LANG))).toBe(true);
  // An accessible parent would hide the sheet's title and buttons from VoiceOver.
  let parent = tree.root.findAllByType(Text).find((node) => node.props.children === t('convo_used_title', LANG)).parent;
  while (parent) { expect(parent.props.accessibilityLabel).not.toBe(t('career.close', LANG)); parent = parent.parent; }
  act(() => tree.unmount());

  await mount({ variantUsage: [{ storyId: '7', action: 'mark_used', variantId: 'use_meeting', variantKey: '7:used' }] });
  await press(t('mv_used_cta', LANG));
  expect(mockUser.recordVariantUsage).not.toHaveBeenCalled();
  await press(t('convo_used_undo', LANG));
  expect(mockUser.removeVariantUsage).toHaveBeenCalledWith({ storyId: 7, variantId: 'use_meeting', variantKey: '7:used' });
});

test('practice shows the premium gate for free users', async () => {
  await mount({ isPremium: false });
  await press(t('mv_practice_cta', LANG));
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(hasText(t('practiceGateTitle', LANG))).toBe(true);
  await press(t('practiceGateTitle', LANG));
  expect(navigation.navigate).toHaveBeenCalledWith('Paywall', { source: 'use_in_conversation', reason: 'storyteller_mode' });
});

test('denied microphone keeps text practice available', async () => {
  mockAudio.granted = false;
  await mount();
  await press(t('mv_practice_cta', LANG));
  expect(hasText(t('convo_rehearse_note', LANG))).toBe(true);
  await press(t('convo_record_start', LANG));
  expect(hasText(t('convo_mic_denied', LANG))).toBe(true);
});

test('deleting a practice recording asks first', async () => {
  const audio = require('expo-audio');
  audio.AudioModule.requestRecordingPermissionsAsync.mockResolvedValueOnce({ granted: true });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await mount();
  await press(t('mv_practice_cta', LANG));
  await press(t('convo_record_start', LANG));
  await press(t('convo_record_delete', LANG));
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][0]).toBe(t('convo_delete_title', LANG));
  expect(hasText(t('convo_recording', LANG))).toBe(true);
  await act(async () => { await alert.mock.calls[0][2][1].onPress(); });
  expect(hasText(t('convo_rehearse_note', LANG))).toBe(true);
  alert.mockRestore();
});

test('fetches the text of a story that is not on the phone yet', async () => {
  const { loadStory } = require('../../services/remoteStories');
  mockUser = { isPremium: true, variantUsage: [], isStoryCompleted: () => true, setBadgePresentationBlocked: jest.fn() };
  const pending = { story_id: 7, title: 'Yeni', body: '', body_pending: true };
  await act(async () => {
    tree = TestRenderer.create(
      <UseInConversationScreen route={{ params: { story: pending } }} navigation={{ addListener: () => () => {} }} />
    );
  });
  expect(loadStory).toHaveBeenCalledTimes(1);
  expect(loadStory).toHaveBeenCalledWith(7, LANG);
  expect(hasText('Metinle gelen ders.')).toBe(true);
});

describe('pocket line', () => {
  const POCKET = 'Fikri sunumdan önce dinleyin.';
  const withPocket = { ...story, body: `${story.body}\n\n[[pocket]]\n\n@@${POCKET}@@` };
  const mountPocket = async (belowStory) => {
    await mount();
    act(() => tree.unmount());
    navigation.getState = () => ({ routes: [
      belowStory ? { name: 'StoryDetail', params: { story: belowStory } } : { name: 'Tabs' },
      { name: 'UseInConversation' },
    ] });
    await act(async () => {
      tree = TestRenderer.create(<UseInConversationScreen route={{ params: { story: withPocket } }} navigation={navigation} />);
    });
  };

  test('is copied on its own', async () => {
    await mountPocket(withPocket);
    expect(hasText(POCKET)).toBe(true);
    await press(`${t('mv_copy', LANG)}: ${t('storySectionPocket', LANG)}`);
    expect(require('expo-clipboard').setStringAsync).toHaveBeenLastCalledWith(POCKET);
    expect(mockUser.recordVariantUsage.mock.calls[0][0]).toMatchObject({ action: 'copy', variantId: 'pocket', variantType: 'POCKET' });
  });

  test.each([
    ['returns to the story below', withPocket, true],
    ['opens the story from Home', null, false],
    ['does not reuse another story', { story_id: 8 }, false],
  ])('card editor %s', async (_, below, pop) => {
    await mountPocket(below);
    await press(t('createCard', LANG));
    expect(navigation.navigate).toHaveBeenCalledWith(
      'StoryDetail', { story: withPocket, openShareModal: true, sharePreset: 'quote' }, { pop },
    );
  });

  test('is absent when the story has none', async () => {
    await mount();
    expect(hasText(t('storySectionPocket', LANG))).toBe(false);
  });
});
