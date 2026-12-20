import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  StatusBar, Animated, Dimensions, Modal, Alert, Linking, ScrollView, Platform, ActivityIndicator, Share, AppState, Image
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { setAudioModeAsync, createAudioPlayer } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { reportConfirmedShare } from '../features/achievements/events';
import { useStories } from '../context/StoriesContext';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { t } from '../locales/i18n';
import { getStoryByLang } from '../db/db';
import { getCategoryTheme, getCategoryPillImage } from '../utils/categoryImages';
import { getStoryCollection } from '../constants/storyCollections';
import { DAILY_PALETTE, readableTextOn } from '../theme/theme';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import AdOrPremiumSheet from '../components/AdOrPremiumSheet';
import { ShareCardCanvas, ShareCardPreview } from '../components/ShareCardCanvas';
import { shouldShowAd, rewardedGate, loadRewarded, showRewarded, loadInterstitial, showInterstitial, recordStoryRead } from '../utils/ads';
import { getShareLabel, getShareUrl } from '../utils/share';
import { hasReachedReadingCompletion, isShortStoryFullyVisible, ONE_MINUTE_SUMMARY_DWELL_MS, SHORT_STORY_DWELL_MS } from '../utils/storyCompletion';
import { getStoryAudioUrl } from '../utils/storyAudio';
import { canStartNarration, getFreeNarrationsUsed, recordFreeNarration } from '../utils/narrationQuota';
import { TEXT_SIZES, loadReaderPrefs } from '../utils/readerPrefs';
import { intlLocaleFor, toUpperFor } from '../utils/locale';
import CardReader from '../components/story/CardReader';
import ReaderPanels from '../components/story/ReaderPanels';
import ReaderActions from '../components/story/ReaderActions';
import Reanimated, { useAnimatedRef, useAnimatedStyle, useScrollOffset, useSharedValue } from 'react-native-reanimated';
import { parseStoryMarkup, toPlainText, extractShareParts } from '../utils/storyMarkup';

const { width, height } = Dimensions.get('window');

// Where people who see a share card can find the app. Set this in
// app.json -> expo.extra.shareBaseUrl (the localized landing URL is derived
// at share time from the reader's active language).
// once the app is live.
// The share card itself (logo, layout, text fitting) lives in
// components/ShareCardCanvas.js, shared with ShareCardModal.

