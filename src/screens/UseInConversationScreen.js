/**
 * UseInConversationScreen  (v4 — Albor "Sohbette kullan" design kit)
 *
 * One stack screen with three views (design: codex/Sohbet, light + dark):
 *   home      – story hero, "Where will you use it?" segmented tabs built from
 *               the story's [[use]] cards, the situation, the line to say with
 *               its estimated speaking time and Copy, a link to the 30-second
 *               retelling, the pocket line with Copy and Create card, and a
 *               dock: Practice (premium) + I used it.
 *   short     – the 30-second retelling with Copy and a practice button.
 *   rehearse  – voice practice: ready → recording → review (listen / retry).
 *               The recording is temporary: it stays on the device, is deleted
 *               on retry and when the view closes, and is never uploaded.
 *
 * "I used it" stores one flag per user and story; tapping again does not add
 * another record, and Undo in the confirmation sheet removes it.
 *
 * Receives: route.params.story (same shape as StoryDetailScreen),
 *           route.params.initialContext, route.params.entrySource
 */
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
  Share,
  Animated,
  Modal,
  Image,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
  createAudioPlayer,
} from 'expo-audio';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { holdAchievements, reportConfirmedShare } from '../features/achievements/events';
import { DAILY_PALETTE, SCRIM, SHEET_RADIUS } from '../theme/theme';
import { loadStory } from '../services/remoteStories';
import { t } from '../locales/i18n';
import { toUpperFor } from '../utils/locale';
import Albi from '../components/Albi';
import AdOrPremiumSheet from '../components/AdOrPremiumSheet';
import VoiceRecorderSheet, { useStoryVoiceRecorder, MAX_DURATION_MS } from '../components/story/VoiceRecorderSheet';
import { getDailyArt } from '../components/home/HomeDaily';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import { getCategoryTheme } from '../utils/categoryImages';
import { extractShareParts, getNarrativeText, parseStoryMarkup } from '../utils/storyMarkup';

// ─── content helpers ────────────────────────────────────────────────────────

const HERO_RATIO = 390 / 139;
const LONG_TITLE = 26;

/** Average conversational pace ≈ 140 words/min → ~2.3 words/sec. */
const estimateSpeakSeconds = (text = '') => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 2.3));
};

const CONTEXT_ICONS = { meeting: 'people-outline', oneonone: 'person-outline', family: 'home-outline', social: 'cafe-outline' };

/**
 * The story's [[use]] cards, one per context. 'self' cards are personal
 * commitments, not things to tell someone, so they stay on the reading page.
 * Stories without cards get a single context-free line.
 */
const buildLines = (story) => {
  const seen = new Set();
  const cards = [];
  parseStoryMarkup(story?.body || '').segments.forEach((seg) => {
    if (seg.type !== 'usecase' || !seg.line || !seg.context || seg.context === 'self') return;
    if (seen.has(seg.context)) return;
    seen.add(seg.context);
    cards.push({ id: `use_${seg.context}`, type: 'PUNCHLINE', context: seg.context, situation: seg.label || '', body: seg.line });
  });
  if (cards.length) return cards;
  const parts = extractShareParts(story?.body || '');
  const body = parts.lesson || parts.quote;
  return body ? [{ id: 'punchline', type: 'PUNCHLINE', context: null, situation: '', body }] : [];
};

const buildShortText = (story) => {
  const own = (story?.conversation_thirty_sec || story?.thirty_sec || '').trim();
  if (own) return own;
  const clean = getNarrativeText(story?.body || '');
  return clean.length > 320 ? `${clean.substring(0, 320).trimEnd()}…` : clean;
};

const contextLabel = (context, lang) => t(`mv_storyteller_context_${context}`, lang);

const formatClock = (ms) => {
  const total = Math.floor((ms || 0) / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

const WAVE = Array.from({ length: 42 }, (_, i) => 4 + Math.abs(Math.cos(i * 0.64) * Math.sin(i * 0.37)) * 48);

// ─── temporary practice recording ───────────────────────────────────────────

const deleteFile = (uri) => {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn('Practice recording cleanup failed', e);
  }
};

/** phase: ready | denied | record | review. One recording at a time, never persisted. */
const usePracticeRecorder = ({ onRecorded }) => {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState('ready');
  const [uri, setUri] = useState(null);
  const [durationMs, setDurationMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const phaseRef = useRef('ready');
  const uriRef = useRef(null);
  const durationRef = useRef(0);
  const sawRecordingRef = useRef(false);
  const playerRef = useRef(null);

  const setPhaseBoth = (next) => { phaseRef.current = next; setPhase(next); };

  const stopPlayer = useCallback(() => {
    if (playerRef.current) {
      try { playerRef.current.remove(); } catch (e) { /* already released */ }
      playerRef.current = null;
    }
    setPlaying(false);
  }, []);

  const stop = useCallback(async () => {
    if (phaseRef.current !== 'record') return;
    setPhaseBoth('review');
    sawRecordingRef.current = false;
    try {
      await recorder.stop();
    } catch (e) {
      console.warn('Practice recording stop failed', e);
    }
    uriRef.current = recorder.uri || null;
    setUri(uriRef.current);
    setDurationMs(durationRef.current);
    onRecorded?.(durationRef.current);
  }, [recorder, onRecorded]);

  const start = useCallback(async () => {
    stopPlayer();
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setPhaseBoth('denied');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      durationRef.current = 0;
      setDurationMs(0);
      setPhaseBoth('record');
    } catch (e) {
      console.warn('Practice recording start failed', e);
      setPhaseBoth('ready');
    }
  }, [recorder, stopPlayer]);

  const discard = useCallback(async () => {
    stopPlayer();
    if (phaseRef.current === 'record') {
      try { await recorder.stop(); } catch (e) { /* not recording */ }
      deleteFile(recorder.uri);
    }
    deleteFile(uriRef.current);
    uriRef.current = null;
    sawRecordingRef.current = false;
    durationRef.current = 0;
    setUri(null);
    setDurationMs(0);
    setPhaseBoth('ready');
  }, [recorder, stopPlayer]);

  const togglePlay = useCallback(async () => {
    if (playing) {
      stopPlayer();
      return;
    }
    if (!uriRef.current) return;
    try {
      // allowsRecording:false routes playback to the loud speaker on iOS.
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const player = createAudioPlayer({ uri: uriRef.current });
      playerRef.current = player;
      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) stopPlayer();
      });
      player.play();
      setPlaying(true);
    } catch (e) {
      console.warn('Practice playback failed', e);
      stopPlayer();
    }
  }, [playing, stopPlayer]);

  // Mirror the live duration, stop at the length limit, and keep what was
  // captured when the system interrupts the recording (a call, another app).
  useEffect(() => {
    if (phaseRef.current !== 'record') return;
    durationRef.current = recorderState.durationMillis || durationRef.current;
    if (recorderState.isRecording) sawRecordingRef.current = true;
    if (durationRef.current >= MAX_DURATION_MS) stop();
    else if (sawRecordingRef.current && !recorderState.isRecording) stop();
  }, [recorderState.durationMillis, recorderState.isRecording, stop]);

  // The file never outlives the screen.
  const discardRef = useRef(discard);
  discardRef.current = discard;
  useEffect(() => () => { discardRef.current(); }, []);

  return { phase, uri, durationMs, liveMs: recorderState.durationMillis || 0, playing, start, stop, discard, togglePlay };
};

// Defined outside the screen so they keep their identity across renders: the
// screen re-renders every 250 ms while recording, and an inner component would
// remount and drop the tap.
const ConvoButton = ({ ui, icon, label, onPress, kind = 'primary', style, selected, a11yLabel, badge }) => {
  const { styles, P, largeText } = ui;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel || label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        kind === 'primary' ? styles.btnPrimary : kind === 'outline' ? styles.btnOutline : styles.btnLink,
        largeText && kind !== 'link' && styles.btnStacked,
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={kind === 'primary' ? P.onPrimary : P.accent} /> : null}
      <Text style={kind === 'primary' ? styles.btnPrimaryText : styles.btnAccentText} numberOfLines={largeText ? 2 : 1}>{label}</Text>
      {badge}
    </Pressable>
  );
};

const MetaRow = ({ ui, text, style }) => {
  const { styles, P, lang, onCopy } = ui;
  return (
    <View style={[styles.metaRow, style]}>
      <View style={styles.metaLeft}>
        <Ionicons name="time-outline" size={17} color={P.muted} />
        <Text style={styles.metaText}>{t('convo_speak_about', lang, { sec: estimateSpeakSeconds(text) })}</Text>
      </View>
      <Pressable onPress={onCopy} style={styles.copyBtn} accessibilityRole="button" accessibilityLabel={t('mv_copy', lang)}>
        <Ionicons name="copy-outline" size={19} color={P.accent} />
        <Text style={styles.btnAccentText}>{t('mv_copy', lang)}</Text>
      </Pressable>
    </View>
  );
};

// ─── screen ─────────────────────────────────────────────────────────────────