const StoryDetailScreen = ({ route, navigation }) => {
  const { story } = route.params;
  const { colors, typography, layout, isDark, lang, themePreference, setThemePreference } = useTheme();
  const { isFavorite, toggleFavorite, addToHistory, isPremium, incrementShareCount, releasePendingBadge, isStorySavedForLater, toggleReadLater, isStoryCompleted, markStoryCompleted, variantUsage, setBadgePresentationBlocked, saveCareerTakeaway, isCareerTakeawaySaved, recordCareerInsight, updateStoryProgress, inProgressStories } = useUserData();
  const { stories } = useStories();
  const [fontSize, setFontSize] = useState(typography.sizes.body);
  // Text size and narration speed chosen on the Profile tab.
  const narrationRateRef = useRef(1);
  React.useEffect(() => {
    loadReaderPrefs().then((prefs) => {
      setFontSize(TEXT_SIZES[prefs.textSize]);
      narrationRateRef.current = prefs.narrationRate;
    });
  }, []);
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [shareTheme, setShareTheme] = useState('petrol');
  const [shareContent, setShareContent] = useState(['quote']);
  const [shareFormat, setShareFormat] = useState('post');
  const [shareTextOverride, setShareTextOverride] = useState('');
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const readerScrollRef = useAnimatedRef();
  const readerScrollOffset = useScrollOffset(readerScrollRef);
  const readerViewport = useSharedValue(0);
  const readerContentHeight = useSharedValue(0);
  const readProgressStyle = useAnimatedStyle(() => {
    const scrollable = readerContentHeight.get() - readerViewport.get();
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, readerScrollOffset.get() / scrollable)) : 0;
    return { width: `${Math.round(ratio * 100)}%` };
  });
  const [readerSettingsOpen, setReaderSettingsOpen] = useState(false);
  const [readerMoreOpen, setReaderMoreOpen] = useState(false);
  const [lineSpacing, setLineSpacing] = useState(1.55);
  const titleEnterAnim = useRef(new Animated.Value(0)).current;
  const hasReachedBottom = useRef(false);
  const hasMarkedRead = useRef(false);
  const storyCompletionPromiseRef = useRef(Promise.resolve());
  const speechStartedAt = useRef(null);
  const storyAudioPlayerRef = useRef(null);
  const storyAudioSubscriptionRef = useRef(null);
  const scrollViewportHeight = useRef(0);
  const scrollContentHeight = useRef(0);
  const shortStoryDwellTimer = useRef(null);
  const oneMinuteSummaryDwellTimer = useRef(null);
  const shortStoryFitsViewport = useRef(false);
  const isReaderActive = useRef(true);
  const oneMinuteSummarySeenKey = useRef(null);
  const oneMinuteSummaryCompleted = useRef(false);
  const viewShotRef = useRef();
  const carouselRefs = useRef({});
  const insets = useSafeAreaInsets();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [localLang, setLocalLang] = useState(lang);
  const [localStory, setLocalStory] = useState(story);
  const [oneMinuteSummaryOpen, setOneMinuteSummaryOpen] = useState(false);
  const [readerIsActive, setReaderIsActive] = useState(AppState.currentState === 'active');
  const [isTakeawaySaved, setIsTakeawaySaved] = useState(false);
  const [storyFinished, setStoryFinished] = useState(false);
  const isFinishingStory = useRef(false);
  React.useEffect(() => {
    setStoryFinished(false);
    isFinishingStory.current = false;
  }, [story?.story_id]);
  // Last scroll ratio reported to the Library "Kaldığın yerden" tracker.
  const lastProgressReport = React.useRef(0);
  React.useEffect(() => { lastProgressReport.current = 0; }, [story?.story_id]);
  // Where a half-read story was left, read once per story so later progress
  // reports do not move the reader again.
  const savedPlace = React.useMemo(
    () => (inProgressStories || []).find((entry) => String(entry?.id) === String(story?.story_id)) || null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [story?.story_id],
  );
  const placeRestored = React.useRef(false);
  React.useEffect(() => { placeRestored.current = false; }, [story?.story_id]);
  const readerCard = React.useRef({ chapter: null, chapters: null });
  const handleCardChange = React.useCallback((index, total) => {
    readerCard.current = { chapter: index + 1, chapters: total };
  }, []);
  const [adSheet, setAdSheet] = useState(false);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [adUnavailable, setAdUnavailable] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSavingCarousel, setIsSavingCarousel] = useState(false);
  const [cardUnlocked, setCardUnlocked] = useState(false);
  const [cardGate, setCardGate] = useState(false);
  const [cardAdLoading, setCardAdLoading] = useState(false);
  const [cardAdUnavailable, setCardAdUnavailable] = useState(false);
  // Holds a loaded rewarded ad to show only after the gate Modal is fully
  // dismissed — showing it while the Modal is still presented makes iOS throw
  // "already presenting another view controller" and Android freeze.
  const pendingRewardedRef = useRef(null);
  const flushPendingRewarded = () => {
    const p = pendingRewardedRef.current;
    if (!p) return;
    pendingRewardedRef.current = null;
    showRewarded(p.ad, { onEarned: p.onEarned, onClosed: p.onClosed });
  };
  // Full-screen interstitial gate: free users see an ad before the story.
  const [storyAdGate, setStoryAdGate] = useState(
    shouldShowAd({ isPremium, isOnboarded: true, kind: 'interstitial' })
  );

  const releaseStoryAudioPlayer = React.useCallback(() => {
    storyAudioSubscriptionRef.current?.remove?.();
    storyAudioSubscriptionRef.current = null;

    const player = storyAudioPlayerRef.current;
    storyAudioPlayerRef.current = null;
    if (!player) return;

    try {
      player.pause();
      player.clearLockScreenControls();
    } catch {
      // The player may already have completed or been released by the platform.
    }
    player.remove();
  }, []);

  const narrationCapTimerRef = useRef(null);
  const narrationCapRemainingRef = useRef(0);
  const narrationCapStartedAtRef = useRef(0);

  const clearNarrationCap = React.useCallback(() => {
    if (narrationCapTimerRef.current) {
      clearTimeout(narrationCapTimerRef.current);
      narrationCapTimerRef.current = null;
    }
  }, []);

  const stopStoryNarration = React.useCallback(() => {
    clearNarrationCap();
    narrationCapRemainingRef.current = 0;
    Speech.stop();
    releaseStoryAudioPlayer();
    setIsSpeaking(false);
    speechStartedAt.current = null;
  }, [clearNarrationCap, releaseStoryAudioPlayer]);

  React.useEffect(() => {
    const blocked = Boolean(shareModalVisible || cardGate || adSheet || storyAdGate || oneMinuteSummaryOpen || readerSettingsOpen);
    setBadgePresentationBlocked('story_detail_overlay', blocked);
    return () => setBadgePresentationBlocked('story_detail_overlay', false);
  }, [shareModalVisible, cardGate, adSheet, storyAdGate, oneMinuteSummaryOpen, readerSettingsOpen, setBadgePresentationBlocked]);

  // Sesli Anlat üst sınırı: 3 dk.
  const NARRATION_MAX_MS = 3 * 60 * 1000;

  React.useEffect(() => () => {
    if (narrationCapTimerRef.current) clearTimeout(narrationCapTimerRef.current);
  }, []);

  React.useEffect(() => {
    setIsTakeawaySaved(isCareerTakeawaySaved(story?.story_id));
  }, [story?.story_id, isCareerTakeawaySaved]);

  // On open, show a full-screen (interstitial) ad every 3 stories with a
  // minimum 3-minute cooldown between ads. Premium users skip entirely.
  React.useEffect(() => {
    let cancelled = false;
    // Skip the on-open interstitial when this screen was opened solely to show
    // the share card (e.g. from "Use in conversation"). The share itself is
    // already gated by its own rewarded-ad / premium sheet, so a second ad here
    // would pop over the share modal and disrupt the flow.
    if (route.params?.openShareModal || !shouldShowAd({ isPremium, isOnboarded: true, kind: 'interstitial' })) {
      setStoryAdGate(false);
      return;
    }
    const adDue = recordStoryRead();
    if (!adDue) {
      setStoryAdGate(false);
      return;
    }
    (async () => {
      const ad = await loadInterstitial({ ignoreCap: true });
      if (cancelled) return;
      if (ad) {
        showInterstitial(ad, () => { if (!cancelled) setStoryAdGate(false); });
      } else {
        setStoryAdGate(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNextWithAd = () => {
    setAdUnavailable(false);
    if (shouldShowAd({ isPremium, isOnboarded: true })) {
      setAdSheet(true);
    } else {
      navigation.navigate('Paywall', { reason: 'free_limit_reached', source: 'story_detail_next' });
    }
  };

  const handleWatchAdNext = async () => {
    setIsAdLoading(true);
    trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_next', choice: 'ad' });
    const ad = await loadRewarded();
    setIsAdLoading(false);
    if (!ad) {
      setAdUnavailable(true);
      trackEvent(ANALYTICS_EVENTS.AD_FAILED_TO_LOAD, { source: 'story_detail_next', lang });
      return;
    }
    setAdUnavailable(false);
    // Queue the ad and close the sheet. Shown from the Modal's onDismiss (iOS)
    // or a fallback timer (Android) — never while the Modal is presented.
    // The reward is the next story: before, nothing listened for the ad to
    // finish, so the user watched the whole ad and stayed on the same story.
    let earned = false;
    pendingRewardedRef.current = {
      ad,
      onEarned: () => {
        earned = true;
        trackEvent(ANALYTICS_EVENTS.REWARDED_AD_COMPLETED, { source: 'story_detail_next' });
      },
      onClosed: () => {
        if (earned && navigation.isFocused()) goToNextStory();
        earned = false;
      },
    };
    setAdSheet(false);
    setTimeout(flushPendingRewarded, 600);
  };

  // --- Visual card gate: premium-only, free users unlock via rewarded ad ---
  const openShareModalGated = () => {
    setShareTextOverride('');
    const gate = rewardedGate({ isPremium, alreadyUnlocked: cardUnlocked });

    if (gate === 'allow') {
      setShareModalVisible(true);
      return;
    }

    trackEvent(ANALYTICS_EVENTS.FREE_LIMIT_TO_PAYWALL, {
      source: 'story_detail_card',
      storyId: story?.story_id,
      lang,
    });

    // No rewarded inventory in this region — Premium is the only way in. Never
    // fall through to the share modal: that would give the paid card away.
    if (gate === 'paywall') {
      navigation.navigate('Paywall', { reason: 'image_card', source: 'story_detail_card' });
      return;
    }

    setCardAdUnavailable(false);
    setCardGate(true);
  };

  const handleWatchAdForCard = async () => {
    setCardAdLoading(true);
    trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_card', choice: 'ad' });
    const ad = await loadRewarded();
    setCardAdLoading(false);
    if (!ad) {
      setCardAdUnavailable(true);
      trackEvent(ANALYTICS_EVENTS.AD_FAILED_TO_LOAD, { source: 'story_detail_card', lang });
      return;
    }
    setCardAdUnavailable(false);
    // Queue the ad and close the gate sheet. It is shown from the Modal's
    // onDismiss (iOS) or a fallback timer (Android). We unlock + open the share
    // modal only after the ad closes (another modal over the ad also conflicts).
    let earned = false;
    pendingRewardedRef.current = {
      ad,
      onEarned: () => {
        earned = true;
        trackEvent(ANALYTICS_EVENTS.REWARDED_AD_COMPLETED, { source: 'story_detail_card' });
      },
      onClosed: () => {
        if (!earned || !navigation.isFocused()) return;
        earned = false;
        setCardUnlocked(true);
        setShareModalVisible(true);
      },
    };
    setCardGate(false);
    setTimeout(flushPendingRewarded, 600);
  };

  React.useEffect(() => {
    let active = true;
    const fetchTranslation = async () => {
      const translatedStory = await getStoryByLang(story.story_id, localLang);
      if (active && translatedStory) setLocalStory({ ...story, ...translatedStory });
    };
    fetchTranslation();
    return () => { active = false; };
  }, [localLang, story, lang]);

  React.useEffect(() => {
    if (!route.params?.openShareModal) return;

    const preset = route.params?.sharePreset;
    const overrideText = typeof route.params?.shareOverrideText === 'string'
      ? route.params.shareOverrideText.trim()
      : '';

    if (preset) {
      setShareContent([preset]);
    }
    setShareTextOverride(overrideText);
    setShareFormat('post');

    // Same premium/ad gate as the top-menu share entry: free users who would
    // otherwise see an ad must pass the card gate before the share modal opens.
    // If the caller already ran the gate (e.g. Use-in-Conversation), open directly.
    const presetGate = route.params?.shareGatePassed
      ? 'allow'
      : rewardedGate({ isPremium, alreadyUnlocked: cardUnlocked });

    if (presetGate === 'allow') {
      setShareModalVisible(true);
    } else {
      trackEvent(ANALYTICS_EVENTS.FREE_LIMIT_TO_PAYWALL, {
        source: 'story_detail_card',
        storyId: story?.story_id,
        lang,
      });
      if (presetGate === 'paywall') {
        navigation.navigate('Paywall', { reason: 'image_card', source: 'story_detail_card' });
      } else {
        setCardAdUnavailable(false);
        setCardGate(true);
      }
    }

    navigation.setParams({
      openShareModal: false,
      sharePreset: undefined,
      shareOverrideText: undefined,
      shareSource: undefined,
      shareVariantType: undefined,
      shareGatePassed: undefined,
    });
  }, [
    navigation,
    route.params?.openShareModal,
    route.params?.sharePreset,
    route.params?.shareOverrideText,
    isPremium,
    cardUnlocked,
  ]);

  const closeShareModal = () => {
    setShareModalVisible(false);
    setShareTextOverride('');
  };

  const liked = isFavorite(story.story_id);
  const savedForLater = isStorySavedForLater(story.story_id);
  // DB already returns translated content for the active language
  const displayTitle = localStory.title || '';
  const displayBody = localStory.body || '';
  const parsedBody = React.useMemo(() => parseStoryMarkup(displayBody), [displayBody]);
  // A new title waits until the reader has finished the closing card.
  const holdsCelebrations = parsedBody.format === 'p1' && !storyFinished;
  React.useEffect(() => {
    setBadgePresentationBlocked('story_ending', holdsCelebrations);
    return () => setBadgePresentationBlocked('story_ending', false);
  }, [holdsCelebrations, setBadgePresentationBlocked]);
  const storySectionHeadings = React.useMemo(() => ({
    story: t('storySectionStory', localLang),
    lessons: t('storySectionLessons', localLang),
    reflect: t('storySectionReflect', localLang),
    use: t('storySectionUse', localLang),
    pocket: t('storySectionPocket', localLang),
  }), [localLang]);
  const displayQuote = localStory.quote || '';
  const displayLesson = localStory.lesson || '';
  const displaySrc = localStory.source_book || '';
  const displaySourceBook = localStory.source_book || '';
  const displayCat = t(localStory.cat_display || localStory.cat || story.cat, localLang);
  const displayHook = localStory.hook || story.hook || '';
  const oneMinuteSummary = String(localStory.one_minute_summary || '').trim();
  const storyCollection = getStoryCollection(story?.version);
  const categoryKey = story.parent_cat_raw || story.parent_cat || localStory.cat || story.cat;
  const baseCategoryTheme = getCategoryTheme(categoryKey, isDark);
  // Category colour marks icon, section bars and small labels only; the main
  // action stays petrol (DESIGN.md §1, §7).
  const categoryTheme = {
    ...baseCategoryTheme,
    textAccent: baseCategoryTheme.textColor,
  };
  const categoryPillImage = getCategoryPillImage(categoryKey, isDark).source;

  const storyUsage = Array.isArray(variantUsage) ? variantUsage.find(u => String(u.storyId) === String(story.story_id)) : null;
  const usageDate = storyUsage?.usedAt;

  React.useEffect(() => {
    if (story) {
      stopStoryNarration();
    }
    Animated.timing(titleEnterAnim, {
      toValue: 1,
      duration: 360,
      useNativeDriver: true,
    }).start();
    return () => {
      Speech.stop();
      releaseStoryAudioPlayer();
    };
  }, [story, localLang, titleEnterAnim, stopStoryNarration, releaseStoryAudioPlayer]);

  // Marks the story as "read" for the daily focus counter/history. Only
  // fires once per screen visit, and only once the reader has genuinely
  // gotten through most of the story (see READ_COMPLETE_RATIO) rather than
  // the moment the story screen is opened.
  const markStoryReadIfNeeded = React.useCallback((completionMethod = 'read') => {
    if (hasMarkedRead.current || !story) return storyCompletionPromiseRef.current;
    hasMarkedRead.current = true;
    storyCompletionPromiseRef.current = addToHistory(localStory || story, { completionMethod })
      .catch((error) => console.warn('[story] completion capture failed:', error?.message));
    return storyCompletionPromiseRef.current;
  }, [story, localStory, addToHistory]);

  const saveTakeaway = React.useCallback(async () => {
    const activeStory = localStory || story;
    const result = await saveCareerTakeaway({
      storyId: activeStory?.story_id,
      categoryId: activeStory?.parent_cat_id ?? null,
      reference: 'lesson',
    });
    if (result.saved || result.reason === 'already_saved') setIsTakeawaySaved(true);
  }, [localStory, story, saveCareerTakeaway]);

  const saveStoryReflection = React.useCallback(async () => {
    // This control is at the end of the reader. Waiting for its completion
    // write prevents a fast tap from reaching the insight capture before H.
    await markStoryReadIfNeeded();
    const activeStory = localStory || story;
    const result = await saveCareerTakeaway({
      storyId: activeStory?.story_id,
      categoryId: activeStory?.parent_cat_id ?? null,
      reference: 'story_reflection',
    });
    if (result.saved || result.reason === 'already_saved') setIsTakeawaySaved(true);
  }, [localStory, markStoryReadIfNeeded, story, saveCareerTakeaway]);

  // completeStory: false for the card reader, where only "Hikâyeyi tamamla" completes the story.
  const openConversation = React.useCallback(({ completeStory = true } = {}) => {
    const activeStory = localStory || story;
    trackEvent(ANALYTICS_EVENTS.USE_IN_CONVO_OPENED, {
      storyId: activeStory?.story_id,
      source: 'story_detail_engagement',
      lang,
    });
    if (completeStory && isPremium && activeStory?.story_id && !isStoryCompleted(activeStory.story_id)) {
      markStoryCompleted(activeStory.story_id);
    }
    navigation.navigate('UseInConversation', { story: activeStory });
  }, [isPremium, isStoryCompleted, lang, localStory, markStoryCompleted, navigation, story]);

  const handleOneMinuteSummaryPress = React.useCallback(() => {
    const activeStory = localStory || story;
    trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_CLICKED, {
      storyId: activeStory?.story_id,
      lang: localLang,
      isPremium,
      source: 'story_detail',
      contentLength: oneMinuteSummary.length,
    });

    if (!isPremium) {
      trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_PAYWALL_VIEWED, {
        storyId: activeStory?.story_id,
        lang: localLang,
        source: 'story_detail',
      });
      navigation.navigate('Paywall', {
        reason: 'one_minute_summary',
        source: 'story_detail_one_minute_summary',
      });
      return;
    }

    const nextOpen = !oneMinuteSummaryOpen;
    setOneMinuteSummaryOpen(nextOpen);
    if (nextOpen) {
      trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_OPENED, {
        storyId: activeStory?.story_id,
        lang: localLang,
        source: 'story_detail',
        contentLength: oneMinuteSummary.length,
      });
    }
  }, [isPremium, localLang, localStory, navigation, oneMinuteSummary, oneMinuteSummaryOpen, story]);

  const handleReadFullStory = React.useCallback(() => {
    const activeStory = localStory || story;
    setOneMinuteSummaryOpen(false);
    trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_FULL_STORY_CLICKED, {
      storyId: activeStory?.story_id,
      lang: localLang,
      source: 'story_detail',
    });
  }, [localLang, localStory, story]);

  const cancelShortStoryDwell = React.useCallback(() => {
    if (shortStoryDwellTimer.current) clearTimeout(shortStoryDwellTimer.current);
    shortStoryDwellTimer.current = null;
  }, []);

  const cancelOneMinuteSummaryDwell = React.useCallback(() => {
    if (oneMinuteSummaryDwellTimer.current) clearTimeout(oneMinuteSummaryDwellTimer.current);
    oneMinuteSummaryDwellTimer.current = null;
  }, []);

  React.useEffect(() => {
    hasReachedBottom.current = false;
    hasMarkedRead.current = false;
    storyCompletionPromiseRef.current = Promise.resolve();
    shortStoryFitsViewport.current = false;
    oneMinuteSummaryCompleted.current = false;
    setOneMinuteSummaryOpen(false);
    cancelShortStoryDwell();
    cancelOneMinuteSummaryDwell();
  }, [story?.story_id, cancelOneMinuteSummaryDwell, cancelShortStoryDwell]);

  React.useEffect(() => {
    setOneMinuteSummaryOpen(false);
    cancelOneMinuteSummaryDwell();
  }, [localLang, cancelOneMinuteSummaryDwell]);

  React.useEffect(() => {
    if (!oneMinuteSummary) return;
    const exposureKey = `${story?.story_id}:${localLang}`;
    if (oneMinuteSummarySeenKey.current === exposureKey) return;
    oneMinuteSummarySeenKey.current = exposureKey;
    trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_CTA_VIEWED, {
      storyId: story?.story_id,
      lang: localLang,
      isPremium,
      source: 'story_detail',
      contentLength: oneMinuteSummary.length,
    });
  }, [isPremium, localLang, oneMinuteSummary, story?.story_id]);

  // A short story has no scroll event, but opening it alone must not create H.
  // It needs five foreground seconds while the complete content is visible.
  const evaluateShortStoryReadState = React.useCallback(() => {
    if (hasReachedBottom.current) return;
    const viewportHeight = scrollViewportHeight.current;
    const contentHeight = scrollContentHeight.current;
    shortStoryFitsViewport.current = isShortStoryFullyVisible({ contentHeight, viewportHeight });
    if (!shortStoryFitsViewport.current) {
      cancelShortStoryDwell();
      return;
    }
    if (!isReaderActive.current || shortStoryDwellTimer.current) return;
    shortStoryDwellTimer.current = setTimeout(() => {
      shortStoryDwellTimer.current = null;
      if (!isReaderActive.current || !shortStoryFitsViewport.current || hasReachedBottom.current) return;
      hasReachedBottom.current = true;
      markStoryReadIfNeeded();
      releasePendingBadge();
    }, SHORT_STORY_DWELL_MS);
  }, [cancelShortStoryDwell, markStoryReadIfNeeded, releasePendingBadge]);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      isReaderActive.current = nextState === 'active';
      setReaderIsActive(isReaderActive.current);
      if (isReaderActive.current) evaluateShortStoryReadState();
      else {
        cancelShortStoryDwell();
        cancelOneMinuteSummaryDwell();
      }
    });
    return () => {
      cancelShortStoryDwell();
      cancelOneMinuteSummaryDwell();
      subscription.remove();
    };
  }, [cancelOneMinuteSummaryDwell, cancelShortStoryDwell, evaluateShortStoryReadState]);

  React.useEffect(() => {
    cancelOneMinuteSummaryDwell();
    if (
      !oneMinuteSummaryOpen ||
      !oneMinuteSummary ||
      !isPremium ||
      !readerIsActive ||
      oneMinuteSummaryCompleted.current
    ) return undefined;

    oneMinuteSummaryDwellTimer.current = setTimeout(async () => {
      oneMinuteSummaryDwellTimer.current = null;
      if (!isReaderActive.current || !oneMinuteSummaryOpen || oneMinuteSummaryCompleted.current) return;
      oneMinuteSummaryCompleted.current = true;
      await markStoryReadIfNeeded('one_minute_summary');
      const activeStory = localStory || story;
      if (activeStory?.story_id && !isStoryCompleted(activeStory.story_id)) {
        await markStoryCompleted(activeStory.story_id);
      }
      trackEvent(ANALYTICS_EVENTS.ONE_MINUTE_SUMMARY_COMPLETED, {
        storyId: activeStory?.story_id,
        lang: localLang,
        source: 'story_detail',
        contentLength: oneMinuteSummary.length,
        dwellMs: ONE_MINUTE_SUMMARY_DWELL_MS,
      });
      releasePendingBadge();
    }, ONE_MINUTE_SUMMARY_DWELL_MS);

    return cancelOneMinuteSummaryDwell;
  }, [
    cancelOneMinuteSummaryDwell,
    isPremium,
    isStoryCompleted,
    localLang,
    localStory,
    markStoryCompleted,
    markStoryReadIfNeeded,
    oneMinuteSummary,
    oneMinuteSummaryOpen,
    readerIsActive,
    releasePendingBadge,
    story,
  ]);

  // Listen is enabled only when a recorded narration exists in R2 for this story + language.
  const audioStoryId = (localStory || story)?.story_id;
  const [storyAudioAvailable, setStoryAudioAvailable] = useState(false);
  React.useEffect(() => {
    let cancelled = false;
    setStoryAudioAvailable(false);
    getStoryAudioUrl(audioStoryId, localLang).then((url) => {
      if (!cancelled) setStoryAudioAvailable(Boolean(url));
    });
    return () => { cancelled = true; };
  }, [audioStoryId, localLang]);

  const isNarrationPaused = !isSpeaking && Boolean(storyAudioPlayerRef.current);
  const listenLabelKey = isSpeaking
    ? 'readerPause'
    : isNarrationPaused
      ? 'readerResume'
      : storyAudioAvailable ? 'readerListen' : 'readerListenUnavailable';

  const toggleSpeech = async () => {
    // The cap counts listening time only: paused time is not deducted.
    const startNarrationCap = (ms = NARRATION_MAX_MS) => {
      clearNarrationCap();
      narrationCapRemainingRef.current = ms;
      narrationCapStartedAtRef.current = Date.now();
      narrationCapTimerRef.current = setTimeout(stopStoryNarration, ms);
    };

    // Resume from where playback paused (in-app button or lock screen).
    if (!isSpeaking && storyAudioPlayerRef.current) {
      storyAudioPlayerRef.current.play();
      setIsSpeaking(true);
      return;
    }

    if (isSpeaking) {
      storyAudioPlayerRef.current?.pause();
      setIsSpeaking(false);
      return;
    }

    if (!storyAudioAvailable) return;

    if (!canStartNarration({ isPremium, used: isPremium ? 0 : await getFreeNarrationsUsed() })) {
      navigation.navigate('Paywall', { reason: 'narration_limit', source: 'story_detail_listen' });
      return;
    }

    // Fetch again at play time: the cached presigned URL may be close to expiry.
    const storyAudioUrl = await getStoryAudioUrl(audioStoryId, localLang);
    if (!storyAudioUrl) {
      setStoryAudioAvailable(false);
      return;
    }
    if (!isPremium) await recordFreeNarration();

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        // Required for the OS to tie the lock screen controls to this player.
        interruptionMode: 'doNotMix',
      });

      const player = createAudioPlayer({ uri: storyAudioUrl }, { updateInterval: 250 });
      storyAudioPlayerRef.current = player;
      player.setActiveForLockScreen(true, {
        title: displayTitle,
        artist: t('brandText', localLang),
      });
      setIsSpeaking(true);
      speechStartedAt.current = Date.now();

      let playbackBegan = false;
      storyAudioSubscriptionRef.current = player.addListener('playbackStatusUpdate', (status) => {
        if (storyAudioPlayerRef.current !== player) return;

        // Keep the in-app button in sync when playback is paused from the lock
        // screen. The early updates before play() takes effect are ignored, so
        // a not-yet-started player is never reported as paused.
        if (!status.didJustFinish) {
          if (status.playing) playbackBegan = true;
          if (playbackBegan) {
            setIsSpeaking(status.playing);
            if (!status.playing && narrationCapTimerRef.current) {
              const elapsed = Date.now() - narrationCapStartedAtRef.current;
              const remaining = Math.max(narrationCapRemainingRef.current - elapsed, 0);
              clearNarrationCap();
              narrationCapRemainingRef.current = remaining;
            } else if (status.playing && !narrationCapTimerRef.current && narrationCapRemainingRef.current > 0) {
              startNarrationCap(narrationCapRemainingRef.current);
            }
          }
          return;
        }

        releaseStoryAudioPlayer();
        setIsSpeaking(false);
        markStoryReadIfNeeded('audio');
        speechStartedAt.current = null;
      });

      player.setPlaybackRate(narrationRateRef.current);
      player.play();
      startNarrationCap();
    } catch (error) {
      releaseStoryAudioPlayer();
      setIsSpeaking(false);
      speechStartedAt.current = null;
      console.warn('[story] narration playback failed:', error?.message);
    }
  };

  // Opened from the home "Dinle" button: start narration once the screen settles.
  const toggleSpeechRef = React.useRef(toggleSpeech);
  toggleSpeechRef.current = toggleSpeech;
  const autoPlayedRef = React.useRef(false);
  React.useEffect(() => {
    // Wait until the narration lookup confirms a recording exists.
    if (!route.params?.autoPlayAudio || !storyAudioAvailable) return undefined;
    const timer = setTimeout(() => {
      if (autoPlayedRef.current) return;
      autoPlayedRef.current = true;
      toggleSpeechRef.current();
    }, 700);
    return () => clearTimeout(timer);
  }, [route.params?.autoPlayAudio, storyAudioAvailable]);

  const buildStoryTextSharePayload = () => {
    const cleanBody = toPlainText(displayBody, { headings: storySectionHeadings });
    const sourceParts = [displaySourceBook, localStory?.author].filter(Boolean).join(' — ');
    const sourceLine = sourceParts ? `\n\n${t('share_source', localLang)}${sourceParts}` : '';
    return `${displayTitle}\n\n${cleanBody}${sourceLine}\n\n${getShareUrl(localLang, { storyId: story?.story_id })}`.trim();
  };

  const shareStoryAsText = async () => {
    setBadgePresentationBlocked('story_text_share', true);
    try {
      const result = await Share.share({
        title: displayTitle || t('brandText', localLang),
        message: buildStoryTextSharePayload(),
      });
      const wasDismissed = Share.dismissedAction && result?.action === Share.dismissedAction;
      if (!wasDismissed) {
        reportConfirmedShare(story?.story_id);
        await incrementShareCount?.();
        trackEvent(ANALYTICS_EVENTS.STORY_SHARED, {
          source: 'story_detail_header',
          shareType: 'text',
          storyId: story?.story_id,
          lang: localLang,
        });
      }
    } catch (error) {
      if (!/cancel|dismiss/i.test(error?.message || '')) {
        console.warn('Metin paylasimi basarisiz:', error?.message);
        Alert.alert(t('alert_error', localLang), t('alert_share_error', localLang));
      }
    } finally {
      setTimeout(() => setBadgePresentationBlocked('story_text_share', false), 450);
    }
  };

  const handleLike = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    toggleFavorite(story.story_id);
  };

  const handleReadLater = () => {
    toggleReadLater(story.story_id);
  };

  const goToNextStory = () => {
    if (!stories?.length) return;
    const currentIndex = stories.findIndex(s => s.story_id === story.story_id);
    const nextIndex = (currentIndex + 1) % stories.length;
    navigation.replace('StoryDetail', { story: stories[nextIndex] });
  };

  const handleNext = () => {
    if (!isPremium) {
      trackEvent(ANALYTICS_EVENTS.FREE_LIMIT_TO_PAYWALL, {
        source: 'story_detail_next',
        storyId: story?.story_id,
        lang,
      });
      handleNextWithAd();
      return;
    }
    goToNextStory();
  };

  // --- Share card theme configs ---
  // Illustrated themes only — drawings live in components/ShareCardArt.js
  const SHARE_THEMES = [
    { id: 'petrol', art: 'petrol', label: t('themePetrolNight', lang), bg: ['#123533', '#1F5F5B'], text: '#F7F3EC', accent: '#E9A94B', sub: '#B9D4CF' },
    { id: 'notebook', art: 'paper', label: t('themeNotebook', lang), bg: ['#FFFDF9', '#EDE7DD'], text: '#24211E', accent: '#1F5F5B', sub: '#6B625A' },
    { id: 'dawn', art: 'dawn', label: t('themeDawn', lang), bg: ['#14263D', '#2F4A63'], text: '#F7F3EC', accent: '#F0C170', sub: '#C9D4E2' },
  ];

  const currentTheme = SHARE_THEMES.find(th => th.id === shareTheme) || SHARE_THEMES[0];

  const extractContent = (markerStr) => {
    if (!displayBody) return '';
    const parts = extractShareParts(displayBody);
    if (markerStr === '##') return parts.quote;
    if (markerStr === '$$') return parts.lesson;
    if (markerStr === '&&') return parts.reflection;
    return '';
  };

  const getShareText = (type) => {
    if (shareTextOverride && shareContent.length === 1 && shareContent[0] === type) {
      return shareTextOverride;
    }

    if (type === 'quote') {
      const ext = extractContent('##');
      return ext || displayQuote || displayBody.substring(0, 150) + '...';
    }
    if (type === 'lesson') {
      const ext = extractContent('$$');
      return ext || displayLesson || t('keyTakeaway', localLang);
    }
    if (type === 'reflection') {
      const ext = extractContent('&&');
      return ext || t('share_realize', localLang);
    }
    if (type === 'hook') {
      return displayHook;
    }
    return '';
  };

  const getCTAByLang = () => {
    if (localLang === 'en') {
      return [
        'Save this and tag a friend who needs this today.',
        'Follow Albor for daily actionable wisdom.',
        'Try this insight today and share your result.',
      ];
    }
    if (localLang === 'es') {
      return [
        'Guarda esto y etiqueta a alguien que lo necesite hoy.',
        'Sigue a Albor para sabiduria diaria accionable.',
        'Prueba esta idea hoy y comparte tu resultado.',
      ];
    }
    if (localLang === 'de') {
      return [
        'Speichere das und markiere jemanden, der das heute braucht.',
        'Folge Albor fur tagliche, umsetzbare Impulse.',
        'Teste diese Erkenntnis heute und teile dein Ergebnis.',
      ];
    }
    return [
      'Bunu kaydet ve bugun ihtiyaci olan birini etiketle.',
      'Her gun uygulanabilir bilgelik icin Albor\'u takip et.',
      'Bu fikri bugun dene, sonucunu paylas.',
    ];
  };

  const buildHashtags = () => {
    const catHashtag = displayCat.replace(/[^\p{L}\p{N}]/gu, '');
    const generalHashtags = localLang === 'en'
      ? '#Albor #DailyInspiration #BookWisdom #Mindset'
      : localLang === 'es'
        ? '#Albor #InspiracionDiaria #Sabiduria #Mentalidad'
        : localLang === 'de'
          ? '#Albor #TaeglicheInspiration #Buchimpulse #Mindset'
          : '#Albor #gununilhami #kitapbilgeligi #farkindalik';

    return `#${catHashtag} ${generalHashtags}`;
  };

  const buildSharePayload = () => {
    const selectedTexts = shareContent
      .map(type => {
        const text = getShareText(type);
        if (!text) return '';
        if (type === 'lesson') return `${t('share_key_takeaway', localLang)}\n${text}`;
        if (type === 'reflection') return `${t('share_reflect', localLang)}\n${text}`;
        if (type === 'hook') return `🎬 Hook\n${text}`;
        return text;
      })
      .filter(Boolean)
      .join('\n\n');

    const ctas = getCTAByLang();
    const primaryCta = ctas[0];
    const secondaryCta = ctas[1];
    const actionCta = ctas[2];
    const hashtags = buildHashtags();

    const caption = `${displayTitle}\n\n${selectedTexts}\n\n${primaryCta}\n${hashtags}`;

    const reelScript = `${displayTitle}\n\n` +
      `1) ${t('reel_label_hook', localLang)}: ${displayHook || getShareText('quote')}\n` +
      `2) ${t('reel_label_main', localLang)}: ${getShareText('lesson') || getShareText('quote')}\n` +
      `3) ${t('reel_label_question', localLang)}: ${getShareText('reflection') || t('share_realize', localLang)}\n` +
      `4) ${t('reel_label_cta', localLang)}: ${secondaryCta}\n` +
      `5) ${t('reel_label_bonus', localLang)}: ${actionCta}`;

    return { caption, reelScript };
  };

  const onShare = async () => {
    if (isCapturing || isSavingCarousel) return;
    setIsCapturing(true);
    try {
      // 1. Capture the off-screen card as PNG
      const uri = await captureRef(viewShotRef, {
        format: 'png',
        quality: 1,
      });

      // 2. Construct the text to be included as caption
      const { caption, reelScript } = buildSharePayload();
      const clipboardPayload = shareFormat === 'reel'
        ? `${caption}\n\n----- ${t('reel_script_divider', localLang)} -----\n${reelScript}`
        : caption;

      // 3. Copy caption to clipboard so user can paste it on Instagram
      try {
        await Clipboard.setStringAsync(clipboardPayload);
        Alert.alert(
          t('share_copied_title', localLang),
          t(shareFormat === 'reel' ? 'share_copied_body' : 'share_copied_body_story', localLang),
          [{ text: t('alert_ok', localLang), style: "default" }]
        );
      } catch (err) {
        console.warn("Clipboard copy failed", err);
      }

      // 4. Open native share sheet with the image
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: `${displayTitle} — ${t('brandText', lang)}`,
        });
        incrementShareCount();
        trackEvent(ANALYTICS_EVENTS.STORY_SHARED, {
          source: 'story_detail',
          storyId: story?.story_id,
          shareFormat,
          shareContent,
          lang: localLang,
        });
      } else {
        Alert.alert(
          t('alert_error', lang),
          t('alert_share_unavailable', lang),
        );
      }
    } catch (error) {
      console.error('Paylaşım hatası:', error);
      Alert.alert(
        t('alert_error', lang),
        t('alert_share_error', lang),
      );
    } finally {
      setIsCapturing(false);
    }
  };

  // Canonical carousel order so frames always read hook → quote → lesson → reflection
  const CAROUSEL_ORDER = ['hook', 'lesson', 'quote', 'reflection'];
  const getCarouselFrames = () =>
    [...shareContent].sort((a, b) => CAROUSEL_ORDER.indexOf(a) - CAROUSEL_ORDER.indexOf(b));

  // Save each selected message as its own card to the gallery → Instagram carousel
  const onSaveCarousel = async () => {
    if (isCapturing || isSavingCarousel) return;
    setIsSavingCarousel(true);
    try {
      // expo-media-library has no web native module. Loading it only for native
      // gallery saves keeps the Story screen available in the web preview too.
      if (Platform.OS === 'web') {
        Alert.alert(t('alert_error', lang), t('alert_share_unavailable', lang));
        return;
      }
      const MediaLibrary = require('expo-media-library');

      // 1. Ask only for write access (least intrusive)
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) {
        Alert.alert(
          t('alert_error', lang),
          t('alert_media_permission', localLang),
          [{ text: t('alert_ok', localLang), style: 'default' }]
        );
        return;
      }

      // 2. Capture each frame in canonical order and save to gallery
      const frames = getCarouselFrames();
      let saved = 0;
      for (const type of frames) {
        const ref = carouselRefs.current[type];
        if (!ref) continue;
        const uri = await captureRef(ref, { format: 'png', quality: 1 });
        await MediaLibrary.Asset.create(uri);
        saved += 1;
      }

      // 3. Copy caption so the user can paste it on the carousel post
      try {
        const { caption } = buildSharePayload();
        await Clipboard.setStringAsync(caption);
      } catch (err) {
        console.warn('Clipboard copy failed', err);
      }

      // 4. Tell the user how to assemble the carousel in Instagram
      Alert.alert(
        t('carousel_saved_title', localLang),
        `${saved} ${t('carousel_saved_body', localLang)}`,
        [{ text: t('alert_ok', localLang), style: 'default' }]
      );

      incrementShareCount();
      trackEvent(ANALYTICS_EVENTS.STORY_SHARED, {
        source: 'story_detail_carousel',
        storyId: story?.story_id,
        shareFormat,
        shareContent: frames,
        frameCount: saved,
        lang: localLang,
      });
    } catch (error) {
      console.error('Carousel kaydetme hatası:', error);
      Alert.alert(t('alert_error', lang), t('alert_share_error', lang));
    } finally {
      setIsSavingCarousel(false);
    }
  };

  const titleEnterStyle = {
    opacity: titleEnterAnim,
    transform: [
      {
        translateY: titleEnterAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
      {
        scale: titleEnterAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.97, 1],
        }),
      },
    ],
  };

  const styles = StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background
    },
    adGateOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 999,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: colors.modalOverlay,
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: colors.modalSurface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      paddingBottom: Math.max(insets.bottom, 20),
      maxHeight: '92%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    modalTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 20,
      color: colors.text,
    },
    modalSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: colors.textSecondary,
      marginBottom: 16,
    },
    // --- Content type pills ---
    contentPillsRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 14,
    },
    contentPill: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.backgroundDark,
      borderWidth: 1,
      borderColor: colors.border,
    },
    contentPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    contentPillText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.textSecondary,
    },
    contentPillTextActive: {
      color: colors.onPrimary,
    },
    // --- Theme swatches ---
    themeToggle: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },
    themeSwatch: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    themeSwatchActive: {
      borderColor: colors.primary,
    },
    // --- Format toggle ---
    formatRow: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16,
    },
    formatBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      alignItems: 'center',
      backgroundColor: colors.backgroundDark,
      borderWidth: 1,
      borderColor: colors.border,
    },
    formatBtnActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryContainer,
    },
    formatBtnText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.textSecondary,
    },
    formatBtnTextActive: {
      color: colors.primaryText,
    },
    reelBadge: {
      marginTop: 3,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 6,
      backgroundColor: colors.primaryContainer,
    },
    reelBadgeText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 9,
      color: colors.primaryText,
      letterSpacing: 0.3,
    },
    // --- Buttons ---
    btnPrimary: {
      borderRadius: layout.radius.button,
      height: layout.heights.buttonPrimary,
      justifyContent: 'center',
      alignItems: 'center',
      width: '100%',
    },
    btnPrimaryGradient: {
      borderRadius: layout.radius.button,
      height: layout.heights.buttonPrimary,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    btnPrimaryText: {
      fontFamily: 'Inter_500Medium',
      color: colors.onPrimary,
      fontSize: typography.sizes.ui + 1
    },
    carouselBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 10,
      height: layout.heights.buttonPrimary,
      borderRadius: layout.radius.button,
      borderWidth: 1.5,
      borderColor: colors.border || 'rgba(0,0,0,0.12)',
      backgroundColor: 'transparent',
    },
    carouselBtnText: {
      fontFamily: 'Inter_500Medium',
      color: colors.text,
      fontSize: typography.sizes.ui,
    },
    // --- Share card (capture target) ---
    shareCardWrapper: {
      alignSelf: 'center',
      marginBottom: 14,
      borderRadius: 12,
      overflow: 'hidden',
      // shadow
      shadowColor: '#000',
      shadowOpacity: 0.3,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 10,
    },
    detailHeader: {
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: layout.padding.horizontal,
      paddingTop: 6,
      paddingBottom: 8,
    },
    toolbarGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexShrink: 1,
    },
    toolbarListen: {
      paddingHorizontal: 12,
    },
    toolbarButtonDisabled: {
      opacity: 0.4,
    },
    toolbarListenText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.text,
    },
    toolbarAa: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 17,
      color: colors.text,
    },
    readTrack: {
      height: 3,
      marginHorizontal: layout.padding.horizontal,
      borderRadius: 2,
      backgroundColor: colors.surfaceContainerHigh,
      overflow: 'hidden',
    },
    readFill: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: colors.primary,
    },
    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    categoryBadge: {
      width: 28,
      height: 28,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: categoryTheme.backgroundColor,
    },
    categoryBadgeLarge: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: categoryTheme.backgroundColor,
    },
    categoryBadgeImage: {
      width: '88%',
      height: '88%',
    },
    categoryName: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13,
    },
    headerPillLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.backgroundDark,
      paddingHorizontal: 10,
      minHeight: 44,
      borderRadius: 22,
    },
    backBtn: {
      fontFamily: 'Inter_500Medium',
      fontSize: 14,
      color: colors.text,
      marginLeft: 4,
    },
    storyHero: {
      paddingHorizontal: layout.padding.horizontal,
      paddingTop: 18,
      paddingBottom: 12,
    },
    summaryChip: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: 22,
      backgroundColor: colors.primaryContainer,
      marginBottom: 8,
      maxWidth: '100%',
    },
    summaryChipText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.primaryText,
      flexShrink: 1,
    },
    endMark: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 24,
      marginHorizontal: layout.padding.horizontal,
    },
    endMarkLine: {
      flex: 1,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    sources: {
      marginTop: 24,
    },
    sourceLink: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      lineHeight: 22,
      color: colors.textSecondary,
      textDecorationLine: 'underline',
    },
    moreOverlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.4)',
    },
    moreSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingTop: 8,
      paddingHorizontal: layout.padding.horizontal,
    },
    moreRow: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    moreRowText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 16,
      color: colors.text,
    },
    toolbarButton: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: 8,
      borderRadius: 22,
      backgroundColor: colors.cardBackground,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 16,
      backgroundColor: isDark ? colors.backgroundDark : colors.surfaceContainerHigh,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 4,
    },
    badgeText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.textSecondary,
    },
    detailTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 30,
      color: colors.text,
      lineHeight: 35,
      marginBottom: 10,
    },
    metaItem: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: colors.textSecondary,
    },
    detailBody: {
      fontFamily: 'Inter_400Regular',
      color: colors.text,
      marginBottom: 16,
    },
    quoteBox: {
      borderLeftWidth: 4,
      borderLeftColor: colors.quoteHighlight,
      backgroundColor: isDark ? colors.backgroundDark : `${colors.quoteHighlight}1A`,
      padding: 16,
      paddingLeft: 20,
      marginVertical: 12,
      borderRadius: 4,
    },
    quoteText: {
      fontFamily: 'Inter_500Medium',
      fontSize: typography.sizes.body + 1,
      color: colors.text,
      lineHeight: 28
    },
    // ── Rich reading format (F7+) ──
    takeawayCard: {
      borderWidth: 1,
      borderRadius: 14,
      padding: 16,
      marginVertical: 14,
    },
    takeawayLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 8,
    },
    takeawayLabel: {
      fontFamily: 'Inter_700Bold',
      fontSize: 11,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    takeawayText: {
      fontFamily: 'Inter_600SemiBold',
      color: colors.text,
    },
    takeawaySaveButton: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 14,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderWidth: 1,
      borderRadius: 10,
    },
    takeawaySaveText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
    },
    reflectionBox: {
      borderWidth: 1,
      borderStyle: 'dashed',
      borderRadius: 14,
      padding: 16,
      marginTop: 4,
      marginBottom: 18,
    },
    reflectionLabel: {
      fontFamily: 'Inter_700Bold',
      fontSize: 11,
      letterSpacing: 1.2,
    },
    reflectionText: {
      fontFamily: 'Inter_500Medium',
      color: colors.text,
      fontStyle: 'italic',
    },
    contrastRow: {
      flexDirection: 'row',
      gap: 10,
      marginVertical: 12,
    },
    contrastCol: {
      flex: 1,
      borderRadius: 12,
      padding: 12,
    },
    contrastLabel: {
      fontFamily: 'Inter_700Bold',
      fontSize: 10,
      letterSpacing: 1,
      color: colors.textSecondary,
      marginBottom: 6,
    },
    contrastText: {
      fontFamily: 'Inter_500Medium',
      fontSize: typography.sizes.body - 1,
      lineHeight: (typography.sizes.body - 1) * 1.45,
    },
    premiumSeparator: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 12,
    },
    separatorLine: {
      height: 1,
      backgroundColor: colors.border,
      flex: 1,
    },
    separatorIcon: {
      marginHorizontal: 16,
      color: colors.primaryText,
      fontSize: 16,
    },
    lessonBox: {
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      borderTopLeftRadius: 4,
      borderBottomLeftRadius: 4,
      borderLeftWidth: 5,
      borderLeftColor: colors.primary,
    },
    lessonLabel: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.text,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
      marginBottom: 8
    },
    lessonText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 15,
      color: colors.text,
      lineHeight: 24
    },
    reflectionBox: {
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 2,
    },
    reflectionLabel: {
      fontFamily: 'Inter_500Medium',
      fontSize: 11,
      color: colors.text,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
    },
    btnSecondaryShare: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 12,
      height: 48,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent'
    },
    btnSecondaryShareText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 15,
      color: colors.text
    },
    sourceSection: {
      marginTop: 20,
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    sourceLabel: {
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      color: colors.textSecondary,
    },
    bookTitle: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 15,
      color: colors.text,
      marginTop: 1,
    },
    linkBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    linkBtnText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 13,
      color: colors.text,
      marginLeft: 6,
    },
  });

  // --- Helper: Render the share card (identical in both preview & capture) ---
  // Cards stay concise so the thought is readable in a social preview; the
  // full text still goes into the copied caption.
  const getCardText = (type) => {
    const text = String(getShareText(type) || '').replace(/\s+/g, ' ').trim();
    if (text.length <= 280) return text;
    const boundary = text.lastIndexOf(' ', 279);
    return `${text.slice(0, boundary > 0 ? boundary : 279).trimEnd()}…`;
  };
  const shareCardProps = (contentTypes = shareContent) => ({
    theme: currentTheme,
    format: shareFormat,
    contentTypes,
    getText: getCardText,
    title: displayTitle,
    sourceBook: displaySourceBook,
    lang: localLang,
    shareLabel: getShareLabel(localLang),
  });
  const renderShareCard = (contentTypes = shareContent) => (
    <ShareCardCanvas {...shareCardProps(contentTypes)} />
  );

  const handleReaderLayout = (event) => {
    scrollViewportHeight.current = event.nativeEvent.layout.height;
    readerViewport.set(event.nativeEvent.layout.height);
    evaluateShortStoryReadState();
  };
  const handleReaderContentSize = (contentWidth, contentHeight) => {
    scrollContentHeight.current = contentHeight;
    // The scrolling reader reopens a half-read story at its saved place; the
    // card reader does the same through its `initialCard`.
    if (!placeRestored.current && parsedBody.format !== 'p1' && savedPlace?.progress > 0 && !isStoryCompleted(story?.story_id)) {
      const scrollable = contentHeight - scrollViewportHeight.current;
      if (scrollViewportHeight.current > 0 && scrollable > 0) {
        placeRestored.current = true;
        lastProgressReport.current = savedPlace.progress;
        readerScrollRef.current?.scrollTo({ y: savedPlace.progress * scrollable, animated: false });
      }
    }
    readerContentHeight.set(contentHeight);
    evaluateShortStoryReadState();
  };
  const handleReaderScroll = (event) => {
    if (!hasReachedBottom.current) {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      // Report reading progress in 10% steps for Library's
      // "Kaldığın yerden" row (cleared once the read completes).
      const scrollable = contentSize.height - layoutMeasurement.height;
      if (scrollable > 0 && story?.story_id && updateStoryProgress) {
        const ratio = Math.min(1, Math.max(0, contentOffset.y / scrollable));
        if (ratio >= 0.1 && ratio - lastProgressReport.current >= 0.1) {
          lastProgressReport.current = ratio;
          updateStoryProgress(story.story_id, ratio, parsedBody.format === 'p1' ? readerCard.current : null);
        }
      }
      if (hasReachedReadingCompletion({
        contentOffsetY: contentOffset.y,
        contentHeight: contentSize.height,
        viewportHeight: layoutMeasurement.height,
      })) {
        hasReachedBottom.current = true;
        markStoryReadIfNeeded();
        // Completion now triggered by navigating to UseInConversation
        releasePendingBadge();
      }
    }
  };
  // First press records the completion once; the button then leads home.
  const handleFinishStory = async () => {
    if (storyFinished) {
      navigation.navigate('MainTabs', { screen: 'HomeTab' });
      return;
    }
    if (isFinishingStory.current) return;
    isFinishingStory.current = true;
    await markStoryReadIfNeeded();
    releasePendingBadge();
    setStoryFinished(true);
  };

  const summaryAction = oneMinuteSummary ? (
    <TouchableOpacity onPress={handleOneMinuteSummaryPress} accessibilityRole="button" accessibilityLabel={t('oneMinuteSummaryCta', localLang)} accessibilityHint={t(isPremium ? 'oneMinuteSummarySubtitle' : 'readerSummaryLocked', localLang)} style={styles.summaryChip}>
      <Ionicons name="time-outline" size={16} color={colors.primaryText} />
      <Text style={styles.summaryChipText}>{t('oneMinuteSummaryCta', localLang)}</Text>
      {!isPremium ? <Ionicons name="lock-closed-outline" size={14} color={colors.dawnText} /> : null}
    </TouchableOpacity>
  ) : null;
  const sourceLinks = localStory.sources?.length > 0 && (
    <View style={styles.sources}>
      <Text style={styles.contrastLabel}>{t('sourcesLabel', localLang).toLocaleUpperCase(localLang)}</Text>
      {localStory.sources
        .map((url) => ({ url, host: url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] }))
        .filter((s, i, all) => all.findIndex((o) => o.host === s.host) === i)
        .slice(0, 3)
        .map(({ url, host }, idx) => (
          <TouchableOpacity key={url} onPress={() => Linking.openURL(url).catch(() => {})} accessibilityRole="link">
            <Text style={styles.sourceLink} numberOfLines={1}>{`${idx + 1}. ${host}`}</Text>
          </TouchableOpacity>
        ))}
    </View>
  );
  const renderLessonFooter = FEATURE_FLAGS.careerPathV1 ? (seg) => (seg.index !== 1 ? null : (
    <TouchableOpacity
      style={[styles.takeawaySaveButton, { borderColor: categoryTheme.borderColor, backgroundColor: isTakeawaySaved ? `${categoryTheme.accent}18` : colors.background }]}
      onPress={saveTakeaway}
      disabled={isTakeawaySaved}
      accessibilityRole="button"
      accessibilityState={{ disabled: isTakeawaySaved }}
      accessibilityLabel={t(isTakeawaySaved ? 'career.takeaway.saved' : 'career.takeaway.save', lang)}
    >
      <Ionicons name={isTakeawaySaved ? 'checkmark-circle' : 'bookmark-outline'} size={16} color={categoryTheme.accent} />
      <Text style={[styles.takeawaySaveText, { color: categoryTheme.textAccent }]}>
        {t(isTakeawaySaved ? 'career.takeaway.saved' : 'career.takeaway.save', lang)}
      </Text>
    </TouchableOpacity>
  )) : undefined;

  return (
    <>
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, parsedBody.format === 'p1' && { backgroundColor: DAILY_PALETTE[isDark ? 'dark' : 'light'].page }]}>
        {/* ===== SHARE MODAL ===== */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={shareModalVisible}
          onRequestClose={closeShareModal}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('createCard', lang)}</Text>
                <TouchableOpacity onPress={closeShareModal}>
                  <Ionicons name="close" size={22} color={colors.text} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalSub}>{t('shareOnInstagram', lang)}</Text>

              <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1, marginBottom: 16 }}>
                {/* Card Preview (visible to user exactly as captured) */}
                <ShareCardPreview
                  previewWidth={width - 80}
                  style={styles.shareCardWrapper}
                  {...shareCardProps()}
                />

                {/* Content type pills */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contentPillsRow}>
                  {[
                    { id: 'quote', label: t('quote_label', lang), icon: 'chatbox-ellipses-outline' },
                    { id: 'lesson', label: t('lesson_pill', lang), icon: 'bulb-outline' },
                    { id: 'reflection', label: t('reflect_pill', lang), icon: 'help-circle-outline' },
                    ...(displayHook ? [{ id: 'hook', label: '🎬 Hook', icon: 'videocam-outline' }] : []),
                  ].map(ct => (
                    <TouchableOpacity
                      key={ct.id}
                      style={[styles.contentPill, shareContent.includes(ct.id) && styles.contentPillActive]}
                      onPress={() => {
                        if (shareFormat === 'story' || shareFormat === 'reel') {
                          setShareContent(prev => {
                            if (prev.includes(ct.id)) {
                              return prev.length > 1 ? prev.filter(id => id !== ct.id) : prev;
                            }
                            return [...prev, ct.id];
                          });
                        } else {
                          setShareContent([ct.id]);
                        }
                      }}
                    >
                      <Text style={[styles.contentPillText, shareContent.includes(ct.id) && styles.contentPillTextActive]}>
                        {ct.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Theme swatches */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.themeToggle}>
                  {SHARE_THEMES.map(th => (
                    <TouchableOpacity
                      key={th.id}
                      onPress={() => setShareTheme(th.id)}
                    >
                      <LinearGradient
                        colors={th.bg}
                        style={[styles.themeSwatch, shareTheme === th.id && styles.themeSwatchActive]}
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Format selector */}
                <View style={styles.formatRow}>
                  <TouchableOpacity
                    style={[styles.formatBtn, shareFormat === 'post' && styles.formatBtnActive]}
                    onPress={() => {
                      setShareFormat('post');
                      if (shareContent.length > 1) {
                        setShareContent([shareContent[0]]);
                      }
                    }}
                  >
                    <Text style={[styles.formatBtnText, shareFormat === 'post' && styles.formatBtnTextActive]}>{t('format_post', lang)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.formatBtn, shareFormat === 'story' && styles.formatBtnActive]}
                    onPress={() => setShareFormat('story')}
                  >
                    <Text style={[styles.formatBtnText, shareFormat === 'story' && styles.formatBtnTextActive]}>{t('format_story', lang)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.formatBtn, shareFormat === 'reel' && styles.formatBtnActive]}
                    onPress={() => setShareFormat('reel')}
                  >
                    <Text style={[styles.formatBtnText, shareFormat === 'reel' && styles.formatBtnTextActive]}>{t('format_reel', lang)}</Text>
                    <View style={styles.reelBadge}>
                      <Text style={styles.reelBadgeText}>{t('reel_badge', lang)}</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </ScrollView>

              {/* Share button */}
              <TouchableOpacity onPress={onShare} disabled={isCapturing || isSavingCarousel} activeOpacity={0.85}>
                <LinearGradient
                  colors={[colors.ctaGradientStart, colors.ctaGradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.btnPrimaryGradient, (isCapturing || isSavingCarousel) && { opacity: 0.7 }]}
                >
                  <View style={[styles.btnPrimary, { flexDirection: 'row', gap: 10 }]}>
                    {isCapturing && <ActivityIndicator size="small" color={colors.onPrimary} />}
                    <Text style={styles.btnPrimaryText}>{t('saveAndShare', lang)}</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Carousel button — saves each message as its own frame to the gallery */}
              {shareContent.length > 1 && (
                <TouchableOpacity
                  onPress={onSaveCarousel}
                  disabled={isCapturing || isSavingCarousel}
                  activeOpacity={0.85}
                  style={[styles.carouselBtn, (isCapturing || isSavingCarousel) && { opacity: 0.6 }]}
                >
                  {isSavingCarousel
                    ? <ActivityIndicator size="small" color={colors.text} />
                    : <Ionicons name="images-outline" size={20} color={colors.text} />}
                  <Text style={styles.carouselBtnText}>
                    {t('saveCarousel', lang)} ({shareContent.length})
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>

        {/* ===== OFF-SCREEN CAPTURE TARGET ===== */}
        <View style={{ position: 'absolute', left: -9999, top: -9999 }} pointerEvents="none">
          <View ref={viewShotRef} collapsable={false}>
            {renderShareCard()}
          </View>
        </View>

        {/* ===== OFF-SCREEN CAROUSEL FRAMES (one card per message) ===== */}
        <View style={{ position: 'absolute', left: -9999, top: -9999 }} pointerEvents="none">
          {shareContent.map(type => (
            <View
              key={`frame-${type}`}
              ref={el => { carouselRefs.current[type] = el; }}
              collapsable={false}
            >
              {renderShareCard([type])}
            </View>
          ))}
        </View>

        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />

        {parsedBody.format === 'p1' ? (
          <CardReader
            key={`${story.story_id}:${localLang}`}
            story={story}
            title={displayTitle}
            segments={parsedBody.segments}
            meta={[displayCat, `${story.min} ${t('minLabel', localLang)}`, displaySourceBook ? displaySourceBook.split(' — ')[0].trim() : '', story.author].filter(Boolean).join(' · ')}
            collection={storyCollection}
            lang={localLang}
            fontSize={fontSize}
            lineSpacing={lineSpacing}
            categoryTheme={categoryTheme}
            listen={{
              playing: isSpeaking,
              disabled: !storyAudioAvailable && !isSpeaking,
              label: t(listenLabelKey, localLang),
              onPress: toggleSpeech,
            }}
            menuActive={liked || savedForLater}
            onOpenMenu={() => setReaderMoreOpen(true)}
            onClose={() => navigation.goBack()}
            summaryAction={summaryAction}
            sources={sourceLinks}
            renderLessonFooter={renderLessonFooter}
            onConversation={() => openConversation({ completeStory: false })}
            onFinish={handleFinishStory}
            finished={storyFinished}
            onScroll={handleReaderScroll}
            onViewportLayout={handleReaderLayout}
            onContentSizeChange={handleReaderContentSize}
            initialCard={savedPlace?.chapter && !isStoryCompleted(story?.story_id) ? savedPlace.chapter - 1 : null}
            onCardChange={handleCardChange}
          />
        ) : (
        <>
        <View style={styles.detailHeader}>
          <TouchableOpacity style={styles.toolbarButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel={t('backBtn', lang)}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.toolbarGroup}>
            <TouchableOpacity
              style={[styles.toolbarButton, styles.toolbarListen, !storyAudioAvailable && !isSpeaking && styles.toolbarButtonDisabled]}
              onPress={toggleSpeech}
              disabled={!storyAudioAvailable && !isSpeaking}
              accessibilityRole="button"
              accessibilityState={{ disabled: !storyAudioAvailable && !isSpeaking }}
              accessibilityLabel={t(listenLabelKey, localLang)}
            >
              <Ionicons name={isSpeaking ? 'pause' : 'play'} size={16} color={colors.text} />
              <Text style={styles.toolbarListenText}>{t(listenLabelKey === 'readerListenUnavailable' ? 'readerListen' : listenLabelKey, localLang)}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolbarButton} onPress={() => setReaderSettingsOpen(true)} accessibilityRole="button" accessibilityLabel={t('readerSettings', localLang)}>
              <Text style={styles.toolbarAa}>Aa</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolbarButton} onPress={() => setReaderMoreOpen(true)} accessibilityRole="button" accessibilityLabel={t('readerMore', localLang)}>
              <Ionicons name="ellipsis-horizontal" size={20} color={liked || savedForLater ? colors.primaryText : colors.text} />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.readTrack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Reanimated.View style={[styles.readFill, readProgressStyle]} />
        </View>

        <Reanimated.ScrollView
          ref={readerScrollRef}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 100 }}
          showsVerticalScrollIndicator={false}
          onLayout={handleReaderLayout}
          onContentSizeChange={handleReaderContentSize}
          onScroll={handleReaderScroll}
          scrollEventThrottle={16}
        >
          <View style={styles.storyHero}>
            <View style={styles.categoryRow}>
              <Text style={[styles.categoryName, { color: categoryTheme.textAccent, textTransform: 'uppercase', letterSpacing: 1 }]}>{toUpperFor(displayCat, lang)}</Text>
              {storyCollection ? (
                <Ionicons
                  name={storyCollection.icon}
                  size={15}
                  color={categoryTheme.textAccent}
                  accessibilityLabel={t(storyCollection.label, localLang)}
                />
              ) : null}
            </View>
            <Animated.Text style={[styles.detailTitle, titleEnterStyle]}>{displayTitle}</Animated.Text>
            <Text style={styles.metaItem}>
              {[`${story.min} ${t('minLabel', localLang)}`, displaySourceBook ? displaySourceBook.split(' — ')[0].trim() : '', story.author].filter(Boolean).join(' · ')}
            </Text>
          </View>

          <View style={{ paddingHorizontal: layout.padding.horizontal }}>
            {summaryAction}

            {(() => {
              // Rich reading format is opt-in per story version (F7+ or C series).
              // Older stories (1/2/F5/F6) keep the legacy behaviour where the
              // lesson/reflection markers are stripped from the reading flow.
              const storyVersionKey = String(story?.version || '').trim().toUpperCase();
              const fverMatch = /^F(\d+)$/.exec(storyVersionKey);
              const cverMatch = /^C(\d+)$/.exec(storyVersionKey);
              // 'OH' = yeni üretim (rich) formatı: $$, &&, ~~ görünür kartlar olarak render edilir.
              const richFormat = (!!fverMatch && Number(fverMatch[1]) >= 7) || !!cverMatch || storyVersionKey === 'OH' || storyVersionKey === 'OPUS55-2';

              const segments = parsedBody.segments;

              return segments.map((seg, idx) => {
                if (seg.type === 'text') {
                  const trimmedText = seg.content.trim().replace(/\n{2,}/g, '\n\n');
                  if (!trimmedText) return null;
                  return (
                    <Text
                      key={idx}
                      style={[styles.detailBody, { fontSize, lineHeight: Math.round(fontSize * lineSpacing) }]}
                    >
                      {trimmedText}
                    </Text>
                  );
                }

                if (seg.type === 'highlight') {
                  return (
                    <View key={idx} style={[
                      styles.quoteBox,
                      {
                        borderLeftColor: categoryTheme.borderColor,
                        backgroundColor: categoryTheme.backgroundColor,
                      },
                    ]}>
                      <Text style={[styles.quoteText, { fontSize: fontSize + 2, lineHeight: (fontSize + 2) * lineSpacing }]}>
                        "{seg.content}"
                      </Text>
                    </View>
                  );
                }

                // Legacy stories: lesson/reflection stay hidden in the reading flow.
                if (!richFormat && (seg.type === 'lesson' || seg.type === 'reflection')) {
                  return null;
                }

                // Rich format (F7+): the lesson becomes a visible takeaway card.
                if (seg.type === 'lesson') {
                  return (
                    <View key={idx} style={[styles.takeawayCard, {
                      backgroundColor: categoryTheme.backgroundColor,
                      borderColor: categoryTheme.borderColor,
                    }]}>
                      <View style={styles.takeawayLabelRow}>
                        <Ionicons name="bulb-outline" size={15} color={categoryTheme.accent} />
                        <Text style={[styles.takeawayLabel, { color: categoryTheme.textAccent }]}>
                          {toUpperFor(t('takeawayLabel', lang), lang)}
                        </Text>
                      </View>
                      <Text style={[styles.takeawayText, { fontSize: fontSize + 1, lineHeight: (fontSize + 1) * lineSpacing }]}>
                        {seg.content}
                      </Text>
                      {FEATURE_FLAGS.careerPathV1 ? (
                        <TouchableOpacity
                          style={[styles.takeawaySaveButton, { borderColor: categoryTheme.borderColor, backgroundColor: isTakeawaySaved ? `${categoryTheme.accent}18` : colors.background }]}
                          onPress={saveTakeaway}
                          disabled={isTakeawaySaved}
                          accessibilityRole="button"
                          accessibilityState={{ disabled: isTakeawaySaved }}
                          accessibilityLabel={t(isTakeawaySaved ? 'career.takeaway.saved' : 'career.takeaway.save', lang)}
                        >
                          <Ionicons name={isTakeawaySaved ? 'checkmark-circle' : 'bookmark-outline'} size={16} color={categoryTheme.accent} />
                          <Text style={[styles.takeawaySaveText, { color: categoryTheme.textAccent }]}>
                            {t(isTakeawaySaved ? 'career.takeaway.saved' : 'career.takeaway.save', lang)}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  );
                }

                // Rich format (F7+): the reflection question becomes a tappable prompt.
                if (seg.type === 'reflection') {
                  return (
                    <View
                      key={idx}
                      style={[styles.reflectionBox, { borderColor: categoryTheme.borderColor }]}
                    >
                      <View style={styles.takeawayLabelRow}>
                        <Ionicons name="chatbubble-ellipses-outline" size={15} color={categoryTheme.borderColor} />
                        <Text style={[styles.reflectionLabel, { color: categoryTheme.textAccent }]}>
                          {toUpperFor(t('reflectionLabel', lang), lang)}
                        </Text>
                      </View>
                      <Text style={[styles.reflectionText, { fontSize: fontSize + 1, lineHeight: (fontSize + 1) * lineSpacing }]}>
                        {seg.content}
                      </Text>
                    </View>
                  );
                }

                // Rich format (F7+): "~~before :: after~~" renders as a two-column contrast.
                if (seg.type === 'contrast') {
                  if (!richFormat) return null;
                  const parts = seg.content.split('::').map(s => s.trim());
                  if (parts.length < 2) return null;
                  return (
                    <View key={idx} style={styles.contrastRow}>
                      <View style={[styles.contrastCol, { backgroundColor: isDark ? colors.backgroundDark : `${colors.border}55` }]}>
                        <Text style={styles.contrastLabel}>{t('contrastBeforeLabel', lang)}</Text>
                        <Text style={[styles.contrastText, { color: colors.textSecondary }]}>{parts[0]}</Text>
                      </View>
                      <View style={[styles.contrastCol, { backgroundColor: categoryTheme.backgroundColor, borderColor: categoryTheme.borderColor, borderWidth: 1 }]}>
                        <Text style={[styles.contrastLabel, { color: categoryTheme.textAccent }]}>{t('contrastAfterLabel', lang)}</Text>
                        <Text style={[styles.contrastText, { color: colors.text }]}>{parts[1]}</Text>
                      </View>
                    </View>
                  );
                }

                return null;
              });
            })()}
          </View>
          <View style={styles.endMark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={styles.endMarkLine} />
            <Ionicons name="checkmark-circle-outline" size={20} color={categoryTheme.accent} />
            <View style={styles.endMarkLine} />
          </View>
          <View style={{ paddingHorizontal: layout.padding.horizontal, paddingTop: 8 }}>
            <ReaderActions onConversation={openConversation} lang={localLang} />
          </View>
          <View style={{ paddingHorizontal: layout.padding.horizontal }}>{sourceLinks}</View>
        </Reanimated.ScrollView>
        </>
        )}

        <Modal visible={readerMoreOpen} transparent animationType="fade" onRequestClose={() => setReaderMoreOpen(false)}>
          <View style={styles.moreOverlay}>
            <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setReaderMoreOpen(false)} accessibilityRole="button" accessibilityLabel={t('career.close', localLang)} />
            <View style={[styles.moreSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
              <TouchableOpacity style={styles.moreRow} onPress={() => { setReaderMoreOpen(false); setReaderSettingsOpen(true); }} accessibilityRole="button">
                <Ionicons name="text-outline" size={22} color={colors.text} />
                <Text style={styles.moreRowText}>{t('readerSettings', localLang)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.moreRow} onPress={() => { setReaderMoreOpen(false); setTimeout(shareStoryAsText, 250); }} accessibilityRole="button">
                <Ionicons name="share-social-outline" size={22} color={colors.text} />
                <Text style={styles.moreRowText}>{t('shareBtn', localLang)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.moreRow} onPress={() => { handleReadLater(); setReaderMoreOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: savedForLater }}>
                <Ionicons name={savedForLater ? 'bookmark' : 'bookmark-outline'} size={22} color={savedForLater ? colors.primaryText : colors.text} />
                <Text style={styles.moreRowText}>{t('storyReadLater', localLang)}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.moreRow} onPress={() => { handleLike(); setReaderMoreOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: liked }}>
                <Ionicons name={liked ? 'heart' : 'heart-outline'} size={22} color={liked ? colors.dawn : colors.text} />
                <Text style={styles.moreRowText}>{t('readerFavorite', localLang)}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        <ReaderPanels
          settingsVisible={readerSettingsOpen}
          onCloseSettings={() => setReaderSettingsOpen(false)}
          summaryVisible={oneMinuteSummaryOpen && isPremium}
          onCloseSummary={handleReadFullStory}
          summary={oneMinuteSummary}
          title={displayTitle}
          fontSize={fontSize}
          setFontSize={setFontSize}
          lineSpacing={lineSpacing}
          setLineSpacing={setLineSpacing}
          themePreference={themePreference}
          setThemePreference={setThemePreference}
          lang={localLang}
        />
      </SafeAreaView>

      <AdOrPremiumSheet
        visible={adSheet}
        onClose={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_next', choice: 'dismiss' });
          setAdUnavailable(false);
          setAdSheet(false);
        }}
        onDismiss={flushPendingRewarded}
        onWatchAd={handleWatchAdNext}
        onGoPremium={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_next', choice: 'premium' });
          setAdSheet(false);
          navigation.navigate('Paywall', { reason: 'free_limit_reached', source: 'story_detail_next' });
        }}
        adUnavailable={adUnavailable}
        isAdLoading={isAdLoading}
        lang={lang}
      />

      {/* Visual card gate — free users unlock by ad or go Premium */}
      <AdOrPremiumSheet
        visible={cardGate}
        onClose={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_card', choice: 'dismiss' });
          setCardAdUnavailable(false);
          setCardGate(false);
        }}
        onDismiss={flushPendingRewarded}
        onWatchAd={handleWatchAdForCard}
        onGoPremium={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: 'story_detail_card', choice: 'premium' });
          setCardGate(false);
          navigation.navigate('Paywall', { reason: 'image_card', source: 'story_detail_card' });
        }}
        title={t('cardGateTitle', lang)}
        subtitle={t('cardGateSubtitle', lang)}
        adHint={t('limitWatchAdHintCard', lang)}
        adUnavailable={cardAdUnavailable}
        isAdLoading={cardAdLoading}
        lang={lang}
      />

      {/* Cover the story until the interstitial is shown (or fails) */}
      {storyAdGate && (
        <View style={styles.adGateOverlay} pointerEvents="auto">
          <ActivityIndicator size="large" color={colors.primaryText} />
        </View>
      )}
    </>
  );
};

export default StoryDetailScreen;