const UseInConversationScreen = ({ route, navigation }) => {
  const { initialContext, entrySource } = route.params;
  const openedStory = route.params.story;
  // The same story with its text, when that had to be fetched first.
  const [loadedStory, setLoadedStory] = useState(null);
  const story = loadedStory && loadedStory.story_id === openedStory?.story_id ? loadedStory : openedStory;
  const { isDark, lang } = useTheme();
  const {
    isPremium, recordVariantUsage, removeVariantUsage, variantUsage, incrementShareCount,
    isStoryCompleted, setBadgePresentationBlocked,
  } = useUserData();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const P = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const gutter = width < 360 ? 16 : 22;
  const largeText = fontScale >= 1.3;
  const styles = useMemo(() => buildStyles(P, gutter, insets), [P, gutter, insets]);

  // Opened from Home, a story from the server may not have its text yet.
  useEffect(() => {
    let active = true;
    if (openedStory?.body_pending) {
      loadStory(openedStory.story_id, lang)
        .then((full) => { if (active && full?.body) setLoadedStory({ ...openedStory, ...full }); })
        .catch(() => {}); // the conversation card alone still works
    }
    return () => { active = false; };
  }, [openedStory, lang]);

  const lines = useMemo(() => buildLines(story), [story]);
  const shortText = useMemo(() => buildShortText(story), [story]);
  const pocketText = useMemo(() => extractShareParts(story?.body || '').pocket, [story]);
  const storyCompleted = isStoryCompleted(story?.story_id);
  const displayCat = t(story.parent_cat || story.cat || '', lang);
  const categoryTheme = getCategoryTheme(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
  const heroArt = getDailyArt(
    story?.story_id,
    HERO_RATIO,
    isDark,
    story?.parent_cat_raw || story?.parent_cat || story?.cat,
    story?.book_no,
  );
  const titleBelowHero = !heroArt || largeText || (story.title || '').length > LONG_TITLE;

  const [lineIndex, setLineIndex] = useState(() => Math.max(0, lines.findIndex(l => l.context === initialContext)));
  const line = lines[lineIndex] || lines[0] || null;
  // view: home | short | rehearse.  practiceFrom: which text the practice uses.
  const [view, setView] = useState('home');
  const [practiceFrom, setPracticeFrom] = useState('home');
  const viewRef = useRef('home');
  viewRef.current = view;

  const practiceText = practiceFrom === 'short' ? shortText : line?.body || '';
  const activeText = view === 'short' ? shortText : line?.body || '';
  const activeVariant = view === 'short'
    ? { id: 'thirty_sec', type: 'THIRTY_SEC' }
    : { id: line?.id, type: line?.type };

  useEffect(() => {
    trackEvent(ANALYTICS_EVENTS.USE_IN_CONVO_OPENED, {
      storyId: story?.story_id,
      source: entrySource || 'screen_mount',
      context: initialContext || undefined,
      lang,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── toast ──
  const [toastMsg, setToastMsg] = useState('');
  const toastAnim = useRef(new Animated.Value(0)).current;
  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    toastAnim.stopAnimation();
    Animated.sequence([
      Animated.timing(toastAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(1600),
      Animated.timing(toastAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) setToastMsg(''); });
  }, [toastAnim]);

  // ── practice recording ──
  const onRecorded = useCallback((ms) => {
    trackEvent(ANALYTICS_EVENTS.STORYTELLER_PRACTICE_COMPLETED, {
      storyId: story?.story_id,
      variantType: practiceFrom === 'short' ? 'THIRTY_SEC' : line?.type,
      durationSec: Math.round((ms || 0) / 1000),
      lang,
    });
  }, [story?.story_id, practiceFrom, line?.type, lang]);
  const practice = usePracticeRecorder({ onRecorded });

  // "Tell it aloud" keeps its own saved recordings, apart from practice.
  const voiceRecorder = useStoryVoiceRecorder(story, lang);
  const [voiceSheetVisible, setVoiceSheetVisible] = useState(false);

  // ── navigation between views ──
  const leaveView = useCallback(() => {
    if (viewRef.current === 'rehearse') {
      practice.discard();
      setView(practiceFrom);
    } else if (viewRef.current === 'short') {
      setView('home');
    }
  }, [practice, practiceFrom]);

  // Hardware back and the iOS swipe step back through the views first.
  useEffect(() => navigation.addListener('beforeRemove', (e) => {
    if (viewRef.current === 'home') return;
    e.preventDefault();
    leaveView();
  }), [navigation, leaveView]);

  const handleBack = useCallback(() => {
    if (view === 'home') navigation.goBack();
    else leaveView();
  }, [view, navigation, leaveView]);

  // Free users: the AdOrPremiumSheet gate is open.
  const [practiceGate, setPracticeGate] = useState(false);

  const openPractice = useCallback((from) => {
    trackEvent(ANALYTICS_EVENTS.STORYTELLER_MODE_OPENED, {
      storyId: story?.story_id,
      variantType: from === 'short' ? 'THIRTY_SEC' : line?.type,
      lang,
    });
    if (!isPremium) {
      setPracticeGate(true);
      return;
    }
    setPracticeFrom(from);
    setView('rehearse');
  }, [isPremium, story?.story_id, line?.type, lang]);

  // ── copy / share: the active text; the pocket line has its own buttons ──
  const copyText = useCallback(async (text, variant) => {
    if (!text) return;
    const Clipboard = require('expo-clipboard');
    await Clipboard.setStringAsync(text);
    trackEvent(ANALYTICS_EVENTS.MICRO_VARIANT_COPIED, {
      storyId: story?.story_id,
      variantType: variant.type,
      variantId: variant.id,
      lang,
    });
    recordVariantUsage({
      storyId: story?.story_id,
      storyTitle: story?.title,
      storyCategory: story?.parent_cat || story?.cat || null,
      variantType: variant.type,
      variantId: variant.id,
      action: 'copy',
    });
    showToast(t('mv_copy_toast', lang));
  }, [story, lang, recordVariantUsage, showToast]);
  const handleCopy = () => copyText(activeText, activeVariant);
  const handleCopyPocket = () => copyText(pocketText, { id: 'pocket', type: 'POCKET' });

  // The card editor lives on the story screen, which also runs the premium
  // gate. Go back to that story when it is right below; otherwise open it.
  const handlePocketCard = () => {
    const routes = navigation.getState()?.routes || [];
    const below = routes[routes.length - 2];
    const pop = below?.name === 'StoryDetail' && below.params?.story?.story_id === story?.story_id;
    navigation.navigate('StoryDetail', { story, openShareModal: true, sharePreset: 'quote' }, { pop });
  };

  const handleShare = useCallback(async () => {
    if (!activeText) return;
    setBadgePresentationBlocked('conversation_native_share', true);
    try {
      const result = await Share.share({ message: activeText, title: story?.title || t('mv_appbar_title', lang) });
      trackEvent(ANALYTICS_EVENTS.SOCIAL_SHARE_PLATFORM, {
        platform: 'native',
        storyId: story?.story_id,
        variantType: activeVariant.type,
        lang,
      });
      const dismissed = Share.dismissedAction && result?.action === Share.dismissedAction;
      if (!dismissed) {
        reportConfirmedShare(story?.story_id);
        incrementShareCount?.();
        recordVariantUsage({
          storyId: story?.story_id,
          storyTitle: story?.title,
          storyCategory: story?.parent_cat || story?.cat || null,
          variantType: activeVariant.type,
          variantId: activeVariant.id,
          action: 'share_native',
        });
      }
    } catch (error) {
      if (!(error?.message && /cancel|dismiss/i.test(error.message))) console.warn('Native share failed', error);
    } finally {
      setTimeout(() => setBadgePresentationBlocked('conversation_native_share', false), 450);
    }
  }, [activeText, activeVariant.id, activeVariant.type, story, lang, incrementShareCount, recordVariantUsage, setBadgePresentationBlocked]);

  // ── "I used it": one flag per user and story ──
  const usedEntries = useMemo(() => {
    const id = String(story?.story_id);
    return (variantUsage || []).filter(item => String(item.storyId) === id && item.action === 'mark_used');
  }, [variantUsage, story?.story_id]);
  const isUsed = usedEntries.length > 0;
  const [usedSheet, setUsedSheet] = useState(false);
  const usedBusy = useRef(false);

  useEffect(() => {
    setBadgePresentationBlocked('conversation_overlay', usedSheet);
    return () => setBadgePresentationBlocked('conversation_overlay', false);
  }, [usedSheet, setBadgePresentationBlocked]);

  // The sheet offers Geri al: a Kullandım award waits until it closes. No
  // release between renders, only when the sheet closes or the screen leaves.
  useEffect(() => { holdAchievements('conversation_used', usedSheet); }, [usedSheet]);
  useEffect(() => () => holdAchievements('conversation_used', false), []);

  const handleUsed = useCallback(async () => {
    if (!storyCompleted) {
      showToast(t('career.application.completeFirst', lang));
      return;
    }
    if (isUsed) {
      setUsedSheet(true);
      return;
    }
    if (usedBusy.current || !line) return;
    usedBusy.current = true;
    // Hold before the mark exists, so no award is stored before Geri al is possible.
    holdAchievements('conversation_used', true);
    const result = await recordVariantUsage({
      storyId: story?.story_id,
      storyTitle: story?.title,
      storyCategory: story?.parent_cat || story?.cat || null,
      categoryId: story?.parent_cat_id ?? null,
      variantType: line.type,
      variantId: line.id,
      variantKey: `${String(story?.story_id)}:used`,
      action: 'mark_used',
      context: line.context,
    });
    usedBusy.current = false;
    if (result?.saved) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      trackEvent(ANALYTICS_EVENTS.STORY_USED_IN_CONVERSATION, {
        story_id: String(story?.story_id),
        category_id: story?.parent_cat_id ?? null,
        language: lang,
      });
      setUsedSheet(true);
    }
    else {
      holdAchievements('conversation_used', false);
      showToast(t(result?.reason === 'quota_exceeded' ? 'career.application.limitReached' : 'career.application.syncFailed', lang));
    }
  }, [storyCompleted, isUsed, line, story, recordVariantUsage, showToast, lang]);

  const handleUndoUsed = useCallback(async () => {
    setUsedSheet(false);
    await Promise.all(usedEntries.map(item => removeVariantUsage({
      storyId: story?.story_id,
      variantId: item.variantId,
      variantKey: item.variantKey || null,
    })));
    trackEvent(ANALYTICS_EVENTS.STORY_CONVERSATION_USE_UNDONE, {
      story_id: String(story?.story_id),
      category_id: story?.parent_cat_id ?? null,
      language: lang,
    });
    showToast(t('convo_used_undone', lang));
  }, [usedEntries, removeVariantUsage, story?.story_id, story?.parent_cat_id, showToast, lang]);

  // Deleting the practice recording cannot be undone, so it asks first.
  const confirmDiscard = useCallback(() => {
    Alert.alert(t('convo_delete_title', lang), t('convo_delete_body', lang), [
      { text: t('convo_delete_cancel', lang), style: 'cancel' },
      { text: t('convo_delete_confirm', lang), style: 'destructive', onPress: () => practice.discard() },
    ]);
  }, [practice, lang]);

  const handleFinish = useCallback(() => {
    setUsedSheet(false);
    navigation.goBack();
  }, [navigation]);

  // ── pieces ──
  const title = view === 'home' ? t('mv_appbar_title', lang) : view === 'short' ? t('convo_short_title', lang) : t('convo_rehearse_title', lang);
  const eyebrow = (text) => toUpperFor(text, lang);

  const ui = { styles, P, largeText, lang, onCopy: handleCopy };

  const heroText = (
    <>
      <Text style={styles.heroMeta} numberOfLines={1}>
        <Text style={styles.eyebrow}>{displayCat ? eyebrow(displayCat) : ''}</Text>
        {story.min ? `   ·  ${story.min} ${t('minLabel', lang)}` : ''}
      </Text>
      <Text style={styles.heroTitle} accessibilityRole="header">{story.title}</Text>
    </>
  );

  const renderHome = () => (
    <>
      {heroArt ? (
        <View style={[styles.hero, { width, height: width / HERO_RATIO, marginLeft: -gutter }]}>
          <Image source={heroArt} resizeMode="cover" style={StyleSheet.absoluteFill} accessible={false} />
          {!titleBelowHero ? <LinearGradient
            colors={[P.page, `${P.page}E6`, `${P.page}00`]}
            locations={[0, 0.4, 0.75]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          /> : null}
          <LinearGradient colors={[`${P.page}00`, P.page]} locations={[0.6, 1]} style={StyleSheet.absoluteFill} />
          {!titleBelowHero ? <View style={[styles.heroInner, { paddingHorizontal: gutter }]}>{heroText}</View> : null}
        </View>
      ) : null}
      {titleBelowHero ? <View style={styles.heroBelow}>{heroText}</View> : null}

      {lines.length > 1 ? (
        <>
          <Text style={styles.section} accessibilityRole="header">{t('mv_where_label', lang)}</Text>
          <View style={[styles.tabs, largeText && styles.tabsStacked]} accessibilityRole="tablist">
            {lines.map((l, i) => {
              const active = i === lineIndex;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => setLineIndex(i)}
                  style={[styles.tab, active && styles.tabActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={contextLabel(l.context, lang)}
                >
                  <Ionicons name={CONTEXT_ICONS[l.context] || 'chatbubble-outline'} size={21} color={active ? P.onPrimary : P.title} />
                  <Text style={[styles.tabText, active && { color: P.onPrimary }]} numberOfLines={1}>{contextLabel(l.context, lang)}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      {line?.situation ? <Text style={styles.situation}>{line.situation}</Text> : null}

      {line ? (
        <View style={styles.card}>
          <View style={styles.quoteRow}>
            <View style={styles.quoteBar} />
            <Text selectable style={styles.quote}>{`“${line.body}”`}</Text>
          </View>
          <MetaRow ui={ui} text={line.body} />
        </View>
      ) : null}

      {shortText ? (
        <Pressable
          onPress={() => setView('short')}
          style={({ pressed }) => [styles.moreRow, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel={t('convo_short_title', lang)}
          accessibilityHint={t('convo_short_sub', lang)}
        >
          <Albi pose="sohbet" size={62} />
          <View style={{ flex: 1 }}>
            <Text style={styles.moreTitle}>{t('convo_short_title', lang)}</Text>
            <Text style={styles.metaText}>{t('convo_short_sub', lang)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={21} color={P.accent} />
        </Pressable>
      ) : null}

      <Pressable
        onPress={() => setVoiceSheetVisible(true)}
        style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
      >
        <Ionicons name="headset-outline" size={18} color={P.accent} />
        <Text style={styles.btnAccentText}>{t('readerRecord', lang)}</Text>
      </Pressable>

      {pocketText && pocketText !== line?.body ? (
        <View style={styles.pocket}>
          <Text style={styles.section} accessibilityRole="header">{t('storySectionPocket', lang)}</Text>
          <Text selectable style={styles.pocketText}>{pocketText}</Text>
          <View style={styles.pocketActions}>
            <Pressable
              onPress={handleCopyPocket}
              style={styles.pocketBtn}
              accessibilityRole="button"
              accessibilityLabel={`${t('mv_copy', lang)}: ${t('storySectionPocket', lang)}`}
            >
              <Ionicons name="copy-outline" size={19} color={P.accent} />
              <Text style={styles.btnAccentText}>{t('mv_copy', lang)}</Text>
            </Pressable>
            <Pressable onPress={handlePocketCard} style={styles.pocketBtn} accessibilityRole="button" accessibilityLabel={t('createCard', lang)}>
              <Ionicons name="image-outline" size={19} color={P.accent} />
              <Text style={styles.btnAccentText}>{t('createCard', lang)}</Text>
              {!isPremium ? <Ionicons name="star" size={12} color={P.accent} /> : null}
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );

  const renderShort = () => (
    <View style={styles.center}>
      <Albi pose="sohbet" size={116} />
      <Text style={[styles.centerTitle, { marginTop: 22 }]} accessibilityRole="header">{story.title}</Text>
      <Text style={[styles.eyebrow, styles.centerEyebrow]}>{eyebrow(t('convo_short_eyebrow', lang))}</Text>
      <Text selectable style={styles.storyText}>{shortText}</Text>
      <MetaRow ui={ui} text={shortText} style={styles.shortMeta} />
    </View>
  );

  const renderRehearse = () => {
    const { phase } = practice;
    const status = phase === 'record' ? t('convo_recording', lang) : t('convo_record_ready', lang);
    const ms = phase === 'record' ? practice.liveMs : practice.durationMs;
    return (
      <View style={styles.center}>
        <Albi pose="ses_kaydi" size={115} />
        <Text style={[styles.centerTitle, { marginTop: 22 }]} accessibilityRole="header">{story.title}</Text>
        <Text style={[styles.eyebrow, styles.centerEyebrow]}>
          {eyebrow(practiceFrom === 'short' ? t('convo_short_eyebrow', lang) : (line?.context ? contextLabel(line.context, lang) : t('mv_appbar_title', lang)))}
        </Text>
        <Text style={[styles.practiceText, practiceFrom === 'short' && styles.practiceTextLong]}>
          {practiceFrom === 'short' ? practiceText : `“${practiceText}”`}
        </Text>
        {phase === 'ready' || phase === 'denied' ? (
          <Text style={styles.practiceHint}>
            {t(phase === 'denied' ? 'convo_mic_denied' : practiceFrom === 'short' ? 'convo_rehearse_hint_short' : 'convo_rehearse_hint', lang)}
          </Text>
        ) : (
          <View style={styles.recordBlock}>
            <View style={styles.wave} accessible={false} importantForAccessibility="no-hide-descendants">
              {WAVE.map((h, i) => <View key={i} style={[styles.waveBar, { height: h }]} />)}
            </View>
            <Text style={styles.timer} accessibilityLabel={`${formatClock(ms)}, ${status}`}>{formatClock(ms)}</Text>
            <Text style={styles.metaText} accessibilityLiveRegion="polite">{status}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (view === 'home') {
      return (
        <View style={styles.footer}>
          {!storyCompleted ? (
            <View style={styles.lockedRow}>
              <Ionicons name="lock-closed-outline" size={12} color={P.muted} />
              <Text style={styles.lockedText}>{t('mv_used_locked_hint', lang)}</Text>
            </View>
          ) : null}
          <View style={[styles.footerRow, largeText && styles.footerColumn]}>
            <ConvoButton
              ui={ui}
              icon="mic-outline"
              label={t('mv_practice_cta', lang)}
              onPress={() => openPractice('home')}
              style={!largeText && { flex: 1.14 }}
              badge={!isPremium ? <Ionicons name="star" size={12} color={P.onPrimary} /> : null}
            />
            <ConvoButton
              ui={ui}
              kind="outline"
              icon={isUsed ? 'checkmark-circle' : 'checkmark-circle-outline'}
              label={t('mv_used_cta', lang)}
              onPress={handleUsed}
              selected={isUsed}
              style={[!largeText && { flex: 1 }, !storyCompleted && { opacity: 0.55 }]}
            />
          </View>
        </View>
      );
    }
    if (view === 'short') {
      return (
        <View style={[styles.footer, styles.footerPlain]}>
          <ConvoButton ui={ui} icon="mic-outline" label={t('convo_short_practice', lang)} onPress={() => openPractice('short')} />
        </View>
      );
    }
    const { phase } = practice;
    return (
      <View style={[styles.footer, styles.footerPlain]}>
        {phase === 'ready' ? <Text style={styles.note}>{t('convo_rehearse_note', lang)}</Text> : null}
        {phase === 'ready' ? <ConvoButton ui={ui} icon="mic-outline" label={t('convo_record_start', lang)} onPress={practice.start} /> : null}
        {phase === 'denied' ? <ConvoButton ui={ui} icon="mic-outline" label={t('convo_record_start', lang)} onPress={practice.start} /> : null}
        {phase === 'record' ? (
          <>
            <ConvoButton ui={ui} icon="square-outline" label={t('convo_record_stop', lang)} onPress={practice.stop} />
            <ConvoButton ui={ui} kind="link" label={t('convo_record_delete', lang)} onPress={confirmDiscard} />
          </>
        ) : null}
        {phase === 'review' ? (
          <>
            <ConvoButton
              ui={ui}
              icon={practice.playing ? 'pause-outline' : 'play-outline'}
              label={t(practice.playing ? 'convo_record_pause' : 'convo_record_play', lang)}
              onPress={practice.togglePlay}
            />
            <ConvoButton ui={ui} kind="link" label={t('convo_record_retry', lang)} onPress={confirmDiscard} />
          </>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={P.page} />

      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel={view === 'home' && entrySource === 'story_use_case' ? t('convoBackToStory', lang) : t('backBtn', lang)}
        >
          <Ionicons name="arrow-back" size={24} color={P.title} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1} accessibilityRole="header">{title}</Text>
        {view !== 'rehearse' ? (
          <Pressable onPress={handleShare} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={t('mv_share_sheet_title', lang)}>
            <Ionicons name="share-social-outline" size={23} color={P.title} />
          </Pressable>
        ) : <View style={styles.iconBtn} />}
      </View>

      <ScrollView
        key={view}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scroll, view !== 'home' && styles.scrollCenter]}
        showsVerticalScrollIndicator={false}
      >
        {view === 'home' ? renderHome() : view === 'short' ? renderShort() : renderRehearse()}
      </ScrollView>

      {renderFooter()}

      {toastMsg ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[styles.toast, { opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}
        >
          <Text style={styles.toastText}>{toastMsg}</Text>
        </Animated.View>
      ) : null}

      <VoiceRecorderSheet
        visible={voiceSheetVisible}
        onClose={() => setVoiceSheetVisible(false)}
        recorder={voiceRecorder}
        categoryTheme={categoryTheme}
        lang={lang}
      />

      <AdOrPremiumSheet
        visible={practiceGate}
        onClose={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'use_in_conversation', choice: 'dismiss' });
          setPracticeGate(false);
        }}
        onGoPremium={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'use_in_conversation', choice: 'premium' });
          setPracticeGate(false);
          navigation.navigate('Paywall', { source: 'use_in_conversation', reason: 'storyteller_mode' });
        }}
        title={t('practiceGateTitle', lang)}
        subtitle={t('practiceGateSubtitle', lang)}
        lang={lang}
      />

      <Modal visible={usedSheet} transparent animationType="fade" onRequestClose={() => setUsedSheet(false)}>
        <View style={styles.sheetBackdrop}>
          {/* Beside the sheet, not around it: an accessible parent hides its children from VoiceOver. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setUsedSheet(false)} accessibilityRole="button" accessibilityLabel={t('career.close', lang)} />
          <View style={styles.sheet} onAccessibilityEscape={() => setUsedSheet(false)}>
            <View style={styles.sheetHandle} />
            <Ionicons name="checkmark-circle-outline" size={44} color={P.accent} style={{ alignSelf: 'center' }} />
            <Text style={styles.sheetTitle} accessibilityRole="header">{t('convo_used_title', lang)}</Text>
            <Text style={styles.sheetSub}>{story.title}</Text>
            <ConvoButton ui={ui} label={t('convoBackToStory', lang)} onPress={handleFinish} />
            <ConvoButton ui={ui} kind="link" label={t('convo_used_undo', lang)} onPress={handleUndoUsed} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// ─── styles (tokens: codex/Sohbet/tokens.json) ──────────────────────────────

const buildStyles = (P, gutter, insets) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: P.page },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, minHeight: 56 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 22, color: P.title },

  scroll: { paddingHorizontal: gutter, paddingBottom: 18 },
  scrollCenter: { flexGrow: 1 },

  hero: { marginBottom: 22, overflow: 'hidden', backgroundColor: P.page },
  heroInner: { flex: 1, justifyContent: 'center', maxWidth: '62%' },
  heroBelow: { paddingTop: 12, marginBottom: 22 },
  heroMeta: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, color: P.muted },
  heroTitle: { fontFamily: 'Lora_700Bold', fontSize: 27, lineHeight: 31, letterSpacing: -0.75, color: P.title, marginTop: 8 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 11, lineHeight: 15, letterSpacing: 1.5, color: P.accent },

  section: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24, color: P.title },
  tabs: { flexDirection: 'row', marginTop: 14, marginBottom: 17, padding: 3, borderRadius: 16, backgroundColor: P.surface },
  tabsStacked: { flexDirection: 'column' },
  tab: { flex: 1, minHeight: 44, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 8 },
  tabActive: { backgroundColor: P.primary },
  tabText: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 20, color: P.title, flexShrink: 1 },

  situation: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, color: P.body },

  card: { backgroundColor: P.surface, borderRadius: 19, paddingTop: 22, paddingHorizontal: 18, paddingBottom: 2, marginTop: 22, marginBottom: 15 },
  quoteRow: { flexDirection: 'row', gap: 12, marginBottom: 16, minHeight: 80 },
  quoteBar: { width: 3, borderRadius: 2, backgroundColor: P.accent },
  quote: { flex: 1, alignSelf: 'center', fontFamily: 'Lora_700Bold', fontSize: 19, lineHeight: 25.5, color: P.title },

  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: P.divider, minHeight: 52 },
  metaLeft: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  metaText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, color: P.muted },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, minWidth: 44, paddingHorizontal: 6, marginRight: -6 },

  moreRow: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 72, paddingVertical: 6 },
  moreTitle: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24, color: P.title, marginBottom: 3 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start', marginTop: 4 },

  pocket: { marginTop: 18, paddingTop: 20, borderTopWidth: 1, borderTopColor: P.divider },
  pocketText: { fontFamily: 'Lora_400Regular', fontSize: 18, lineHeight: 26, color: P.title, marginTop: 10 },
  pocketActions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, marginTop: 8 },
  pocketBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },

  center: { flexGrow: 1, alignItems: 'center', paddingTop: 12 },
  centerTitle: { fontFamily: 'Lora_700Bold', fontSize: 25, lineHeight: 31, letterSpacing: -0.5, color: P.title, textAlign: 'center' },
  centerEyebrow: { marginTop: 14, textAlign: 'center' },
  storyText: { alignSelf: 'stretch', fontFamily: 'Lora_400Regular', fontSize: 18, lineHeight: 27, color: P.title, marginTop: 30 },
  shortMeta: { alignSelf: 'stretch', marginTop: 30, borderTopWidth: 1 },
  practiceText: { fontFamily: 'Lora_400Regular', fontSize: 21, lineHeight: 30, color: P.title, textAlign: 'center', marginTop: 30 },
  practiceTextLong: { fontSize: 18, lineHeight: 27, textAlign: 'left', alignSelf: 'stretch' },
  practiceHint: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 25, color: P.body, textAlign: 'center', marginTop: 'auto', paddingTop: 40, paddingBottom: 12 },
  recordBlock: { alignItems: 'center', marginTop: 'auto', paddingTop: 40, paddingBottom: 8 },
  wave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: 56 },
  waveBar: { width: 3, borderRadius: 3, backgroundColor: P.accent },
  timer: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38, color: P.title, marginTop: 30, marginBottom: 4 },

  footer: { borderTopWidth: 1, borderTopColor: P.divider, paddingHorizontal: gutter, paddingTop: 24, paddingBottom: Math.max(insets.bottom, 16) + 8, backgroundColor: P.page },
  footerPlain: { borderTopWidth: 0, paddingTop: 8, gap: 6 },
  footerRow: { flexDirection: 'row', gap: 12 },
  footerColumn: { flexDirection: 'column' },
  lockedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: -12, marginBottom: 10 },
  lockedText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: P.muted },
  note: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, color: P.muted, textAlign: 'center', marginBottom: 14 },

  btnPrimary: { minHeight: 54, borderRadius: 15, backgroundColor: P.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  btnOutline: { minHeight: 54, borderRadius: 15, borderWidth: 1, borderColor: P.divider, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  btnLink: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnStacked: { paddingVertical: 12 },
  btnPrimaryText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, color: P.onPrimary, flexShrink: 1, textAlign: 'center' },
  btnAccentText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, color: P.accent, flexShrink: 1, textAlign: 'center' },

  toast: { position: 'absolute', alignSelf: 'center', bottom: Math.max(insets.bottom, 16) + 108, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: P.primary, maxWidth: '86%' },
  toastText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, color: P.onPrimary, textAlign: 'center' },

  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: SCRIM },
  sheet: { backgroundColor: P.page, borderTopLeftRadius: SHEET_RADIUS, borderTopRightRadius: SHEET_RADIUS, paddingHorizontal: gutter, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) + 12, gap: 4 },
  sheetHandle: { alignSelf: 'center', width: 48, height: 4, borderRadius: 2, backgroundColor: P.divider, marginBottom: 32 },
  sheetTitle: { fontFamily: 'Lora_700Bold', fontSize: 25, lineHeight: 31, color: P.title, textAlign: 'center', marginTop: 18 },
  sheetSub: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, color: P.body, textAlign: 'center', marginTop: 10, marginBottom: 24 },
});

export default UseInConversationScreen;
