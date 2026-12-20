import React, { useState, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  StatusBar, Platform, Animated, Modal, TextInput, Image, ImageBackground, useWindowDimensions, FlatList, ActivityIndicator, AppState
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { useCareerPath } from '../context/CareerPathContext';
import { FEATURE_FLAGS } from '../config/featureFlags';
import { resolveCareerActionDestination } from '../utils/careerNavigation';
import { getCareerPathIconName } from '../utils/careerProgress';
import { buildHomePath } from '../utils/homePath';
import { buildHomeSections, orderHomeStories } from '../utils/homeSections';
import { toLocalDay } from '../utils/localDate';
import { ONBOARDING_SAMPLE_KEY } from './OnboardingScreen';
import { REMINDER_OFFER_KEY } from './ReadingReminderScreen';
import { getSelectedCategories } from '../db/db';
import StoryCard from '../components/cards/StoryCard';
import NativeAdCard from '../components/cards/NativeAdCard';
import useNativeAdsEnabled from '../hooks/useNativeAdsEnabled';
import { insertAdSlots, isAdSlot } from '../utils/adSlots';
import CategoryPill from '../components/CategoryPill';
import AdOrPremiumSheet from '../components/AdOrPremiumSheet';
import DawnGlow from '../components/DawnGlow';
import Albi from '../components/Albi';
import HomeDaily from '../components/home/HomeDaily';
import useDailyStoryPin from '../hooks/useDailyStoryPin';
import {
  STORY_CARD_STATES, buildDailyHome, getStoryCardState, pickDiscoveryStory, pinWithDaily, pinWithDiscovery,
  pinWithPrevious, remainingMinutes, resolveDailyStoryId,
} from '../utils/dailyHome';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line } from 'react-native-svg';
import { t, getGreeting } from '../locales/i18n';
import { toUpperFor } from '../utils/locale';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import { getStoryCollectionId, DEFAULT_STORY_COLLECTIONS } from '../constants/storyCollections';
import { getCategoryImage, getCategoryTheme, getCategoryBanner, getBadgeBanner, getCategoryPillImage } from '../utils/categoryImages';
import { getStoryImage } from '../utils/storyImages';
import { shouldShowAd, loadRewarded, showRewarded } from '../utils/ads';
import BadgeIcon, { BADGE_MAP } from '../components/BadgeIcon';
import { readableTextOn, colors as brandColors } from '../theme/theme';

// Ink colours for text placed on light category/badge artwork (light mode only).
const NEUTRAL_INK = brandColors.light.text;
const NEUTRAL_INK_SOFT = brandColors.light.textSecondary;

const FIRST_SESSION_PROMPT_KEY = '@albor_first_session_prompt';
const PERSONALIZED_MODULE_SNOOZE_KEY = '@albor_personalized_module_snooze_until';
const PROFILE_INFO_PROMPT_SEEN_KEY = '@albor_profile_info_prompt_seen';

const MODULE_TYPES = {
  CONTINUE: 'continue',
  PICKED: 'picked',
  FALLBACK: 'fallback',
};

const HomeLoadingState = ({ colors, layout, isDark }) => {
  const cardBg = isDark ? colors.cardBackground : colors.surfaceContainerLowest;
  const lineBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
  const softLineBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)';
  const shimmer = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(shimmer, { toValue: 1, duration: 720, useNativeDriver: true }),
      Animated.timing(shimmer, { toValue: 0.5, duration: 720, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [shimmer]);

  return (
    <Animated.View style={{
      marginHorizontal: layout.padding.horizontal,
      marginTop: 18,
      marginBottom: 14,
      padding: 18,
      borderRadius: layout.radius.card,
      backgroundColor: cardBg,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 260,
      justifyContent: 'space-between',
      opacity: shimmer,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
        }}>
          <Ionicons name="book-outline" size={21} color={colors.primaryText} />
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <View style={{ width: '62%', height: 14, borderRadius: 999, backgroundColor: lineBg }} />
          <View style={{ width: '82%', height: 10, borderRadius: 999, backgroundColor: softLineBg }} />
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={{ height: 96, borderRadius: 16, backgroundColor: lineBg }} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, height: 82, borderRadius: 14, backgroundColor: softLineBg }} />
          <View style={{ flex: 1, height: 82, borderRadius: 14, backgroundColor: softLineBg }} />
        </View>
      </View>
    </Animated.View>
  );
};

const normalizeSearchValue = (value = '') =>
  String(value || '').toLocaleLowerCase('tr-TR').trim();

const storyMatchesSearch = (story, query) => {
  const normalizedQuery = normalizeSearchValue(query);
  if (!normalizedQuery) return true;

  const searchable = [
    story?.title,
    story?.body,
    story?.quote,
    story?.lesson,
    story?.source_book,
    story?.cat,
    story?.cat_display,
    story?.parent_cat,
    story?.parent_cat_raw,
  ].map(normalizeSearchValue).join(' ');

  return searchable.includes(normalizedQuery);
};

const toPascalCase = (value = '') => {
  const normalized = String(value || '').trim();
  if (!normalized) return '';

  return normalized
    .split(/\s+/)
    .map((part) => {
      const lower = part.toLocaleLowerCase('tr-TR');
      return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
    })
    .join(' ');
};

// Blend two hex colours. t=0 → a, t=1 → b. Used to deepen badge gradients for
// dark mode so they sit in the charcoal palette and clear text contrast.
const mixHex = (a, b, t) => {
  const parse = (h) => {
    let x = String(h || '').replace('#', '');
    if (x.length === 3) x = x.split('').map((c) => c + c).join('');
    if (x.length !== 6) return [0, 0, 0];
    return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const m = (u, v) => Math.round(u + (v - u) * t);
  const hx = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${hx(m(r1, r2))}${hx(m(g1, g2))}${hx(m(b1, b2))}`;
};

const getBadgeColors = (badgeId, isDark) => {
  const meta = BADGE_MAP[badgeId];
  const base = meta?.colors
    ? { start: meta.colors[0], end: meta.colors[1] }
    : { start: isDark ? '#444444' : '#666666', end: isDark ? '#222222' : '#444444' };
  if (isDark) {
    // Light-mode badge gradients run bright→dark, so the card's single text
    // colour (derived from the lighter stop) fails WCAG AA over the dark
    // bottom-right where the progress counter sits. Deepen both stops toward the
    // dark canvas (#131311): the fill stays in the "Nocturnal Bibliophile"
    // palette, keeps the badge hue, and lets cream/white text clear contrast
    // across the whole gradient. The vibrant BadgeIcon glyph is unchanged.
    return {
      start: mixHex(base.start, '#131311', 0.6),
      end: mixHex(base.end, '#131311', 0.74),
      text: '#F2E9D8',
    };
  }
  return { start: base.start, end: base.end, text: '#FFFFFF' };
};

// Relative luminance (WCAG) for a hex colour — used to pick which gradient
// stop a card's on-fill text colour should be derived from. Same formula the
// primary action card uses for its own contrast derivation.
const relLum = (hex) => {
  if (typeof hex !== 'string' || hex[0] !== '#') return 1;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return 1;
  const ch = (s) => {
    const v = parseInt(s, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(h.slice(0, 2)) + 0.7152 * ch(h.slice(2, 4)) + 0.0722 * ch(h.slice(4, 6));
};

// Per-card text-contrast derivation for the badge carousel (and its "See all"
// card). Never hardcode white/black text on a filled gold or accent surface —
// always derive it from the fill via readableTextOn(), same rule the single
// badge card used to apply once for the whole card, now computed per card.
const getBadgeCardTextColors = (startColor, endColor, useBannerImage, accentColor) => {
  const fillRef = relLum(startColor) >= relLum(endColor) ? startColor : endColor;
  const onFill = readableTextOn(fillRef);
  const isDarkText = onFill === '#1A1A1A';
  const onFillSoft = isDarkText ? 'rgba(26,26,26,0.72)' : 'rgba(255,255,255,0.85)';
  const onFillFaint = isDarkText ? 'rgba(26,26,26,0.6)' : 'rgba(255,255,255,0.8)';

  return {
    isDarkText,
    titleColor: useBannerImage ? NEUTRAL_INK : onFill,
    eyebrowColor: useBannerImage ? accentColor : onFillSoft,
    subColor: useBannerImage ? NEUTRAL_INK_SOFT : onFillSoft,
    progressColor: useBannerImage ? accentColor : onFillFaint,
    progressTrackBg: useBannerImage ? 'rgba(0,0,0,0.08)' : (isDarkText ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.2)'),
  };
};

/** Circular daily progress ring shown in the home header */
const DailyProgressRing = ({ done, total, size = 42, colors, isDark, onPress }) => {
  const sw = 3;
  const pct = total > 0 ? Math.min(done / total, 1) : 0;
  const isDone = done >= total && total > 0;
  const inner = size - sw * 2;
  // Two-half clip trick: right half covers first 180┬░, left half covers next 180┬░
  const rightDeg = Math.min(pct * 360, 180) - 90;
  const leftDeg = (pct * 360 > 180 ? pct * 360 - 180 : 0) - 90;
  const trackColor = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)';
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={{ width: size, height: size }}>
      {/* background track */}
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: sw, borderColor: trackColor }} />
      {/* right half progress (0 ÔåÆ 180┬░) */}
      {pct > 0 && (
        <View style={{ position: 'absolute', width: size / 2, height: size, left: size / 2, overflow: 'hidden' }}>
          <View style={{
            position: 'absolute', left: -(size / 2), width: size, height: size,
            borderRadius: size / 2, borderWidth: sw, borderColor: colors.primary,
            transform: [{ rotate: `${rightDeg}deg` }],
          }} />
        </View>
      )}
      {/* left half progress (180┬░ ÔåÆ 360┬░) */}
      {pct > 0.5 && (
        <View style={{ position: 'absolute', width: size / 2, height: size, left: 0, overflow: 'hidden' }}>
          <View style={{
            position: 'absolute', left: 0, width: size, height: size,
            borderRadius: size / 2, borderWidth: sw, borderColor: colors.primary,
            transform: [{ rotate: `${leftDeg}deg` }],
          }} />
        </View>
      )}
      {/* inner hole with label */}
      <View style={{
        position: 'absolute', top: sw, left: sw,
        width: inner, height: inner, borderRadius: inner / 2,
        backgroundColor: colors.background,
        alignItems: 'center', justifyContent: 'center',
      }}>
        {isDone
          ? <Ionicons name="checkmark" size={inner * 0.52} color={colors.primaryText} />
          : <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: size * 0.19, color: colors.text, textAlign: 'center', lineHeight: size * 0.22 }}>{`${done}\n${total}`}</Text>
        }
      </View>
    </TouchableOpacity>
  );
};

// Brand motif: sun rising over the hero card (logo language). Decorative only.
const HeroSun = ({ color }) => (
  <Svg
    width={168}
    height={130}
    viewBox="0 0 168 130"
    pointerEvents="none"
    style={{ position: 'absolute', right: -34, top: -30, transform: [{ scaleY: -1 }] }}
  >
    <Circle cx={96} cy={104} r={84} fill={color} opacity={0.08} />
    <Circle cx={96} cy={104} r={62} fill={color} opacity={0.14} />
    <Circle cx={96} cy={104} r={40} fill={color} opacity={0.95} />
    <Line x1={96} y1={40} x2={96} y2={22} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={60} y1={52} x2={50} y2={40} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={132} y1={52} x2={142} y2={40} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={40} y1={78} x2={24} y2={72} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={152} y1={78} x2={168} y2={72} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
  </Svg>
);

const FEATURED_CARD_WIDTH = 216;
const DATE_LOCALES = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', de: 'de-DE' };

const EMPTY_BADGE_PROGRESS = Object.freeze({ total: 0, earned: 0, completionRatio: 0, nextCandidates: [] });

const HomeScreen = ({ navigation }) => {
  const { colors, typography, layout, isDark, lang, setLang, selectedCategories, setSelectedCategories } = useTheme();
  const { isPremium, isOnboarded, inProgressStories, history, readCountsByStory, totalReads, todayReadsCount, streak, categoryStats, favorites, preferences, userProfile, updateUserProfile, isStoryCompleted, markStoryCompleted, openBadgeModal, freeDailyQuota, freeQuotaRemaining, isStoryUnlockedToday, canOpenStoryFree, consumeFreeRead, isFavorite, toggleFavorite, variantUsage, removeVariantUsage, isStorySavedForLater, toggleReadLater, favoriteCollections } = useUserData();
  const { stories, storiesLoading, categories, parentCategories, errorMsg, isOffline, refreshStories } = useStories();
  const { career, careerEvents, requestConditions } = useCareerPath();
  const insets = useSafeAreaInsets();
  const { width: viewportWidth } = useWindowDimensions();
  // Stories are normally loaded behind the launch screen, so Home starts ready.
  const [loading, setLoading] = useState(storiesLoading);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [feedList, setFeedList] = useState('all'); // which list the bottom feed shows
  // Home opens on the story-of-the-day design (HomeDaily).
  const showHorizonHome = true;
  const [visibleCount, setVisibleCount] = useState(11);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [badgeCardIndex, setBadgeCardIndex] = useState(0);
  const [showFirstSessionPrompt, setShowFirstSessionPrompt] = useState(false);
  const [isPersonalizedModuleDismissed, setIsPersonalizedModuleDismissed] = useState(false);
  const [isPersonalizedModuleSnoozed, setIsPersonalizedModuleSnoozed] = useState(false);
  const [showProfilePrompt, setShowProfilePrompt] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [dailyClickedIds, setDailyClickedIds] = useState(new Set());
  const [isDailyPanelCollapsed, setIsDailyPanelCollapsed] = useState(false);
  const [isFeaturedCollapsed, setIsFeaturedCollapsed] = useState(false);
  const featuredAutoCollapsedRef = useRef(false);
  const isFetchingRef = useRef(false);  // ref to avoid stale closure
  const visibleCountRef = useRef(11);   // ref to read latest value in callbacks
  const badgeScrollRef = useRef(null);
  const categoryScrollRef = useRef(null);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const hasTrackedPersonalizedFeedRef = useRef(false);
  const trackedModuleShownKeyRef = useRef(null);
  const screenWidth = viewportWidth;
  const isTablet = screenWidth >= 768;
  const isSmallPhone = screenWidth < 380;
  const brandLogoSize = isTablet ? 32 : isSmallPhone ? 24 : 26;
  const sectionHeadingFontSize = 22;
  const readyTitleFontSize = 20;
  const featuredCardColumns = isTablet ? 3.1 : isSmallPhone ? 2.05 : 2.25;
  const featuredCardGap = 12;
  const featuredCardWidth = (screenWidth - (layout.padding.horizontal * 2) - featuredCardGap) / featuredCardColumns;
  // Badge carousel: card is ~88% of screen width so the next card's edge
  // peeks in; height is fixed so swiping never jumps the vertical ScrollView.
  const badgeCardGap = 12;
  const badgeCardWidth = Math.round(screenWidth * 0.88);
  const badgeCardHeight = 200;

  useEffect(() => {
    if (isFetchingMore) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(flipAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(flipAnim, { toValue: 0, duration: 300, useNativeDriver: true })
        ])
      ).start();
    } else {
      flipAnim.stopAnimation();
      flipAnim.setValue(0);
    }
  }, [isFetchingMore]);

  const spin = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg']
  });

  // Keep the browse filters aligned with selected parent categories.
  const visibleCategoriesList = React.useMemo(() => {
    const filteredParents = selectedCategories?.length
      ? parentCategories.filter((parent) => selectedCategories.includes(Number(parent.id)))
      : parentCategories;
    return [
      { key: 'all', label: t('Tümü', lang), rawName: 'Tümü' },
      ...filteredParents.map((p) => ({ key: Number(p.id), label: p.name, rawName: p.raw_name })),
    ];
  }, [parentCategories, selectedCategories, lang]);

  useEffect(() => {
    if (activeFilter !== 'all' && !visibleCategoriesList.some((item) => item.key === activeFilter)) {
      setActiveFilter('all');
    }
  }, [visibleCategoriesList, activeFilter]);

  // Scroll to active category when filter changes
  useEffect(() => {
    const activeIndex = visibleCategoriesList.findIndex((item) => item.key === activeFilter);
    if (activeIndex !== -1 && categoryScrollRef.current) {
      categoryScrollRef.current.scrollToIndex({ 
        index: activeIndex, 
        animated: true, 
        viewPosition: 0.5 
      });
    }
  }, [activeFilter, visibleCategoriesList]);

  // Language strings
  const greeting = getGreeting(lang);
  const todayDateLabel = new Date().toLocaleDateString(DATE_LOCALES[lang] || 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const greetingFirstName = userProfile?.displayName ? String(userProfile.displayName).trim().split(/\s+/)[0] : '';
  const greetingName = greetingFirstName ? `${greeting}, ${greetingFirstName}` : greeting;
  const categoriesLabel = t('categoriesLabel', lang);
  const todayLabel = t('todayLabel', lang);
  const allStoriesLabel = t('home_all_stories', lang);
  const forYouLabel = t('home_for_you', lang);
  const personalizedTarget = preferences?.time?.dailyStoryTarget || 3;
  const moduleStoryCount = Math.min(3, Math.max(1, personalizedTarget));
  const personalizedMinutes = preferences?.time?.minutes || 9;
  const forYouSubtitle = t('home_for_you_sub', lang)
    .replace('{{stories}}', String(personalizedTarget))
    .replace('{{minutes}}', String(personalizedMinutes));
  const firstSessionTitle = t('home_first_session_title', lang)
    .replace('{{stories}}', String(personalizedTarget));
  const firstSessionBody = t('home_first_session_sub', lang)
    .replace('{{stories}}', String(personalizedTarget))
    .replace('{{minutes}}', String(personalizedMinutes));
  const firstSessionIntro = t('home_first_session_intro', lang);
  const firstSessionRecoLabel = t('home_first_session_reco_label', lang);
  const firstSessionMiniSummaryLabel = t('home_first_session_summary_label', lang);
  const startQuicklyCta = t('home_start_quickly_cta', lang);
  const todayRecommendationCta = t('home_today_recommendation_cta', lang);
  const continueCta = t('home_continue_cta', lang);

  const checkIfRead = (id) => (history || []).some((readId) => String(readId) === String(id));

  // Achievement thresholds are evaluated only in features/achievements; the
  // legacy badge carousel no longer computes its own progress.
  const badgeProgressInfo = EMPTY_BADGE_PROGRESS;

  // Badge carousel data: first 3 next-closest candidates + a trailing
  // "See all" card (max 4 cards total).
  const badgeCarouselItems = React.useMemo(() => {
    if (FEATURE_FLAGS.careerPathV1) return [];
    const items = badgeProgressInfo.nextCandidates.slice(0, 3).map((badge) => ({
      type: 'badge',
      key: `badge-${badge.id}`,
      badge,
    }));
    items.push({ type: 'seeAll', key: 'badge-see-all' });
    return items;
  }, [badgeProgressInfo.nextCandidates]);

  // Tracks the active dot live while dragging (not just once momentum ends)
  // so the indicator keeps up with the swipe instead of lagging until the
  // card settles. scrollEventThrottle={16} (~60fps) makes onScroll cheap
  // enough to drive this; the functional setState form compares against the
  // latest committed index so a frame that lands on the same card is a no-op
  // (no redundant re-render every frame).
  const handleBadgeScroll = ({ nativeEvent }) => {
    const offsetX = nativeEvent?.contentOffset?.x || 0;
    const index = Math.round(offsetX / (badgeCardWidth + badgeCardGap));
    const clampedIndex = Math.max(0, Math.min(index, badgeCarouselItems.length - 1));
    setBadgeCardIndex((prev) => (prev === clampedIndex ? prev : clampedIndex));
  };

  const handleLoadMore = (nativeEvent) => {
    const paddingToBottom = 200;
    const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
    const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;
    if (isCloseToBottom && !isFetchingRef.current && visibleCountRef.current < remainingStories.length) {
      isFetchingRef.current = true;
      setIsFetchingMore(true);
      setTimeout(() => {
        const next = visibleCountRef.current + 10;
        visibleCountRef.current = next;
        setVisibleCount(next);
        isFetchingRef.current = false;
        setIsFetchingMore(false);
      }, 1000);
    }
  };

  useEffect(() => {
    if (!storiesLoading) {
      const timer = setTimeout(() => setLoading(false), 400);
      return () => clearTimeout(timer);
    }
  }, [storiesLoading]);

  // Ask profile info once on first app use if user profile is incomplete.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const hasSeenPrompt = await AsyncStorage.getItem(PROFILE_INFO_PROMPT_SEEN_KEY);
        const hasName = Boolean(userProfile?.displayName);
        // Only the name is asked now (the e-mail field was removed), so a
        // missing e-mail must not keep re-opening the prompt.
        if (!active || hasSeenPrompt === 'true' || hasName) return;
        setProfileNameInput(userProfile?.displayName || '');
        setShowProfilePrompt(true);
      } catch {
        // no-op
      }
    })();

    return () => {
      active = false;
    };
  }, [userProfile?.displayName]);

  const saveProfilePrompt = async () => {
    await updateUserProfile({ displayName: profileNameInput.trim() || null });
    await AsyncStorage.setItem(PROFILE_INFO_PROMPT_SEEN_KEY, 'true');
    setShowProfilePrompt(false);
  };

  const skipProfilePrompt = async () => {
    await AsyncStorage.setItem(PROFILE_INFO_PROMPT_SEEN_KEY, 'true');
    setShowProfilePrompt(false);
  };

  // Refresh on focus to load latest selected categories from DB if changed elsewhere
  useFocusEffect(
    React.useCallback(() => {
      let isActive = true;
      const todayKey = new Date().toISOString().split('T')[0];
      const DAILY_PANEL_KEY = `@albor_daily_panel_${todayKey}`;
      const FEATURED_PANEL_KEY = `@albor_featured_panel_${todayKey}`;

      Promise.all([
        getSelectedCategories().catch(() => null),
        AsyncStorage.getItem(FIRST_SESSION_PROMPT_KEY).catch(() => null),
        AsyncStorage.getItem(PERSONALIZED_MODULE_SNOOZE_KEY).catch(() => null),
        AsyncStorage.getItem(DAILY_PANEL_KEY).catch(() => null),
        AsyncStorage.getItem(FEATURED_PANEL_KEY).catch(() => null),
      ]).then(([list, promptFlag, moduleSnoozeUntil, dailyPanelData, featuredPanelData]) => {
        if (!isActive) return;

        if (Array.isArray(list)) {
          setSelectedCategories(list);
        }

        setShowFirstSessionPrompt(promptFlag === 'true');

        const today = new Date().toISOString().split('T')[0];
        setIsPersonalizedModuleDismissed(false);
        setIsPersonalizedModuleSnoozed(Boolean(moduleSnoozeUntil && moduleSnoozeUntil >= today));

        if (dailyPanelData) {
          try {
            const parsed = JSON.parse(dailyPanelData);
            setDailyClickedIds(new Set((parsed.clickedIds || []).map(String)));
            setIsDailyPanelCollapsed(Boolean(parsed.collapsed));
          } catch {
            // ignore
          }
        } else {
          setDailyClickedIds(new Set());
          setIsDailyPanelCollapsed(false);
        }

        if (featuredPanelData) {
          try {
            const parsed = JSON.parse(featuredPanelData);
            setIsFeaturedCollapsed(Boolean(parsed.collapsed));
            featuredAutoCollapsedRef.current = Boolean(parsed.auto);
          } catch {
            // ignore
          }
        } else {
          setIsFeaturedCollapsed(false);
          featuredAutoCollapsedRef.current = false;
        }
      });

      return () => {
        isActive = false;
      };
    }, [])
  );
  
  // Bugünü al (dinamik)
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Profilde seçilen içerik sürümünü ve yayın tarihini uygula.
  const selectedStoryCollections = preferences?.storyCollections?.length
    ? preferences.storyCollections
    : DEFAULT_STORY_COLLECTIONS;
  const collectionStories = (stories || []).filter((story) => {
    const collectionId = getStoryCollectionId(story.version);
    return !collectionId || selectedStoryCollections.includes(collectionId);
  });
  // Supabase decides which stories are active; never let a stale collection
  // preference hide all of them.
  const versionStories = collectionStories.length ? collectionStories : (stories || []);
  // publishDate may be a full date string ("2018-01-01") or just a year integer (2018 from Supabase).
  // Normalize to a 4-digit year string for safe comparison.
  const publishedStories = versionStories.filter(s => {
    const pd = s.publishDate;
    if (pd == null) return true;
    const yearStr = String(pd).slice(0, 4); // "2018-01-01" → "2018", 2018 → "2018"
    return yearStr <= todayStr.slice(0, 4);
  });

  // Keep the story flow and category pills aligned with selected interests.
  let prefFiltered = publishedStories;
  if (selectedCategories?.length) {
    prefFiltered = publishedStories.filter((story) => selectedCategories.includes(Number(story.parent_cat_id)));
    if (prefFiltered.length === 0) prefFiltered = publishedStories;
  }

  // 3. UI Filter: Ekranda tıklanan ebeveyn kategoriye göre filtreleme
  const isSearchActive = searchQuery.trim().length > 0;
  const categoryFiltered = isSearchActive || activeFilter === 'all'
    ? prefFiltered
    : prefFiltered.filter((s) => Number(s.parent_cat_id) === Number(activeFilter));
  const searchFiltered = isSearchActive
    ? categoryFiltered.filter((story) => storyMatchesSearch(story, searchQuery))
    : categoryFiltered;

  // Viral puanı yüksek hikâyeler önce, eşit puanda yeni hikâyeler önce görünsün.
  const sortedStories = [...searchFiltered].sort(
    (a, b) =>
      Number(b.viral_score || 0) - Number(a.viral_score || 0) ||
      Number(b.story_id) - Number(a.story_id)
  );

  const personalizedModule = React.useMemo(() => {
    const storyById = new Map(sortedStories.map((s) => [String(s.story_id), s]));
    const continueStory = (history || [])
      .map((id) => storyById.get(String(id)))
      .find(Boolean) || null;

    const recentStories = (history || [])
      .slice(0, 7)
      .map((id) => storyById.get(String(id)))
      .filter(Boolean);

    const categoryScoreMap = recentStories.reduce((acc, item) => {
      const cat = Number(item?.parent_cat_id);
      if (!cat) return acc;
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});

    const dominantCategory = Object.entries(categoryScoreMap)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const pickedStories = dominantCategory
      ? sortedStories.filter((s) => Number(s.parent_cat_id) === Number(dominantCategory)).slice(0, moduleStoryCount)
      : [];

    const topReadMinutes = Number(sortedStories[0]?.min || sortedStories[0]?.possible_read_minutes || 1);

    if (continueStory && Number(continueStory.min || continueStory.possible_read_minutes || 1) === topReadMinutes) {
      const merged = [
        continueStory,
        ...sortedStories.filter((s) => String(s.story_id) !== String(continueStory.story_id)),
      ].slice(0, moduleStoryCount);

      return {
        type: MODULE_TYPES.CONTINUE,
        stories: merged,
        continueStory,
        dominantCategory,
        dataFields: ['history[0]', 'history[0..6]', 'story.parent_cat', 'preferences.time.dailyStoryTarget'],
      };
    }

    if (pickedStories.length > 0 && Number(pickedStories[0].min || pickedStories[0].possible_read_minutes || 1) === topReadMinutes) {
      return {
        type: MODULE_TYPES.PICKED,
        stories: pickedStories,
        continueStory: null,
        dominantCategory,
        dataFields: ['history[0..6]', 'story.parent_cat', 'preferences.time.dailyStoryTarget'],
      };
    }

    return {
      type: MODULE_TYPES.FALLBACK,
      stories: sortedStories.slice(0, moduleStoryCount),
      continueStory: null,
      dominantCategory: null,
      dataFields: ['sortedStories', 'preferences.time.dailyStoryTarget'],
    };
  }, [sortedStories, history, moduleStoryCount]);

  const personalizedStories = personalizedModule.stories;
  const personalizedStoryIds = new Set(personalizedStories.map((story) => story.story_id));

  // Count actually-read stories today from DB directly
  const doneCount = Math.min(todayReadsCount || 0, personalizedTarget);

  // "Kaldığın yerden": the most recently started, unfinished story. It is
  // independent of the category filter and the daily plan.
  const resumeItem = React.useMemo(() => {
    const entries = Array.isArray(inProgressStories) ? inProgressStories : [];
    for (const entry of entries) {
      const story = (stories || []).find((st) => String(st.story_id) === String(entry.id));
      if (story && !(history || []).some((h) => String(h) === String(story.story_id))) {
        return { story, percent: Math.max(1, Math.min(99, Math.round((entry.progress || 0) * 100))) };
      }
    }
    return null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inProgressStories, stories, history]);
  const careerHomeEnabled = FEATURE_FLAGS.careerPathV1 && Boolean(career);
  const historySet = React.useMemo(() => new Set((history || []).map(id => String(id))), [history]);

  const remainingStories = isSearchActive
    ? sortedStories
    : orderHomeStories(sortedStories, feedList).filter((story) => !historySet.has(String(story.story_id)));

  const firstSessionFocusCategories = React.useMemo(() => {
    const preferred = (selectedCategories || []).filter(Boolean);
    if (preferred.length > 0) return preferred.slice(0, 3);

    const fromStories = Array.from(
      new Set((personalizedStories || []).map((story) => Number(story.parent_cat_id)).filter(Boolean))
    );
    return fromStories.slice(0, 3);
  }, [selectedCategories, personalizedStories]);

  const firstSessionRecommendedTitle = personalizedStories[0]?.title || t('home_first_session_reco_fallback', lang);
  const firstSessionCategoryStoryCount = React.useMemo(() => {
    if (firstSessionFocusCategories.length === 0) return personalizedStories.length;
    return publishedStories.filter((story) => firstSessionFocusCategories.includes(Number(story.parent_cat_id))).length;
  }, [firstSessionFocusCategories, personalizedStories.length, publishedStories]);

  const firstSessionMiniSummary = t('home_first_session_summary', lang)
    .replace('{{categories}}', String(Math.max(1, firstSessionFocusCategories.length)))
    .replace('{{stories}}', String(Math.max(personalizedTarget, firstSessionCategoryStoryCount)));

  useEffect(() => {
    if (showHorizonHome || personalizedStories.length === 0 || hasTrackedPersonalizedFeedRef.current) {
      return;
    }

    hasTrackedPersonalizedFeedRef.current = true;
    trackEvent(ANALYTICS_EVENTS.PERSONALIZED_FEED_SHOWN, {
      dailyStoryTarget: personalizedTarget,
      personalizedStoriesCount: personalizedStories.length,
      filter: activeFilter,
      moduleType: personalizedModule.type,
      dominantCategory: personalizedModule.dominantCategory,
      lang,
    });
  }, [personalizedStories, personalizedTarget, activeFilter, lang, personalizedModule]);

  /**
   * The one place a story is opened from Home.
   *
   * Spends a unit of the free daily quota when needed and routes to the paywall
   * when there is none left. Every entry point must go through here — a direct
   * `navigate('StoryDetail')` is a hole in the free tier.
   *
   * `bypassQuota` is for the deliberate weekly bonus story, which is exactly one
   * extra story per week and is meant to be a gift, not a leak.
   */
  const openStory = async (story, { source, bypassQuota = false, params = {} } = {}) => {
    if (!story) return false;
    if (!bypassQuota) {
      const allowed = await consumeFreeRead(story.story_id);
      if (!allowed) {
        openPaywallFromFreeLimit(source || 'home_feed_locked', story.story_id);
        return false;
      }
    }
    navigation.navigate('StoryDetail', { story, ...params });
    return true;
  };

  const openPersonalizedStory = async (story, position) => {
    trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, {
      storyId: story?.story_id,
      position,
      source: 'home_for_you',
      dailyStoryTarget: personalizedTarget,
      lang,
    });
    await openStory(story, { source: 'home_for_you_locked' });
  };

  // ─── Ad / Premium sheet state ──────────────────────────────────────────────
  const [adSheet, setAdSheet] = useState({ visible: false, source: null, storyId: null });
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [adUnavailable, setAdUnavailable] = useState(false);
  // Holds a loaded rewarded ad to show only after the sheet Modal is fully
  // dismissed — showing it while the Modal is still presented makes iOS throw
  // "already presenting another view controller" and Android freeze.
  const pendingRewardedRef = useRef(null);
  const flushPendingRewarded = () => {
    const p = pendingRewardedRef.current;
    if (!p) return;
    pendingRewardedRef.current = null;
    showRewarded(p.ad, { onEarned: p.onEarned, onClosed: p.onClosed });
  };

  const openAdOrPremiumSheet = (source, storyId = null) => {
    trackEvent(ANALYTICS_EVENTS.FREE_LIMIT_TO_PAYWALL, { source, storyId, lang });
    setAdUnavailable(false);
    if (shouldShowAd({ isPremium, isOnboarded })) {
      setAdSheet({ visible: true, source, storyId });
    } else {
      navigation.navigate('Paywall', { reason: 'free_limit_reached', source });
    }
  };

  const handleWatchAd = async () => {
    setIsAdLoading(true);
    trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: adSheet.source, choice: 'ad' });
    const ad = await loadRewarded();
    setIsAdLoading(false);
    if (!ad) {
      setAdUnavailable(true);
      trackEvent(ANALYTICS_EVENTS.AD_FAILED_TO_LOAD, { source: adSheet.source, storyId: adSheet.storyId, lang });
      return;
    }
    setAdUnavailable(false);
    const source = adSheet.source;
    const pendingStoryId = adSheet.storyId;
    // Queue the ad and close the sheet. It is shown from the Modal's onDismiss
    // (iOS) or a fallback timer (Android) — never while the Modal is presented.
    // The story opens only for a finished ad (reward earned), once, and only
    // while Home is still the screen the user is on.
    let earned = false;
    pendingRewardedRef.current = {
      ad,
      onEarned: () => {
        earned = true;
        trackEvent(ANALYTICS_EVENTS.REWARDED_AD_COMPLETED, { source });
      },
      onClosed: () => {
        if (!earned) return;
        earned = false;
        if (pendingStoryId && navigation.isFocused()) {
          // Home sections also show stories outside the active category filter.
          const story = (stories || []).find(s => String(s.story_id) === String(pendingStoryId));
          if (story) {
            trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, { storyId: pendingStoryId, source: 'ad_unlocked', lang });
            // The rewarded ad is the payment for this open, so it doesn't also
            // spend a free-quota unit.
            openStory(story, { source: 'ad_unlocked', bypassQuota: true });
          }
        }
      },
    };
    setAdSheet({ visible: false, source: null, storyId: null });
    setTimeout(flushPendingRewarded, 600);
  };

  const handleAdSheetGoPremium = () => {
    trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: adSheet.source, choice: 'premium' });
    setAdSheet({ visible: false, source: null, storyId: null });
    navigation.navigate('Paywall', { reason: 'free_limit_reached', source: adSheet.source });
  };

  // Keep old name as alias so existing callsites work without change
  const openPaywallFromFreeLimit = openAdOrPremiumSheet;

  const paginatedStories = remainingStories.slice(0, visibleCount);

  // Free tier: FREE_DAILY_STORY_QUOTA stories a day, spread across distinct
  // categories so the free slice still feels varied.
  //
  // The split is driven by the *persisted, date-keyed* quota in UserDataContext,
  // not by position in the list. Picking "the first 3 of the unread pool" looks
  // identical on screen but is not a limit: reading them drops them out of the
  // pool and the next three become free, forever.
  const pickAcrossCategories = (stories, count) => {
    if (count <= 0) return [];
    const seenCategories = new Set();
    const picked = [];
    // First pass: one per category, for variety.
    for (const story of stories) {
      const catId = story.parent_cat_id;
      if (seenCategories.has(catId)) continue;
      seenCategories.add(catId);
      picked.push(story);
      if (picked.length >= count) return picked;
    }
    // Second pass: top up from whatever is left if categories ran out.
    for (const story of stories) {
      if (picked.includes(story)) continue;
      picked.push(story);
      if (picked.length >= count) break;
    }
    return picked;
  };

  const { free, lockedRaw } = React.useMemo(() => {
    if (isPremium) return { free: paginatedStories, lockedRaw: [] };

    // Stories the user already spent quota on today (or has read before) stay
    // open — the cap gates new material, it never revokes what was given.
    const unlocked = paginatedStories.filter((story) => isStoryUnlockedToday(story.story_id));
    const candidates = paginatedStories.filter((story) => !isStoryUnlockedToday(story.story_id));
    const newlyFree = pickAcrossCategories(candidates, freeQuotaRemaining);
    const newlyFreeIds = new Set(newlyFree.map((story) => String(story.story_id)));

    return {
      free: [...unlocked, ...newlyFree],
      lockedRaw: candidates.filter((story) => !newlyFreeIds.has(String(story.story_id))),
    };
  }, [isPremium, paginatedStories, isStoryUnlockedToday, freeQuotaRemaining]);

  const today = new Date();
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((today - yearStart) / (24 * 60 * 60 * 1000));
  const weekNumber = Math.floor(dayOfYear / 7) + 1;
  const weekSeed = Number(`${today.getFullYear()}${weekNumber}`.slice(-6));

  const weeklyBonusStory = (!isPremium && lockedRaw.length > 0)
    ? lockedRaw[weekSeed % lockedRaw.length]
    : null;
  const lockedWithoutWeeklyBonus = weeklyBonusStory
    ? lockedRaw.filter((story) => String(story.story_id) !== String(weeklyBonusStory.story_id))
    : lockedRaw;
  const teaserStory = (!isPremium && lockedWithoutWeeklyBonus.length > 0) ? lockedWithoutWeeklyBonus[0] : null;
  const locked = teaserStory ? lockedWithoutWeeklyBonus.slice(1) : lockedWithoutWeeklyBonus;
  // One ordered list of every card in "More stories", so a native ad can follow
  // every 5th card whatever mix of ready, bonus, teaser and locked cards it holds.
  // No cap: stories load in pages as the user scrolls, and the ads must keep up.
  const nativeAdsOn = useNativeAdsEnabled();
  const gridCards = [
    ...free.map((story) => ({ key: story.story_id, kind: 'free', story })),
    ...(weeklyBonusStory ? [{ key: `bonus-${weeklyBonusStory.story_id}`, kind: 'bonus', story: weeklyBonusStory }] : []),
    ...(teaserStory ? [{ key: `teaser-${teaserStory.story_id}`, kind: 'teaser', story: teaserStory }] : []),
    ...locked.map((story) => ({ key: story.story_id, kind: 'locked', story })),
  ];
  const gridEntries = nativeAdsOn ? insertAdSlots(gridCards, 5, Infinity) : gridCards;

  const homePathRecommended = React.useMemo(() => {
    const byId = new Map();
    [...(personalizedStories || []), ...(sortedStories || [])].forEach((story) => {
      byId.set(String(story.story_id), story);
    });
    return [...byId.values()];
  }, [personalizedStories, sortedStories]);

  const homeReadIds = React.useMemo(() => new Set([
    ...Object.entries(readCountsByStory || {})
      .filter(([, count]) => Number(count) > 0)
      .map(([id]) => String(id)),
    ...(history || []).map((item) => String(typeof item === 'object' ? item?.story_id ?? item?.id ?? '' : item)).filter(Boolean),
  ]), [readCountsByStory, history]);
  const homePathToday = toLocalDay(new Date());
  const homePath = React.useMemo(() => buildHomePath({
    career: careerHomeEnabled ? career : null,
    careerEvents,
    stories: publishedStories,
    recommended: homePathRecommended,
    parentCategories,
    readIds: homeReadIds,
    canOpen: (storyId) => Boolean(isPremium || canOpenStoryFree(storyId)),
    isOnline: !isOffline,
    today: homePathToday,
  }), [careerHomeEnabled, career, careerEvents, publishedStories, homePathRecommended, parentCategories, homeReadIds, isPremium, canOpenStoryFree, isOffline, homePathToday]);

  const homeSections = React.useMemo(() => buildHomeSections({
    stories: prefFiltered,
    readIds: homeReadIds,
    heroStoryId: homePath.step?.story?.story_id ?? null,
    activeFilter,
  }), [prefFiltered, homeReadIds, homePath, activeFilter]);
  const showFeedList = (list, filter) => {
    setFeedList(list);
    setActiveFilter(filter);
    visibleCountRef.current = 11;
    setVisibleCount(11);
  };

  // ─── Story of the day (HomeDaily) ─────────────────────────────────────────
  // The day's pick follows the path rule above (buildHomePath), then the
  // recommended order; it is pinned on the device for the whole local day.
  // Discovery ("Another story") changes only the story on the card; today's
  // story stays pinned and comes back through the compact row below the card.
  const { pin: dailyPin, ready: dailyPinReady, save: saveDailyPin } = useDailyStoryPin();
  const [isDiscovering, setIsDiscovering] = useState(false);
  const discoveringRef = useRef(false);
  const [discoveryNotice, setDiscoveryNotice] = useState(null);
  // Re-render on focus and on return to the foreground, so a day that turned
  // while the app stayed open brings the new day's story to Home.
  const [, setDayCheck] = useState(0);
  useFocusEffect(React.useCallback(() => { setDayCheck((n) => n + 1); }, []));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setDayCheck((n) => n + 1);
    });
    return () => subscription.remove();
  }, []);
  const storyByIdAll = React.useMemo(
    () => new Map(publishedStories.map((story) => [String(story.story_id), story])),
    [publishedStories],
  );
  const canOpenDaily = React.useCallback((storyId) => Boolean(isPremium || canOpenStoryFree(storyId)), [isPremium, canOpenStoryFree]);
  // Reading reminder link: offered once to readers who came through the new
  // onboarding, after a first finished story, until they set one or skip.
  const [reminderOfferPending, setReminderOfferPending] = useState(false);
  useFocusEffect(React.useCallback(() => {
    AsyncStorage.getItem(REMINDER_OFFER_KEY)
      .then((value) => setReminderOfferPending(value === 'pending'))
      .catch(() => {});
  }, []));
  const showReminderOffer = reminderOfferPending && totalReads > 0 && preferences?.remindersEnabled === false;

  // The onboarding sample is not offered again as the story of that same day.
  // `undefined` until read, so the day's story is not pinned before this is known.
  const [onboardingSample, setOnboardingSample] = useState(undefined);
  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_SAMPLE_KEY)
      .then((raw) => setOnboardingSample(raw ? JSON.parse(raw) : null))
      .catch(() => setOnboardingSample(null));
  }, []);
  const dailyCandidates = React.useMemo(() => {
    const all = [homePath.step?.story, ...homePathRecommended].filter(Boolean);
    if (onboardingSample?.day !== homePathToday) return all;
    const others = all.filter((story) => String(story.story_id) !== String(onboardingSample.storyId));
    return others.length ? others : all;
  }, [homePath, homePathRecommended, onboardingSample, homePathToday]);
  const dailyPinToday = dailyPin?.day === homePathToday ? dailyPin : null;
  const dailyStoryId = dailyPinReady && onboardingSample !== undefined && !loading
    ? resolveDailyStoryId({
      pin: dailyPin,
      today: homePathToday,
      candidates: dailyCandidates,
      readIds: homeReadIds,
      canOpen: canOpenDaily,
      storyExists: (id) => storyByIdAll.has(String(id)),
    })
    : null;
  const dailyStory = dailyStoryId ? storyByIdAll.get(dailyStoryId) || null : null;
  const isDailyComplete = Boolean(dailyStoryId && isStoryCompleted(dailyStoryId));

  useEffect(() => {
    if (!dailyStoryId || (dailyPinToday && dailyPinToday.storyId === dailyStoryId)) return;
    saveDailyPin({
      day: homePathToday,
      storyId: dailyStoryId,
      completionSeen: false,
      activeStoryId: null,
      history: [],
      seen: [],
    }).catch(() => {});
  }, [dailyStoryId, dailyPinToday, homePathToday, saveDailyPin]);

  const homePin = dailyPinToday && dailyPinToday.storyId === dailyStoryId ? dailyPinToday : null;
  const activeStoryId = homePin?.activeStoryId && storyByIdAll.has(homePin.activeStoryId)
    ? homePin.activeStoryId
    : dailyStoryId;
  const activeStory = activeStoryId ? storyByIdAll.get(activeStoryId) || null : null;
  const isDiscoveryCard = Boolean(activeStoryId && activeStoryId !== dailyStoryId);
  // Reading and conversation use are kept apart; the card state joins them.
  const usedStoryIds = React.useMemo(() => new Set(
    (variantUsage || []).filter((entry) => entry.action === 'mark_used').map((entry) => String(entry.storyId)),
  ), [variantUsage]);
  const progressOf = (id) => (inProgressStories || []).find((entry) => String(entry?.id) === String(id)) || null;
  const cardStateOf = (id) => (id
    ? getStoryCardState({ isCompleted: isStoryCompleted(id), progress: progressOf(id)?.progress, isUsed: usedStoryIds.has(String(id)) })
    : STORY_CARD_STATES.NOT_STARTED);
  const activeCardState = cardStateOf(activeStoryId);
  const dailyCardState = cardStateOf(dailyStoryId);
  const isActiveDone = activeCardState === STORY_CARD_STATES.COMPLETED || activeCardState === STORY_CARD_STATES.USED_IN_CONVERSATION;
  const activeProgressEntry = activeCardState === STORY_CARD_STATES.IN_PROGRESS ? progressOf(activeStoryId) : null;
  const activeProgress = activeProgressEntry ? {
    percent: Math.max(1, Math.min(99, Math.round(Number(activeProgressEntry.progress) * 100))),
    chapter: activeProgressEntry.chapter || null,
    chapters: activeProgressEntry.chapters || null,
    minutesLeft: remainingMinutes(activeStory?.min || activeStory?.possible_read_minutes, activeProgressEntry.progress),
  } : null;
  const homeStoryEvent = (story, extra = {}) => ({
    story_id: String(story?.story_id ?? ''),
    category_id: story?.parent_cat_id ?? null,
    story_source: String(story?.story_id ?? '') === dailyStoryId ? 'daily' : 'discovery',
    reading_status: cardStateOf(story?.story_id),
    discovery_position: homePin?.history?.length || 0,
    language: lang,
    ...extra,
  });

  const dailyTopicLabels = React.useMemo(() => {
    const labels = new Map();
    publishedStories.forEach((story) => {
      if (story.parent_cat_raw && story.parent_cat && !labels.has(story.parent_cat_raw)) {
        labels.set(story.parent_cat_raw, toPascalCase(story.parent_cat));
      }
    });
    return labels;
  }, [publishedStories]);
  const dailyView = React.useMemo(() => buildDailyHome({
    dailyStory: activeStory,
    isComplete: isActiveDone,
    recommended: homePathRecommended,
    storyById: storyByIdAll,
    readIds: homeReadIds,
    inProgress: inProgressStories,
    history,
    shownIds: isDiscoveryCard && dailyStoryId ? [dailyStoryId] : [],
    totalReads,
    categoryStats,
    topicLabels: dailyTopicLabels,
    today: homePathToday,
  }), [activeStory, isActiveDone, homePathRecommended, storyByIdAll, homeReadIds, inProgressStories, history, isDiscoveryCard, dailyStoryId, totalReads, categoryStats, dailyTopicLabels, homePathToday]);
  // Stores the new pin first and swaps the card only after the write lands; a
  // failed write keeps the current story and its progress.
  const discoverStory = async () => {
    if (discoveringRef.current || !homePin || !activeStoryId) return;
    discoveringRef.current = true;
    setIsDiscovering(true);
    setDiscoveryNotice(null);
    trackEvent(ANALYTICS_EVENTS.HOME_STORY_DISCOVERY_REQUESTED, homeStoryEvent(activeStory));
    try {
      const input = {
        stories: publishedStories,
        currentId: activeStoryId,
        dailyId: dailyStoryId,
        readIds: homeReadIds,
        canOpen: canOpenDaily,
        seenIds: homePin.seen,
        recentIds: homePin.history,
        inProgressIds: (inProgressStories || []).map((entry) => String(entry?.id)),
        savedIds: favoriteCollections?.saved_for_later || [],
        preferredCategoryIds: selectedCategories || [],
        categoryStats,
        storyById: storyByIdAll,
      };
      // With today's free reads spent nothing is "openable"; offer an unread
      // story anyway: opening it goes through the usual paywall rule.
      const next = pickDiscoveryStory(input) || pickDiscoveryStory({ ...input, canOpen: () => true });
      if (!next) {
        setDiscoveryNotice('allDiscovered');
        return;
      }
      const nextPin = pinWithDiscovery(homePin, next.story_id);
      await saveDailyPin(nextPin);
      trackEvent(ANALYTICS_EVENTS.HOME_STORY_DISCOVERY_LOADED, homeStoryEvent(next, {
        story_source: 'discovery',
        discovery_position: nextPin.history.length,
      }));
    } catch (error) {
      console.warn('[HomeScreen] story discovery failed:', error?.message || error);
      setDiscoveryNotice('error');
      trackEvent(ANALYTICS_EVENTS.HOME_STORY_DISCOVERY_FAILED, homeStoryEvent(activeStory));
    } finally {
      discoveringRef.current = false;
      setIsDiscovering(false);
    }
  };
  const moveHomeCard = async (nextPin, eventName) => {
    if (!homePin || discoveringRef.current || nextPin === homePin) return;
    setDiscoveryNotice(null);
    try {
      await saveDailyPin(nextPin);
      const story = storyByIdAll.get(String(nextPin.activeStoryId || nextPin.storyId));
      trackEvent(eventName, homeStoryEvent(story, { discovery_position: nextPin.history.length }));
    } catch (error) {
      console.warn('[HomeScreen] home card change failed:', error?.message || error);
    }
  };
  const readHomeStory = (story) => {
    const state = cardStateOf(story?.story_id);
    if (state === STORY_CARD_STATES.NOT_STARTED) trackEvent(ANALYTICS_EVENTS.HOME_STORY_STARTED, homeStoryEvent(story));
    else if (state === STORY_CARD_STATES.IN_PROGRESS) trackEvent(ANALYTICS_EVENTS.HOME_STORY_RESUMED, homeStoryEvent(story));
    openStory(story, { source: isDiscoveryCard ? 'home_discovery' : 'home_daily' });
  };
  const undoConversationUse = async (story) => {
    const id = String(story?.story_id ?? '');
    const entries = (variantUsage || []).filter((entry) => String(entry.storyId) === id && entry.action === 'mark_used');
    await Promise.all(entries.map((entry) => removeVariantUsage({
      storyId: id,
      variantId: entry.variantId,
      variantKey: entry.variantKey || null,
    })));
    trackEvent(ANALYTICS_EVENTS.STORY_CONVERSATION_USE_UNDONE, homeStoryEvent(story, { source: 'home' }));
  };

  // home_story_viewed once per story on the card; home_story_completed when a
  // story on the card turns finished while Home is mounted.
  const viewedStoryRef = useRef(null);
  const cardStatesRef = useRef({});
  useEffect(() => {
    if (!showHorizonHome || !activeStory || loading) return;
    const id = String(activeStory.story_id);
    if (viewedStoryRef.current !== id) {
      viewedStoryRef.current = id;
      trackEvent(ANALYTICS_EVENTS.HOME_STORY_VIEWED, homeStoryEvent(activeStory));
    }
    const before = cardStatesRef.current[id];
    cardStatesRef.current[id] = activeCardState;
    if ((before === STORY_CARD_STATES.NOT_STARTED || before === STORY_CARD_STATES.IN_PROGRESS)
      && activeCardState === STORY_CARD_STATES.COMPLETED) {
      trackEvent(ANALYTICS_EVENTS.HOME_STORY_COMPLETED, homeStoryEvent(activeStory));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHorizonHome, activeStory, activeCardState, loading]);

  // After today's story is finished, the first return to Home opens at the top.
  const markDailyCompletionSeen = React.useCallback(() => {
    if (!dailyPinToday || dailyPinToday.completionSeen) return;
    saveDailyPin({ ...dailyPinToday, completionSeen: true }).catch(() => {});
  }, [dailyPinToday, saveDailyPin]);
  const dailyStatus = loading || !dailyPinReady
    ? 'loading'
    : dailyStory ? 'ready' : errorMsg ? 'error' : 'empty';

  const dailyDeck = (personalizedStories.length > 0 ? personalizedStories : sortedStories).slice(0, 3);
  const primaryHomeAction = React.useMemo(() => {
    // Plan listesindeki hikâyelerin hepsi okunduysa (bir kısmı önceki günlerde),
    // personalizedStories[0]'a düşmek az önce okunan hikâyeyi tekrar açar;
    // önce tüm listede okunmamış bir hikâye ara.
    const isUnread = (story) => !historySet.has(String(story.story_id));
    const nextStory = personalizedStories.find(isUnread) || sortedStories.find(isUnread) || personalizedStories[0] || sortedStories[0] || null;
    const isComplete = doneCount >= personalizedTarget;

    if (isComplete) {
      if (careerHomeEnabled) {
        const nextAction = career.nextAction;
        return {
          isCareerCard: true,
          eyebrow: t('career.home.eyebrow', lang),
          title: t(nextAction?.titleKey || 'career.pathComplete', lang),
          sub: t(nextAction?.bodyKey || 'career.home.completeCopy', lang),
          cta: t(nextAction?.ctaKey || 'career.home.openPathCta', lang),
          progressLabel: nextAction?.type === 'advance' && career.nextNode ? t(career.nextNode.titleKey, lang) : t('career.title', lang),
          icon: 'trail-sign-outline',
          source: 'home_career_next_action',
        };
      }

      if (badgeProgressInfo.nextCandidates.length > 0) {
        const nextBadge = badgeProgressInfo.nextCandidates[0];
        return {
          isBadgeCard: true,
          badge: nextBadge,
          eyebrow: t('home_badge_journey_label', lang),
          title: t(nextBadge.titleKey, lang),
          sub: t(nextBadge.descKey, lang),
          cta: null,
          icon: nextBadge.icon,
          source: 'home_primary_next_badge',
        };
      }

      return {
        eyebrow: t('home_primary_completed_eyebrow', lang),
        title: t('home_primary_completed_title', lang),
        sub: t('home_primary_completed_sub', lang),
        cta: t('home_primary_completed_cta', lang),
        icon: 'checkmark-circle',
        story: nextStory,
        source: 'home_primary_completed',
      };
    }

    if (historySet.size > 0) {
      return {
        eyebrow: t('home_primary_continue_eyebrow', lang),
        title: t('home_primary_continue_title', lang),
        sub: nextStory?.title || t('home_primary_empty_sub', lang),
        cta: t('home_primary_continue_cta', lang),
        icon: 'play-circle',
        story: nextStory,
        source: 'home_primary_continue',
      };
    }

    return {
      eyebrow: t('home_primary_new_eyebrow', lang),
      title: t('home_primary_new_title', lang),
      sub: nextStory?.title || t('home_primary_empty_sub', lang),
      cta: t('home_primary_new_cta', lang),
      icon: 'book-outline',
      story: nextStory,
      source: 'home_primary_new',
    };
  }, [personalizedStories, sortedStories, historySet, doneCount, lang, badgeProgressInfo, personalizedTarget, careerHomeEnabled, career]);

  const dismissFirstSessionPrompt = async () => {
    setShowFirstSessionPrompt(false);
    try {
      await AsyncStorage.removeItem(FIRST_SESSION_PROMPT_KEY);
    } catch (error) {
      console.error('Failed to remove first session prompt:', error);
      console.error('Ilk oturum mesaji kaldirilamadi:', error);
    }
  };

  const openFirstRecommendedStory = async () => {
    const firstStory = personalizedStories[0];
    await dismissFirstSessionPrompt();

    if (firstStory) {
      trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, {
        storyId: firstStory.story_id,
        position: 0,
        source: personalizedModule.type === MODULE_TYPES.CONTINUE ? 'home_continue' : 'first_session_prompt',
        dailyStoryTarget: personalizedTarget,
        lang,
      });
      openStory(firstStory, { source: 'home_first_session_locked' });
      return;
    }

    navigation.navigate('Search');
  };

  const openPrimaryHomeAction = () => {
    if (primaryHomeAction.isCareerCard) {
      if (career?.nextAction?.type === 'advance') {
        requestConditions(career.nextAction.targetNodeId);
        navigation.navigate('ProgressTab');
        return;
      }
      const destination = resolveCareerActionDestination({ nextAction: career?.nextAction });
      if (destination) navigation.navigate(destination.route, destination.params);
      return;
    }

    if (primaryHomeAction.story) {
      trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, {
        storyId: primaryHomeAction.story.story_id,
        position: 0,
        source: primaryHomeAction.source,
        dailyStoryTarget: personalizedTarget,
        lang,
      });
      openStory(primaryHomeAction.story, { source: 'home_primary_action_locked' });
      return;
    }

    navigation.navigate('Search');
  };

  const openHomePath = () => navigation.navigate('ProgressTab');

  const openHomePathStep = () => {
    const step = homePath?.step;
    if (step?.story) {
      openStory(step.story, { source: 'home_path_step' });
      return;
    }
    if (step?.route === 'ProgressTab' && career?.nextAction?.targetNodeId) {
      requestConditions(career.nextAction.targetNodeId);
    }
    if (step?.route) navigation.navigate(step.route);
  };

  const personalizedModuleCard = React.useMemo(() => {
    const firstStory = personalizedStories[0] || null;

    if (!firstStory) {
      return {
        title: forYouLabel,
        body: forYouSubtitle,
        cta: startQuicklyCta,
        story: null,
        source: 'home_module_fallback',
      };
    }

    if (personalizedModule.type === MODULE_TYPES.CONTINUE) {
      return {
        title: t('home_module_continue_title', lang),
        body: firstStory.title,
        cta: continueCta,
        story: firstStory,
        source: 'home_module_continue',
      };
    }

    if (personalizedModule.type === MODULE_TYPES.PICKED) {
      return {
        title: t('home_module_picked_title', lang),
        body: firstStory.title,
        cta: todayRecommendationCta,
        story: firstStory,
        source: 'home_module_picked',
      };
    }

    return {
      title: forYouLabel,
      body: forYouSubtitle,
      cta: startQuicklyCta,
      story: firstStory,
      source: 'home_module_fallback',
    };
  }, [personalizedStories, personalizedModule.type, forYouLabel, forYouSubtitle, startQuicklyCta, todayRecommendationCta, continueCta, lang]);

  useEffect(() => {
    if (showHorizonHome) return;
    const isVisible = !isPersonalizedModuleDismissed && !isPersonalizedModuleSnoozed && personalizedStories.length > 0;
    if (!isVisible) return;

    const moduleKey = `${personalizedModule.type}:${personalizedModuleCard.story?.story_id || 'none'}`;
    if (trackedModuleShownKeyRef.current === moduleKey) return;

    trackedModuleShownKeyRef.current = moduleKey;
    trackEvent(ANALYTICS_EVENTS.MODULE_SHOWN, {
      moduleType: personalizedModule.type,
      storyId: personalizedModuleCard.story?.story_id,
      dominantCategory: personalizedModule.dominantCategory,
      ctaLabel: personalizedModuleCard.cta,
      dailyStoryTarget: personalizedTarget,
      filter: activeFilter,
      lang,
    });
  }, [
    isPersonalizedModuleDismissed,
    isPersonalizedModuleSnoozed,
    personalizedStories,
    personalizedModule,
    personalizedModuleCard,
    personalizedTarget,
    activeFilter,
    lang,
  ]);

  const onPersonalizedModuleOpen = () => {
    trackEvent(ANALYTICS_EVENTS.MODULE_CLICKED, {
      moduleType: personalizedModule.type,
      storyId: personalizedModuleCard.story?.story_id,
      dominantCategory: personalizedModule.dominantCategory,
      ctaLabel: personalizedModuleCard.cta,
      dailyStoryTarget: personalizedTarget,
      filter: activeFilter,
      lang,
    });

    if (personalizedModuleCard.story) {
      trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, {
        storyId: personalizedModuleCard.story.story_id,
        position: 0,
        source: personalizedModuleCard.source,
        dailyStoryTarget: personalizedTarget,
        lang,
      });
      openStory(personalizedModuleCard.story, { source: 'home_module_card_locked' });
      return;
    }

    navigation.navigate('Search');
  };

  const dismissPersonalizedModule = () => {
    trackEvent(ANALYTICS_EVENTS.MODULE_DISMISSED, {
      moduleType: personalizedModule.type,
      storyId: personalizedModuleCard.story?.story_id,
      dominantCategory: personalizedModule.dominantCategory,
      dismissReason: 'close',
      dailyStoryTarget: personalizedTarget,
      filter: activeFilter,
      lang,
    });
    setIsPersonalizedModuleDismissed(true);
  };

  const snoozePersonalizedModule = async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    trackEvent(ANALYTICS_EVENTS.MODULE_DISMISSED, {
      moduleType: personalizedModule.type,
      storyId: personalizedModuleCard.story?.story_id,
      dominantCategory: personalizedModule.dominantCategory,
      dismissReason: 'snooze_until_tomorrow',
      snoozeUntil: tomorrowStr,
      dailyStoryTarget: personalizedTarget,
      filter: activeFilter,
      lang,
    });
    setIsPersonalizedModuleDismissed(true);
    setIsPersonalizedModuleSnoozed(true);
    try {
      await AsyncStorage.setItem(PERSONALIZED_MODULE_SNOOZE_KEY, tomorrowStr);
    } catch (error) {
      console.error('Failed to save personalized module snooze state:', error);
      console.error('Kisisellestirilmis modul erteleme kaydedilemedi:', error);
    }
  };

  const persistDailyPanelState = React.useCallback((clickedIds, collapsed) => {
    const todayKey = new Date().toISOString().split('T')[0];
    const DAILY_PANEL_KEY = `@albor_daily_panel_${todayKey}`;
    AsyncStorage.setItem(DAILY_PANEL_KEY, JSON.stringify({
      clickedIds: [...clickedIds],
      collapsed,
    })).catch(() => {});
  }, []);

  const persistFeaturedPanelState = React.useCallback((collapsed, auto) => {
    const todayKey = new Date().toISOString().split('T')[0];
    AsyncStorage.setItem(`@albor_featured_panel_${todayKey}`, JSON.stringify({ collapsed, auto })).catch(() => {});
  }, []);

  // "Bugünün Fikri" bölümü: gösterilen hikayeler ve okunma durumu
  const featuredStories = (personalizedStories.length > 0
    ? personalizedStories
    : sortedStories.slice(0, 4)
  ).slice(0, 3);
  const featuredReadCount = featuredStories.filter((s) => checkIfRead(s.story_id)).length;
  const allFeaturedRead = featuredStories.length > 0 && featuredReadCount >= featuredStories.length;

  // Tümü okununca bölümü bir kez otomatik katla (kullanıcı sonra açarsa tekrar kapatma)
  useEffect(() => {
    if (!allFeaturedRead || featuredAutoCollapsedRef.current) return;
    featuredAutoCollapsedRef.current = true;
    setIsFeaturedCollapsed(true);
    persistFeaturedPanelState(true, true);
  }, [allFeaturedRead, persistFeaturedPanelState]);

  const toggleFeaturedCollapsed = () => {
    const next = !isFeaturedCollapsed;
    setIsFeaturedCollapsed(next);
    persistFeaturedPanelState(next, featuredAutoCollapsedRef.current);
  };

  // Daily panel: handle story tap
  const handleDailyStoryPress = async (story, totalDailyCount) => {
    // Mark as clicked only after the open succeeds — otherwise a story the
    // paywall blocked would still be recorded as consumed and shown as read.
    const opened = await openStory(story, { source: 'home_daily_panel_locked' });
    if (!opened) return;

    const newIds = new Set(dailyClickedIds);
    newIds.add(String(story.story_id));
    setDailyClickedIds(newIds);
    const allClicked = newIds.size >= totalDailyCount;
    if (allClicked) {
      setIsDailyPanelCollapsed(true);
    }
    persistDailyPanelState(newIds, allClicked);
    trackEvent(ANALYTICS_EVENTS.PERSONALIZED_STORY_OPENED, {
      storyId: story.story_id,
      source: 'home_daily_panel',
      dailyStoryTarget: personalizedTarget,
      lang,
    });
  };

  useEffect(() => {
    if (personalizedStories.length === 0) return;
    const isComplete = doneCount >= personalizedStories.length;
    if (!isComplete || isDailyPanelCollapsed) return;

    setIsDailyPanelCollapsed(true);
    const clickedIds = new Set(personalizedStories.map((story) => String(story.story_id)));
    setDailyClickedIds(clickedIds);
    persistDailyPanelState(clickedIds, true);
  }, [doneCount, isDailyPanelCollapsed, personalizedStories, persistDailyPanelState]);

  const styles = StyleSheet.create({
    safe: { 
      flex: 1, 
      backgroundColor: colors.background
    },
    designLink: {
      alignSelf: 'flex-end',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      minHeight: 32,
      paddingHorizontal: layout.padding.horizontal,
    },
    designLinkText: {
      fontFamily: 'Inter_500Medium',
      fontSize: typography.scale.label,
      color: colors.primaryText,
    },
    homeHeader: {
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'flex-start', 
      paddingHorizontal: layout.padding.horizontal, 
      paddingTop: layout.padding.screenTop,
      paddingBottom: 8,
      minHeight: 44 + layout.padding.screenTop,
    },
    brandLogo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
    },
    brandLogoText: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: typography.sizes.screenTitle,
      lineHeight: typography.spacing.screenTitleLineHeight,
      color: colors.text,
      letterSpacing: 0.1,
      marginTop: 2,
    },
    headerDate: {
      fontFamily: 'Inter_500Medium',
      fontSize: 13,
      color: colors.textSecondary,
      letterSpacing: 0.2,
      marginTop: 6,
    },
    streakPill: {
      minWidth: 44,
      height: 44,
      paddingHorizontal: 12,
      marginRight: 8,
      borderRadius: 22,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
    },
    streakPillText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 15,
      color: colors.dawnText,
    },
    headerBadgeWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 8,
    },
    headerBadgeIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerBadgeInfo: {
      flex: 1,
    },
    headerBadgeTitle: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.text,
      lineHeight: 18,
    },
    headerBadgeSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      color: colors.textSecondary,
      lineHeight: 15,
      marginTop: 1,
    },
    headerLeftSpacer: {
      width: 8,
    },
    searchWrap: {
      marginHorizontal: layout.padding.horizontal,
      marginTop: 8,
      marginBottom: 4,
      minHeight: 46,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceContainerLowest,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 14,
      paddingRight: 6,
    },
    searchInput: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 10,
      fontFamily: 'Inter_400Regular',
      fontSize: 15,
      color: colors.text,
    },
    searchClearBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchResultLine: {
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      color: colors.textSecondary,
      marginHorizontal: layout.padding.horizontal,
      marginTop: 6,
      marginBottom: 4,
    },
    emptyCard: {
      alignItems: 'center',
      marginTop: 8,
      paddingVertical: 36,
      paddingHorizontal: 24,
      borderRadius: layout.radius.featuredCard,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.cardBackground,
    },
    emptyIconWrap: {
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      backgroundColor: colors.primaryContainer,
    },
    emptyTitle: {
      fontFamily: 'PlayfairDisplay_600SemiBold',
      fontSize: typography.sizes.headingSmall,
      color: colors.text,
      textAlign: 'center',
      marginBottom: 8,
    },
    emptyBody: {
      fontFamily: 'Inter_400Regular',
      fontSize: 14,
      lineHeight: 21,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    searchEmptyButton: {
      marginTop: 16,
      minHeight: 44,
      borderRadius: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
    },
    searchEmptyButtonText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13,
      color: colors.onPrimary,
    },
    streakCard: { 
      flexDirection: 'row', 
      alignItems: 'center', 
      borderRadius: layout.radius.featuredCard, 
      paddingVertical: 20,
      paddingHorizontal: 20, 
      marginHorizontal: layout.padding.horizontal, 
      marginBottom: 32, 
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 5,
    },
    streakDays: { 
      fontFamily: 'PlayfairDisplay_700Bold', 
      fontSize: typography.sizes.headingSmall, 
      color: colors.text 
    },
    streakLabel: { 
      fontFamily: 'Inter_400Regular', 
      fontSize: typography.sizes.meta, 
      color: colors.textSecondary 
    },
    streakDot: { 
      width: 8, 
      height: 8, 
      borderRadius: 4 
    },
    sectionLabel: { 
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.textSecondary,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      marginHorizontal: layout.padding.horizontal,
      marginTop: 32,
      marginBottom: 16,
      display: 'none',
    },
    sectionHeading: {
      fontFamily: 'PlayfairDisplay_700Bold',
      // Playfair's old-style "1" reads as "ı" in Turkish — force lining figures.
      fontVariant: ['lining-nums'],
      fontSize: sectionHeadingFontSize,
      color: colors.text,
      marginHorizontal: layout.padding.horizontal,
      marginTop: 16,
      marginBottom: 16,
    },
    sectionHeadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginHorizontal: layout.padding.horizontal,
      marginTop: 16,
      marginBottom: 16,
      gap: 8,
    },
    miniProgressTrack: {
      width: 74,
      height: 8,
      borderRadius: 6,
      backgroundColor: colors.surfaceContainerHigh,
      overflow: 'hidden',
    },
    miniProgressFill: {
      height: 8,
      borderRadius: 6,
      backgroundColor: colors.primary,
    },
    miniProgressText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13,
      color: colors.textSecondary,
    },
    catPill: {
      paddingHorizontal: 18, 
      paddingVertical: 0, 
      height: 44,
      justifyContent: 'center',
      borderRadius: 14,
      borderWidth: 1.5, 
      backgroundColor: isDark ? colors.cardBackground : colors.surfaceContainerLowest,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0 : 0.06,
      shadowRadius: 6,
      elevation: isDark ? 0 : 2,
    },
    catPillActive: { 
      borderColor: 'transparent' 
    },
    catPillText: {
      fontFamily: 'Inter_600SemiBold', 
      fontSize: 13,
      color: '#FFFFFF'
    },
    catPillIconWrap: {
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.22)',
    },
    catPillTextActive: { 
      color: '#FFFFFF', 
      fontFamily: 'Inter_500Medium' 
    },
    featuredScroll: {
      paddingLeft: layout.padding.horizontal,
      paddingRight: 8,
      marginBottom: 16,
    },
    featuredCard: {
      width: featuredCardWidth,
      height: 250,
      borderRadius: 16,
      marginRight: featuredCardGap,
      padding: 10,
      justifyContent: 'space-between',
      overflow: 'hidden',
      shadowColor: colors.border,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    featuredCardInnerBorder: {
      ...StyleSheet.absoluteFillObject,
      top: 4,
      left: 4,
      right: 4,
      bottom: 4,
      borderRadius: 12,
      borderWidth: 1,
      opacity: 0.85,
    },
    featuredCategoryVisual: {
      width: '100%',
      height: 80,
      borderRadius: 12,
      overflow: 'hidden',
      marginBottom: 10,
      borderWidth: 1,
      borderColor: `${colors.border}80`,
      backgroundColor: 'rgba(255,255,255,0.35)',
      shadowColor: '#000000',
      shadowOffset: { width: 2, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 3,
    },
    featuredCategoryLabel: {
      position: 'absolute',
      top: 8,
      left: 8,
      right: 8,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.66)',
      borderRadius: 8,
      backgroundColor: 'rgba(18,17,15,0.38)',
      paddingHorizontal: 8,
      paddingVertical: 4,
      color: '#FFFFFF',
      textAlign: 'center',
      fontFamily: 'Inter_600SemiBold',
      fontSize: 11,
    },
    featuredCategoryImage: {
      width: '100%',
      height: '100%',
    },
    featuredCardTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 17,
      color: colors.text,
      lineHeight: 22,
    },
    featuredCardMeta: {
      fontFamily: 'Inter_400Regular',
      fontSize: 11,
      color: colors.textSecondary,
    },
    featuredCardMetaRow: {
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    featuredCardMetaLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 1,
    },
    featuredCardMetaDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.textSecondary,
      opacity: 0.8,
    },
    featuredCardCategoryMeta: {
      fontFamily: 'Inter_500Medium',
      fontSize: 11,
      color: colors.textSecondary,
      textAlign: 'right',
      flexShrink: 1,
    },
    featuredCardUseBtn: {
      marginTop: 8,
      marginBottom: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.primaryContainer,
      paddingVertical: 7,
      paddingHorizontal: 8,
      alignSelf: 'stretch',
      alignItems: 'center',
    },
    featuredCardUseBtnText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: colors.text,
    },
    storyGrid: {
      flexDirection: 'column',
      gap: 12,
      marginTop: 12,
    },
    insightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.surfaceContainerLowest,
      borderRadius: 18,
      borderWidth: 1,
      padding: 12,
    },
    insightIcon: {
      width: 54,
      height: 54,
      borderRadius: 14,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    insightIconImg: {
      width: '100%',
      height: '100%',
    },
    insightTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 16,
      lineHeight: 21,
      color: colors.text,
    },
    insightMeta: {
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 3,
    },
    insightAction: {
      flexShrink: 0,
      marginLeft: 10,
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    readyTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: readyTitleFontSize,
      color: colors.text,
      marginBottom: 12,
      marginTop: 14,
    },
    editorialUseCta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      marginTop: 6,
      marginBottom: 14,
      borderRadius: 10,
      alignSelf: 'flex-start',
      backgroundColor: isDark ? `${colors.primary}12` : `${colors.primary}0D`,
      borderWidth: 1,
      borderColor: `${colors.primary}30`,
    },
    editorialUseCtaText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 13,
      color: colors.primaryText,
    },
    sectionTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: typography.sizes.headingSmall,
      color: colors.text,
      marginBottom: 6,
    },
    sectionSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: typography.sizes.body,
      color: colors.textSecondary,
      lineHeight: 22,
      marginBottom: 16,
    },
    firstSessionCard: {
      marginBottom: 20,
      borderRadius: layout.radius.card,
      borderWidth: 1,
      borderColor: `${colors.primary}55`,
      backgroundColor: `${colors.primary}12`,
      padding: 20,
    },
    firstSessionIntro: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: colors.primaryText,
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    firstSessionTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 10,
      gap: 12,
    },
    firstSessionTextWrap: {
      flex: 1,
    },
    firstSessionTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: typography.sizes.headingSmall,
      color: colors.text,
      marginBottom: 4,
    },
    firstSessionSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: typography.sizes.body,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    firstSessionInfoBox: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: `${colors.primary}30`,
      backgroundColor: `${colors.background}AA`,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 10,
      gap: 4,
    },
    firstSessionInfoLabel: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    firstSessionInfoValue: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.text,
      lineHeight: 20,
    },
    firstSessionCatRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 12,
    },
    firstSessionCatPill: {
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: `${colors.primary}20`,
      borderWidth: 1,
      borderColor: `${colors.primary}45`,
    },
    firstSessionCatText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 12,
      color: colors.primaryText,
    },
    firstSessionClose: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.primary}18`,
    },
    firstSessionCta: {
      alignSelf: 'flex-start',
      marginTop: 4,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    firstSessionCtaText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.onPrimary,
      letterSpacing: 0.3,
      textTransform: 'uppercase',
    },
    personalizedModuleCard: {
      marginBottom: 16,
      borderRadius: layout.radius.card,
      borderWidth: 1,
      borderColor: `${colors.primary}55`,
      backgroundColor: `${colors.primary}12`,
      padding: 20,
    },
    personalizedModuleTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 10,
    },
    personalizedModuleTextWrap: {
      flex: 1,
    },
    personalizedModuleTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: typography.sizes.headingSmall,
      color: colors.text,
      marginBottom: 4,
    },
    personalizedModuleSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: typography.sizes.body,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    personalizedModuleActions: {
      flexDirection: 'row',
      gap: 10,
      alignItems: 'center',
    },
    personalizedModuleSnoozeBtn: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    personalizedModuleSnoozeText: {
      fontFamily: 'Inter_500Medium',
      fontSize: 13,
      color: colors.textSecondary,
    },
    personalizedModuleCta: {
      alignSelf: 'flex-start',
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    personalizedModuleCtaText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.onPrimary,
      letterSpacing: 0.3,
      textTransform: 'uppercase',
    },
    resumeCard: {
      marginHorizontal: layout.padding.horizontal,
      marginTop: 12,
      marginBottom: 20,
      padding: 20,
      borderRadius: layout.radius.card,
      overflow: 'hidden',
      backgroundColor: colors.heroSurface,
      borderWidth: 1,
      borderColor: colors.heroBorder,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
      elevation: 6,
    },
    resumeEyebrow: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: colors.dawn,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    resumeCatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 12,
    },
    resumeCatBadge: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    resumeCatBadgeImg: {
      width: '100%',
      height: '100%',
    },
    resumeCatChip: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.14)',
    },
    resumeCatChipText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: '#F5F1E8',
    },
    resumeTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: isSmallPhone ? 22 : 25,
      lineHeight: isSmallPhone ? 27 : 30,
      color: '#F5F1E8',
      marginTop: 12,
      maxWidth: '78%',
    },
    resumeAuthor: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: '#BFD6D1',
      marginTop: 4,
    },
    resumeProgressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 14,
      maxWidth: '82%',
    },
    resumeTrack: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: 'rgba(255,255,255,0.2)',
      overflow: 'hidden',
    },
    resumeTrackFill: {
      height: '100%',
      borderRadius: 3,
      backgroundColor: colors.dawn,
    },
    resumePercent: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13,
      color: 'rgba(245,241,232,0.85)',
    },
    resumeActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 18,
    },
    resumeReadBtn: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: colors.dawn,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    resumeReadText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 17,
      color: '#2A1E08',
    },
    resumeListenBtn: {
      minHeight: 52,
      paddingHorizontal: 16,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.14)',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    resumeListenText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: '#F5F1E8',
    },
    featuredCard: {
      padding: 14,
      borderRadius: 18,
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 150,
      justifyContent: 'space-between',
    },
    featuredCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    featuredCardIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featuredCardIconImg: {
      width: '100%',
      height: '100%',
    },
    featuredCardTitle: {
      fontFamily: 'PlayfairDisplay_600SemiBold',
      fontSize: 16,
      lineHeight: 21,
      color: colors.text,
      marginTop: 12,
      marginBottom: 8,
    },
    dailyStrip: {
      marginHorizontal: layout.padding.horizontal,
      marginTop: -8,
      marginBottom: 20,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: 18,
      backgroundColor: colors.cardBackground,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dailyStripTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    dailyStripTitle: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 15,
      color: colors.text,
    },
    dailyStripLink: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.primaryText,
    },
    dailyStripDots: {
      flexDirection: 'row',
      gap: 6,
      marginTop: 10,
    },
    dailyStripDot: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.primaryContainer,
    },
    dailyStripFoot: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 8,
    },
    primaryActionCard: {
      marginHorizontal: layout.padding.horizontal,
      marginTop: 12,
      marginBottom: 20,
      borderRadius: layout.radius.card,
      overflow: 'hidden',
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 6,
    },
    primaryActionGradient: {
      padding: 20,
    },
    primaryActionTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      marginBottom: 16,
    },
    primaryActionIconWrap: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.25)',
    },
    primaryActionTextWrap: {
      flex: 1,
    },
    primaryActionEyebrow: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      color: 'rgba(255, 255, 255, 0.9)',
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 4,
    },
    primaryActionTitle: {
      fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: isSmallPhone ? 22 : 24,
      color: '#FFFFFF',
      lineHeight: isSmallPhone ? 26 : 28,
    },
    primaryActionSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: 14,
      color: 'rgba(255, 255, 255, 0.85)',
      lineHeight: 20,
      marginBottom: 16,
    },
    primaryActionFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    primaryActionProgress: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13,
      color: 'rgba(255, 255, 255, 0.8)',
    },
    primaryActionCta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 999,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: '#FFFFFF',
    },
    primaryActionCtaText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.primaryText,
    },
    badgeCarouselWrap: {
      marginTop: 12,
      marginBottom: 20,
    },
    badgeCarouselCard: {
      width: badgeCardWidth,
      height: badgeCardHeight,
      borderRadius: layout.radius.card,
      overflow: 'hidden',
      marginRight: badgeCardGap,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 6,
    },
    badgeCarouselCardFill: {
      flex: 1,
      padding: 20,
    },
    badgeCarouselSeeAllFill: {
      flex: 1,
      padding: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeSeeAllIconWrap: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    badgeCarouselDotsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
      marginTop: 12,
    },
    badgeCarouselDot: {
      height: 6,
      borderRadius: 3,
    },
    dailyPanelCard: {
      marginBottom: 20,
      borderRadius: layout.radius.card,
      borderWidth: 2,
      overflow: 'hidden',
    },
    dailyPanelHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    dailyPanelHeaderMain: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    dailyPanelTitle: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14,
      color: colors.text,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      marginBottom: 2,
    },
    dailyPanelSub: {
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      color: colors.textSecondary,
    },
    dailyPanelStoriesWrap: {
      paddingHorizontal: 12,
      paddingBottom: 12,
      gap: 8,
    },
    dailyStoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: colors.backgroundDark || colors.cardBackground,
      gap: 12,
    },
    dailyStoryRowClicked: {
      backgroundColor: isDark ? `${colors.primary}18` : `${colors.primary}0D`,
    },
    dailyStoryRowCollapsed: {
      paddingVertical: 12,
    },
  });

  return (
    <SafeAreaView edges={showHorizonHome ? ['left', 'right'] : ['top', 'left', 'right']} style={styles.safe}>
      {/* Always mounted: the base status bar entry, also underneath HomeDaily's own. */}
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      {showHorizonHome ? (
        <HomeDaily
          status={dailyStatus}
          story={activeStory}
          dailyStory={dailyStory}
          isDiscovery={isDiscoveryCard}
          cardState={activeCardState}
          dailyState={dailyCardState}
          progress={activeProgress}
          hasConversation={dailyView.hasConversation}
          isSaved={Boolean(activeStoryId && isStorySavedForLater(activeStoryId))}
          canGoBack={Boolean(homePin?.history?.length)}
          isDiscovering={isDiscovering}
          discoveryNotice={discoveryNotice}
          view={dailyView}
          getTopicLabel={(story) => toPascalCase(t(story.parent_cat || story.cat, lang) || '')}
          onRead={readHomeStory}
          onToggleSave={(story) => toggleReadLater(story.story_id)}
          onDiscover={discoverStory}
          onPrevious={() => homePin && moveHomeCard(pinWithPrevious(homePin), ANALYTICS_EVENTS.HOME_STORY_PREVIOUS_SELECTED)}
          onReturnDaily={() => homePin && moveHomeCard(pinWithDaily(homePin), ANALYTICS_EVENTS.HOME_DAILY_STORY_RETURNED)}
          onUseInConversation={(story) => {
            trackEvent(ANALYTICS_EVENTS.HOME_CONVERSATION_OPENED, homeStoryEvent(story));
            navigation.navigate('UseInConversation', { story, entrySource: isDiscoveryCard ? 'home_discovery' : 'home_daily' });
          }}
          onUndoUsed={undoConversationUse}
          onOpenStory={(story, source) => openStory(story, { source })}
          onOpenLibrary={() => navigation.navigate('LibraryTab', { screen: 'LibraryHome', params: { tab: 'stories' } })}
          onOpenPath={openHomePath}
          onSetReminder={showReminderOffer ? () => navigation.navigate('ReadingReminder') : undefined}
          onRetry={refreshStories}
          scrollToTop={Boolean(!isDiscoveryCard && isDailyComplete && homePin && !homePin.completionSeen)}
          onScrolledToTop={markDailyCompletionSeen}
        />
      ) : (
      <>
      <DawnGlow strength={0.8} top={-insets.top} height={380 + insets.top} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={({ nativeEvent }) => handleLoadMore(nativeEvent)}
        onMomentumScrollEnd={({ nativeEvent }) => handleLoadMore(nativeEvent)}
        scrollEventThrottle={100}
      >
        {/* Header */}
        <View style={styles.homeHeader}>
          <View style={styles.brandLogo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerDate} numberOfLines={1}>{todayDateLabel}</Text>
              <Text
                style={styles.brandLogoText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >{greetingName}</Text>
            </View>
          </View>
          {streak > 0 && (
            <View style={styles.streakPill} accessibilityLabel={`${streak}`}>
              <Ionicons name="flame" size={16} color={colors.dawn} />
              <Text style={styles.streakPillText}>{streak}</Text>
            </View>
          )}
          {careerHomeEnabled ? (
            <TouchableOpacity
              style={styles.headerBadgeWrap}
              onPress={() => navigation.navigate('ProgressTab')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t(career.isPathSelectionDue ? 'career.choosePathTitle' : career.profileTitle, lang)}
            >
              <View style={{ width: 42, height: 42, borderRadius: 21, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainerHigh }}>
                <Ionicons name={career.isPathSelectionDue ? 'compass-outline' : career.activePath ? getCareerPathIconName(career.activePath) : 'ribbon-outline'} size={20} color={colors.primaryText} />
              </View>
            </TouchableOpacity>
          ) : doneCount < personalizedTarget && (
            <TouchableOpacity
              style={styles.headerBadgeWrap}
              onPress={() => navigation.navigate('ProgressTab')}
              activeOpacity={0.85}
            >
              <View style={{ width: 42, height: 42, borderRadius: 21, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceContainerHigh }}>
                <Ionicons name="trophy-outline" size={20} color={colors.rewardText} />
              </View>
              <Text style={styles.headerBadgeSub}>{badgeProgressInfo.earned}/{badgeProgressInfo.total}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('searchPlaceholder', lang)}
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            accessibilityLabel={t('searchInputAccessibility', lang)}
          />
          {searchQuery.trim().length > 0 && (
            <TouchableOpacity
              style={styles.searchClearBtn}
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel={t('searchClearAccessibility', lang)}
            >
              <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {isOffline && stories.length > 0 && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 8,
            marginHorizontal: layout.padding.horizontal, marginBottom: 12,
            paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
            backgroundColor: colors.primaryContainer,
          }}>
            <Ionicons name="cloud-offline-outline" size={17} color={colors.primaryText} />
            <Text style={{ flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12.5, color: colors.text }}>
              {t('homeOfflineStoriesNotice', lang)}
            </Text>
          </View>
        )}

        {!loading && isSearchActive && (
          <Text style={styles.searchResultLine}>
            {`${sortedStories.length} ${t('foundStories', lang)}`}
          </Text>
        )}

        {loading && <HomeLoadingState colors={colors} layout={layout} isDark={isDark} />}

        {/* Resume card: last unfinished story. Fixed at the top, never follows the category filter. */}
        {!loading && !isSearchActive && resumeItem && (() => {
          const rs = resumeItem.story;
          const rsCatRaw = rs.parent_cat_raw || rs.parent_cat || rs.cat;
          const rsCat = toPascalCase(t(rs.parent_cat || rs.cat, lang) || '');
          const rsPill = getCategoryPillImage(rsCatRaw, isDark);
          const rsMins = Number(rs.min || rs.possible_read_minutes) || personalizedMinutes;
          const rsLeft = Math.max(1, Math.ceil(rsMins * (1 - resumeItem.percent / 100)));
          return (
            <View style={styles.resumeCard}>
              <HeroSun color={colors.dawn} />
              <Text style={styles.resumeEyebrow}>{toUpperFor(t('libraryContinueTitle', lang), lang)}</Text>
              <View style={styles.resumeCatRow}>
                <View style={styles.resumeCatBadge}>
                  {rsPill.source ? <Image source={rsPill.source} style={styles.resumeCatBadgeImg} resizeMode="contain" /> : null}
                </View>
                {rsCat ? (
                  <View style={styles.resumeCatChip}>
                    <Text style={styles.resumeCatChipText} numberOfLines={1}>{rsCat}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.resumeTitle} numberOfLines={3}>{rs.title}</Text>
              {rs.author ? <Text style={styles.resumeAuthor} numberOfLines={1}>{rs.author}</Text> : null}
              <View style={styles.resumeProgressRow}>
                <View style={styles.resumeTrack}>
                  <View style={[styles.resumeTrackFill, { width: `${resumeItem.percent}%` }]} />
                </View>
                <Text style={styles.resumePercent}>{t('home_resume_remaining', lang, { count: rsLeft })}</Text>
              </View>
              <View style={styles.resumeActions}>
                <TouchableOpacity
                  style={styles.resumeReadBtn}
                  onPress={() => openStory(rs, { source: 'home_resume' })}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home_resume_continue', lang)}: ${rs.title}`}
                >
                  <Text style={styles.resumeReadText}>{t('home_resume_continue', lang)}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.resumeListenBtn}
                  onPress={() => openStory(rs, { source: 'home_resume', params: { autoPlayAudio: true } })}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home_resume_listen', lang)}: ${rs.title}`}
                >
                  <Ionicons name="headset-outline" size={20} color="#F5F1E8" />
                  <Text style={styles.resumeListenText}>{t('home_resume_listen', lang)}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}

        {!loading && !isSearchActive && !resumeItem && sortedStories.length > 0 && !primaryHomeAction.isBadgeCard && (() => {
          // Banner takes the active category colour (B2). On "All" it keeps the
          // brand gold; on a category it shifts from a lighter tone (top-left)
          // to the accent (bottom-right) for soft depth.
          const isAllFilter = activeFilter === 'all';
          const activeCatItem = visibleCategoriesList.find((item) => item.key === activeFilter);
          const activeCatTheme = getCategoryTheme(activeCatItem?.rawName || activeCatItem?.label, isDark);
          const isCareer = primaryHomeAction.isCareerCard;
          // Soft light banner artwork in light mode (category); dark mode
          // falls back to a coloured gradient. The badge card has its own block
          // further down, so this card never renders a badge.
          // "All" and the career card sit on the brand accent's soft container
          // (both modes): calm tinted surface, dark text and one filled CTA.
          // Category filters keep their category artwork / gradient.
          // Kategori filtresi kartın görünümünü değiştirmez: her zaman marka yüzeyi.
          const useAccentSurface = true;
          const useBannerImage = !isDark && !useAccentSurface;
          // Only read when the card is not on the accent surface, i.e. a
          // category filter is active.
          const accentColor = activeCatTheme.accent;
          const bannerCtaColor = accentColor;
          const bannerColors = useAccentSurface
            ? [colors.heroSurface, colors.heroSurface]
            : [activeCatTheme.borderColor, activeCatTheme.accent];
          const bannerSource = getCategoryBanner(activeCatItem?.rawName || activeCatItem?.label).source;
          // Dark mode fills the card with a gradient (no banner image). The gold/
          // accent fills are light, so hardcoded white text fails contrast. Derive
          // the text colour from the lighter gradient stop via readableTextOn().
          const relLum = (hex) => {
            if (typeof hex !== 'string' || hex[0] !== '#') return 1;
            let h = hex.slice(1);
            if (h.length === 3) h = h.split('').map((c) => c + c).join('');
            if (h.length !== 6) return 1;
            const ch = (s) => {
              const v = parseInt(s, 16) / 255;
              return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * ch(h.slice(0, 2)) + 0.7152 * ch(h.slice(2, 4)) + 0.0722 * ch(h.slice(4, 6));
          };
          const fillRef = relLum(bannerColors[0]) >= relLum(bannerColors[1]) ? bannerColors[0] : bannerColors[1];
          const onFill = readableTextOn(fillRef);
          const isDarkText = onFill === '#1A1A1A';
          const onFillSoft = isDarkText ? 'rgba(26,26,26,0.72)' : 'rgba(255,255,255,0.85)';
          const onFillFaint = isDarkText ? 'rgba(26,26,26,0.6)' : 'rgba(255,255,255,0.8)';

          const onLightSurface = useBannerImage;
          const onHero = useAccentSurface;
          const titleColor = onHero ? '#F5F1E8' : (onLightSurface ? colors.text : onFill);
          const eyebrowColor = onHero ? colors.dawn : (useBannerImage ? accentColor : onFillSoft);
          const subColor = onHero ? 'rgba(245,241,232,0.78)' : (onLightSurface ? colors.textSecondary : onFillSoft);
          const progressColor = onHero ? 'rgba(245,241,232,0.8)' : (useBannerImage ? accentColor : onFillFaint);
          const iconWrapBg = useAccentSurface
            ? 'rgba(255,255,255,0.14)'
            : (useBannerImage ? colors.surfaceContainerLowest : (isDarkText ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.25)'));
          const iconColor = onHero ? colors.dawn : (useBannerImage ? accentColor : onFill);
          // CTA: filled accent on the accent surface; white pill on artwork.
          const ctaBg = onHero ? colors.dawn : (isDark ? colors.background : colors.surfaceContainerLowest);
          const ctaTextColor = onHero ? '#2A1E08' : bannerCtaColor;

          const bannerInner = (
            <>
              {onHero && <HeroSun color={colors.dawn} />}
              <View style={styles.primaryActionTop}>
                <View style={[styles.primaryActionIconWrap, { backgroundColor: iconWrapBg }]}>
                  <Ionicons name={primaryHomeAction.icon} size={26} color={iconColor} />
                </View>
                <View style={styles.primaryActionTextWrap}>
                  <Text style={[styles.primaryActionEyebrow, { color: eyebrowColor }]}>{toUpperFor(primaryHomeAction.eyebrow, lang)}</Text>
                  <Text
                    style={[styles.primaryActionTitle, { color: titleColor }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.88}
                  >
                    {primaryHomeAction.title}
                  </Text>
                </View>
              </View>
              <Text style={[styles.primaryActionSub, { color: subColor }]} numberOfLines={2}>{primaryHomeAction.sub}</Text>

              {isCareer ? (
                <View style={styles.primaryActionFooter}>
                  <Text style={[styles.primaryActionProgress, { color: progressColor }]}>{primaryHomeAction.progressLabel}</Text>
                  <View style={[styles.primaryActionCta, { backgroundColor: ctaBg }]}>
                    <Text style={[styles.primaryActionCtaText, { color: ctaTextColor }]}>{primaryHomeAction.cta}</Text>
                    <Ionicons name="arrow-forward" size={16} color={ctaTextColor} />
                  </View>
                </View>
              ) : (
                <View style={styles.primaryActionFooter}>
                  <Text style={[styles.primaryActionProgress, { color: progressColor }]}>{doneCount} / {Math.max(personalizedTarget, 1)}</Text>
                  <View style={[styles.primaryActionCta, { backgroundColor: ctaBg }]}>
                    <Text style={[styles.primaryActionCtaText, { color: ctaTextColor }]}>{primaryHomeAction.cta}</Text>
                    <Ionicons name="arrow-forward" size={16} color={ctaTextColor} />
                  </View>
                </View>
              )}
            </>
          );

          return (
          <TouchableOpacity
            style={styles.primaryActionCard}
            onPress={openPrimaryHomeAction}
            activeOpacity={0.86}
            accessibilityRole="button"
          >
            {useBannerImage ? (
              <ImageBackground
                source={bannerSource}
                resizeMode="cover"
                style={styles.primaryActionGradient}
                imageStyle={{ borderRadius: layout.radius.card }}
              >
                {bannerInner}
              </ImageBackground>
            ) : (
              <LinearGradient
                colors={bannerColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryActionGradient}
              >
                {bannerInner}
              </LinearGradient>
            )}
          </TouchableOpacity>
          );
        })()}

        {/* Badge journey carousel — replaces the single primary card once the
            daily goal is complete. Peek carousel: each card is ~88% of the
            screen width so the next card's edge shows, inviting a swipe. */}
        {!loading && !isSearchActive && sortedStories.length > 0 && primaryHomeAction.isBadgeCard && (() => {
          const safeBadgeIndex = Math.min(badgeCardIndex, badgeCarouselItems.length - 1);
          return (
          <View style={styles.badgeCarouselWrap}>
            <ScrollView
              ref={badgeScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={badgeCardWidth + badgeCardGap}
              decelerationRate="fast"
              onScroll={handleBadgeScroll}
              scrollEventThrottle={16}
              contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal }}
            >
              {badgeCarouselItems.map((item, index) => {
                const isLast = index === badgeCarouselItems.length - 1;
                const cardStyle = [styles.badgeCarouselCard, isLast && { marginRight: 0 }];

                if (item.type === 'seeAll') {
                  const seeAllStart = colors.ctaGradientStart || colors.primary;
                  const seeAllEnd = colors.ctaGradientEnd || colors.primaryContainer;
                  const seeAllTextColors = getBadgeCardTextColors(seeAllStart, seeAllEnd, false, seeAllEnd);
                  const seeAllIconBg = seeAllTextColors.isDarkText ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.25)';
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={cardStyle}
                      activeOpacity={0.86}
                      onPress={() => navigation.navigate('ProgressTab')}
                      accessibilityRole="button"
                      accessibilityLabel={t('home_badge_see_all_title', lang)}
                    >
                      <LinearGradient
                        colors={[seeAllStart, seeAllEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.badgeCarouselSeeAllFill}
                      >
                        <View style={[styles.badgeSeeAllIconWrap, { backgroundColor: seeAllIconBg }]}>
                          <Ionicons name="arrow-forward" size={24} color={seeAllTextColors.titleColor} />
                        </View>
                        <Text style={[styles.primaryActionTitle, { color: seeAllTextColors.titleColor, fontSize: isSmallPhone ? 18 : 20, textAlign: 'center' }]}>
                          {t('home_badge_see_all_title', lang)}
                        </Text>
                        <Text style={[styles.primaryActionSub, { color: seeAllTextColors.subColor, textAlign: 'center', marginBottom: 0 }]} numberOfLines={2}>
                          {t('home_badge_see_all_sub', lang)}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                }

                const { badge } = item;
                const badgeCardColors = getBadgeColors(badge.id, isDark);
                const badgeCardAccent = badgeCardColors.end || colors.primary;
                const useBannerImageForCard = !isDark;
                const badgeCardBannerSource = getBadgeBanner(badge.id).source;
                const cardTextColors = getBadgeCardTextColors(badgeCardColors.start, badgeCardColors.end, useBannerImageForCard, badgeCardAccent);

                const cardInner = (
                  <>
                    <View style={styles.primaryActionTop}>
                      <View style={[styles.primaryActionTextWrap, { maxWidth: '50%' }]}>
                        <Text style={[styles.primaryActionEyebrow, { color: cardTextColors.eyebrowColor }]}>{toUpperFor(t('home_badge_journey_label', lang), lang)}</Text>
                        <Text style={[styles.primaryActionTitle, { color: cardTextColors.titleColor }]}>{t(badge.titleKey, lang)}</Text>
                      </View>
                    </View>
                    <Text style={[styles.primaryActionSub, { color: cardTextColors.subColor, maxWidth: '50%' }]} numberOfLines={2}>
                      {t(badge.descKey, lang)}
                    </Text>
                    <View style={[styles.primaryActionFooter, { alignItems: 'center', justifyContent: 'flex-start' }]}>
                      <View style={{ width: '50%', marginRight: 6 }}>
                        <View style={{ height: 6, backgroundColor: cardTextColors.progressTrackBg, borderRadius: 3, overflow: 'hidden' }}>
                          <View style={{ width: `${badge.ratio * 100}%`, height: '100%', backgroundColor: cardTextColors.progressColor }} />
                        </View>
                      </View>
                      <Text style={[styles.primaryActionProgress, { color: cardTextColors.progressColor }]}>
                        {badge.current} / {badge.target}
                      </Text>
                    </View>
                  </>
                );

                return (
                  <TouchableOpacity
                    key={item.key}
                    style={cardStyle}
                    activeOpacity={0.86}
                    onPress={() => openBadgeModal(badge)}
                    accessibilityRole="button"
                    accessibilityLabel={t(badge.titleKey, lang)}
                  >
                    {useBannerImageForCard ? (
                      <ImageBackground
                        source={badgeCardBannerSource}
                        resizeMode="cover"
                        style={styles.badgeCarouselCardFill}
                        imageStyle={{ borderRadius: layout.radius.card }}
                      >
                        {cardInner}
                      </ImageBackground>
                    ) : (
                      <LinearGradient
                        colors={[badgeCardColors.start, badgeCardColors.end]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.badgeCarouselCardFill}
                      >
                        {cardInner}
                      </LinearGradient>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {badgeCarouselItems.length > 1 && (
              <View style={styles.badgeCarouselDotsRow}>
                {badgeCarouselItems.map((item, idx) => {
                  const isActive = idx === safeBadgeIndex;
                  const activeColor = item.type === 'badge'
                    ? (getBadgeColors(item.badge.id, isDark).end || colors.primary)
                    : colors.primary;
                  const inactiveColor = isDark ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.16)';
                  return (
                    <View
                      key={`dot-${item.key}`}
                      style={[
                        styles.badgeCarouselDot,
                        { width: isActive ? 18 : 6, backgroundColor: isActive ? activeColor : inactiveColor },
                      ]}
                    />
                  );
                })}
              </View>
            )}
          </View>
          );
        })()}

        {/* Daily progress strip: today's goal, streak and next badge in one row */}
        {!loading && !isSearchActive && sortedStories.length > 0 && (
          <TouchableOpacity
            style={styles.dailyStrip}
            onPress={() => navigation.navigate('ProgressTab')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t('home_daily_strip_title', lang, { done: doneCount, total: Math.max(personalizedTarget, 1) })}
          >
            <View style={styles.dailyStripTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {doneCount >= Math.max(personalizedTarget, 1) && (
                  <Albi pose={isDark ? 'gece' : 'tamamlama'} size={36} />
                )}
                <Text style={styles.dailyStripTitle}>
                  {t('home_daily_strip_title', lang, { done: doneCount, total: Math.max(personalizedTarget, 1) })}
                </Text>
              </View>
              <Text style={styles.dailyStripLink}>{t('home_daily_strip_link', lang)}</Text>
            </View>
            <View style={styles.dailyStripDots}>
              {Array.from({ length: Math.max(personalizedTarget, 1) }).map((_, i) => (
                <View
                  key={`strip-dot-${i}`}
                  style={[styles.dailyStripDot, i < doneCount && { backgroundColor: colors.primary }]}
                />
              ))}
            </View>
            {streak > 0 && (
              <Text style={styles.dailyStripFoot}>{t('home_daily_strip_streak', lang, { count: streak })}</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Featured Story Cards (Horizontal Scroll) */}
        {!loading && !isSearchActive && sortedStories.length > 0 && (() => {
          const featuredHidden = allFeaturedRead && isFeaturedCollapsed;
          return (
            <>
              <TouchableOpacity
                style={styles.sectionHeadingRow}
                onPress={allFeaturedRead ? toggleFeaturedCollapsed : undefined}
                activeOpacity={allFeaturedRead ? 0.7 : 1}
                disabled={!allFeaturedRead}
                accessibilityRole={allFeaturedRead ? 'button' : undefined}
                accessibilityLabel={(personalizedTarget === 1 ? t('home_featured_section_title_one', lang) : t('home_featured_section_title', lang).replace('{{count}}', String(personalizedTarget)))}
                accessibilityState={allFeaturedRead ? { expanded: !featuredHidden } : undefined}
              >
                 <Text style={[styles.sectionHeading, { marginHorizontal: 0, marginTop: 0, marginBottom: 0 }]}>{(personalizedTarget === 1 ? t('home_featured_section_title_one', lang) : t('home_featured_section_title', lang).replace('{{count}}', String(personalizedTarget)))}</Text>
                 {allFeaturedRead && (
                   <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                     <View style={{
                       flexDirection: 'row',
                       alignItems: 'center',
                       gap: 4,
                       backgroundColor: `${colors.success}1A`,
                       borderRadius: 999,
                       paddingHorizontal: 10,
                       paddingVertical: 4,
                     }}>
                       <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                       <Text style={{
                         fontFamily: 'Inter_600SemiBold',
                         fontSize: 13,
                         color: colors.success,
                       }}>{featuredReadCount}/{featuredStories.length}</Text>
                     </View>
                     <Ionicons
                       name={featuredHidden ? 'chevron-down' : 'chevron-up'}
                       size={18}
                       color={colors.textSecondary}
                     />
                   </View>
                 )}
              </TouchableOpacity>
              {!featuredHidden && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={FEATURED_CARD_WIDTH + 12}
                snapToAlignment="start"
                contentContainerStyle={{ paddingHorizontal: layout.padding.horizontal, gap: 12, paddingVertical: 4 }}
              >
                {featuredStories
                  .map((story, idx) => ({ story, idx, locked: !canOpenStoryFree(story.story_id) }))
                  .sort((x, y) => Number(x.locked) - Number(y.locked))
                  .map(({ story, idx, locked: isLocked }) => {
                    const catTheme = getCategoryTheme(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
                    const storyImage = getStoryImage(story.story_id, 1, story.parent_cat_raw || story.parent_cat || story.cat);
                    const catImg = storyImage ? { source: storyImage } : getCategoryImage(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
                    const displayCat = toPascalCase(t(story.parent_cat || story.cat, lang) || '');
                    const isRead = checkIfRead(story.story_id);
                    const mins = Number(story.min || story.possible_read_minutes) || personalizedMinutes;
                    return (
                      <TouchableOpacity
                        key={`featured-${story.story_id}`}
                        style={[styles.featuredCard, { width: FEATURED_CARD_WIDTH, opacity: isLocked ? 0.7 : 1 }]}
                        activeOpacity={0.85}
                        onPress={() => {
                          if (isLocked) {
                            openPaywallFromFreeLimit('home_featured_story_locked', story.story_id);
                          } else {
                            openPersonalizedStory(story, idx);
                          }
                        }}
                      >
                        <View style={styles.featuredCardTop}>
                          <View style={[styles.featuredCardIcon, { backgroundColor: catTheme.backgroundColor }]}>
                            {catImg.source ? (
                              <Image source={catImg.source} style={styles.featuredCardIconImg} resizeMode="cover" />
                            ) : (
                              <Ionicons name="book-outline" size={22} color={catTheme.accent} />
                            )}
                          </View>
                          {isLocked ? (
                            <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
                          ) : isRead ? (
                            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                          ) : (
                            <TouchableOpacity
                              style={[styles.insightAction, { backgroundColor: `${catTheme.accent}1A` }]}
                              onPress={() => navigation.navigate('UseInConversation', { story })}
                              activeOpacity={0.86}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              accessibilityRole="button"
                              accessibilityLabel={t('story_detail_use_cta', lang)}
                            >
                              <Ionicons name="chatbubble-ellipses-outline" size={18} color={catTheme.accent} />
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text numberOfLines={3} style={styles.featuredCardTitle}>{story.title}</Text>
                        <Text numberOfLines={1} style={styles.insightMeta}>
                          <Text style={{ color: catTheme.textColor, fontFamily: 'Inter_600SemiBold' }}>{displayCat}</Text>
                          {`  ·  ${mins} ${t('minLabel', lang)}`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </ScrollView>
              )}
            </>
          );
        })()}

        {/* Category Pills */}
        {!loading && !isSearchActive && (
          <>
            <Text style={[styles.sectionLabel, { paddingHorizontal: layout.padding.horizontal }]}>
              {toUpperFor(categoriesLabel, lang)}
            </Text>
            <FlatList
              ref={categoryScrollRef}
              horizontal
              scrollEnabled
              data={visibleCategoriesList}
              renderItem={({ item }) => (
                <CategoryPill
                  label={item.label}
                  categoryName={item.rawName || item.label}
                  active={item.key === activeFilter}
                  inline
                  isDark={isDark}
                  activeColor={item.key === 'all' ? colors.primary : undefined}
                  activeTextColor={item.key === 'all' ? colors.onPrimary : undefined}
                  onPress={() => setActiveFilter(item.key)}
                />
              )}
              keyExtractor={(item) => String(item.key)}
              contentContainerStyle={{ gap: 8, paddingHorizontal: layout.padding.horizontal }}
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 12, marginBottom: 4 }}
              scrollToOverflowEnabled={true}
            />
          </>
        )}

        {!loading && !isSearchActive && <Text style={[styles.sectionLabel, { paddingHorizontal: layout.padding.horizontal }]}>{toUpperFor(allStoriesLabel, lang)}</Text>}
        
        <View style={{ paddingHorizontal: layout.padding.horizontal }}>
          {loading ? null : sortedStories.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconWrap}>
                <Ionicons
                  name={isSearchActive ? 'search-outline' : 'library-outline'}
                  size={30}
                  color={colors.primaryText || colors.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {isSearchActive ? t('searchNoResultsTitle', lang) : t('noStoriesTitle', lang)}
              </Text>
              <Text style={styles.emptyBody}>
                {isSearchActive ? t('searchNoResultsSub', lang) : t('noStoriesBody', lang)}
              </Text>
              {isSearchActive ? (
                <TouchableOpacity
                  style={styles.searchEmptyButton}
                  onPress={() => setSearchQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel={t('searchClearAccessibility', lang)}
                >
                  <Text style={styles.searchEmptyButtonText}>{t('searchClearAccessibility', lang)}</Text>
                </TouchableOpacity>
              ) : activeFilter !== 'all' ? (
                <TouchableOpacity
                  style={styles.searchEmptyButton}
                  onPress={() => setActiveFilter('all')}
                  accessibilityRole="button"
                  accessibilityLabel={t('noStoriesShowAll', lang)}
                >
                  <Text style={styles.searchEmptyButtonText}>{t('noStoriesShowAll', lang)}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <>
              {/* Daily recommendations panel hidden for this visual */}
              {false && personalizedStories.length > 0 && (() => {
                const panelStories = personalizedStories;
                const isDailyComplete = doneCount >= panelStories.length;
                const panelTheme = getCategoryTheme(panelStories[0]?.parent_cat_raw || panelStories[0]?.parent_cat || panelStories[0]?.cat, isDark);
                return (
                  <View style={[styles.dailyPanelCard, { borderColor: panelTheme.borderColor, backgroundColor: panelTheme.backgroundColor }]}>
                    <TouchableOpacity
                      style={styles.dailyPanelHeader}
                      onPress={() => {
                        const nextCollapsed = !isDailyPanelCollapsed;
                        setIsDailyPanelCollapsed(nextCollapsed);
                        persistDailyPanelState(dailyClickedIds, nextCollapsed);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.dailyPanelHeaderMain}>
                        <DailyProgressRing
                          done={doneCount}
                          total={panelStories.length}
                          colors={colors}
                          isDark={isDark}
                          size={50}
                          onPress={() => navigation.navigate('ProgressTab')}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.dailyPanelTitle} numberOfLines={1}>
                            {toUpperFor(t('home_daily_cta', lang), lang)}
                          </Text>
                          <Text style={styles.dailyPanelSub}>{doneCount} / {panelStories.length}</Text>
                        </View>
                      </View>
                      {isDailyComplete ? (
                        <Ionicons name="checkmark-circle" size={20} color={panelTheme.accent} style={{ marginLeft: 8 }} />
                      ) : (
                        <Ionicons
                          name={isDailyPanelCollapsed ? 'chevron-down-outline' : 'chevron-up-outline'}
                          size={18}
                          color={panelTheme.accent}
                          style={{ marginLeft: 8 }}
                        />
                      )}
                    </TouchableOpacity>

                    {isDailyPanelCollapsed && isDailyComplete && (
                      <View style={styles.dailyPanelStoriesWrap}>
                        {panelStories.map((story) => {
                          const storyTheme = getCategoryTheme(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
                          return (
                            <TouchableOpacity
                              key={`collapsed-${story.story_id}`}
                              style={[
                                styles.dailyStoryRow,
                                styles.dailyStoryRowCollapsed,
                                styles.dailyStoryRowClicked,
                                { borderWidth: 1, borderColor: storyTheme.borderColor, backgroundColor: storyTheme.backgroundColor },
                              ]}
                              onPress={() => openStory(story, { source: 'home_daily_panel_locked' })}
                              activeOpacity={0.75}
                            >
                              <Ionicons name="book-outline" size={16} color={storyTheme.accent} />
                              <Text style={{ flex: 1, fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 14, color: colors.text, lineHeight: 20 }} numberOfLines={2}>
                                {story.title}
                              </Text>
                              <Ionicons name="checkmark-circle" size={16} color={storyTheme.accent} />
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}

                    {!isDailyPanelCollapsed && !isDailyComplete && (
                      <View style={styles.dailyPanelStoriesWrap}>
                        {panelStories.map((story, storyIdx) => {
                          const isClicked = dailyClickedIds.has(String(story.story_id)) || historySet.has(String(story.story_id));
                          // Locked purely by the persisted daily quota. Tapping a
                          // locked row must not unlock it — it opens the paywall.
                          const isLocked = !canOpenStoryFree(story.story_id);
                          const isFirst = storyIdx === 0;
                          const dailyStoryTheme = getCategoryTheme(story.parent_cat_raw || story.parent_cat || story.cat, isDark);
                          return (
                            <View key={story.story_id}>
                              <TouchableOpacity
                                style={[styles.dailyStoryRow, isClicked && styles.dailyStoryRowClicked]}
                                onPress={() => isLocked
                                  ? openPaywallFromFreeLimit('home_daily_panel_locked', story.story_id)
                                  : handleDailyStoryPress(story, panelStories.length)
                                }
                                activeOpacity={0.7}
                              >
                                <Ionicons
                                  name={isClicked ? 'checkmark-circle' : 'chatbubbles-outline'}
                                  size={18}
                                  color={isClicked ? colors.primary : colors.primary}
                                />
                                <View style={{ flex: 1 }}>
                                  <Text style={{ fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 14, color: colors.text, lineHeight: 20 }} numberOfLines={2}>
                                    {story.title}
                                  </Text>
                                  <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                                    <Text style={{ color: dailyStoryTheme.textColor, fontFamily: 'Inter_600SemiBold' }}>{t(story.parent_cat, lang)}</Text>
                                    {` · ${story.min} ${t('minLabel', lang)}`}
                                  </Text>
                                </View>
                                {isLocked ? (
                                  <Ionicons name="lock-closed-outline" size={16} color={colors.textSecondary} />
                                ) : (
                                  <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                                )}
                              </TouchableOpacity>
                              {isFirst && !isClicked && !isLocked && (
                                <TouchableOpacity
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    marginTop: 6,
                                    marginBottom: 4,
                                    paddingVertical: 10,
                                    borderRadius: 10,
                                    backgroundColor: colors.primary,
                                  }}
                                  onPress={() => {
                                    trackEvent(ANALYTICS_EVENTS.USE_IN_CONVO_OPENED, {
                                      storyId: story.story_id,
                                      source: 'home_daily_panel_quick',
                                      lang,
                                    });
                                    if (isPremium && !isStoryCompleted(story.story_id)) {
                                      markStoryCompleted(story.story_id);
                                    }
                                    navigation.navigate('UseInConversation', { story });
                                  }}
                                  activeOpacity={0.85}
                                >
                                  <Ionicons name="chatbubbles" size={15} color={colors.onPrimary} />
                                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: colors.onPrimary }}>
                                    {t('home_use_today_btn', lang)}
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })()}

              {!isSearchActive && (free.length > 0 || locked.length > 0 || teaserStory || weeklyBonusStory) ? (
                <Text style={styles.readyTitle}>{t('home_ready_section_title', lang)}</Text>
              ) : null}

              {false && free.length > 0 && (
                <>
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginTop: 8,
                    marginBottom: 20,
                    gap: 12,
                  }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                    <Text style={{
                      fontFamily: 'Inter_500Medium',
                      fontSize: 11,
                      color: colors.textSecondary,
                      letterSpacing: 1.2,
                      textTransform: 'uppercase',
                    }}>
                      {toUpperFor(t('home_more_stories', lang), lang)}
                    </Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
                  </View>
                  <StoryCard 
                    story={free[0]} 
                    type="hero" 
                    hideCategory={activeFilter !== 'all'}
                    isRead={checkIfRead(free[0].story_id)}
                    onPress={() => openStory(free[0], { source: 'home_featured_story_locked' })}
                    onUseInConversation={() => navigation.navigate('UseInConversation', { story: free[0] })}
                  />
                </>
              )}

              <View style={styles.storyGrid}>
                {gridEntries.map((entry) => {
                  if (isAdSlot(entry)) return <NativeAdCard key={entry.key} lang={lang} compact />;
                  const { story } = entry;
                  if (entry.kind === 'bonus') {
                    return (
                      <StoryCard
                        key={entry.key}
                        story={story}
                        type="ready"
                        hideCategory={activeFilter !== 'all'}
                        supportText={t('homeFreemiumWeeklyBonusHint', lang)}
                        isRead={checkIfRead(story.story_id)}
                        onPress={() => openStory(story, { source: 'home_weekly_bonus', bypassQuota: true })}
                      />
                    );
                  }
                  if (entry.kind === 'teaser') {
                    return (
                      <StoryCard
                        key={entry.key}
                        story={story}
                        type="ready"
                        locked
                        hideCategory={activeFilter !== 'all'}
                        supportText={t('homeFreemiumTeaserHint', lang)}
                        onPress={() => openPaywallFromFreeLimit('home_feed_teaser', story.story_id)}
                      />
                    );
                  }
                  if (entry.kind === 'locked') {
                    return (
                      <StoryCard
                        key={entry.key}
                        story={story}
                        type="ready"
                        locked
                        supportText={t('homeFreemiumPremiumBenefit', lang)}
                        hideCategory={activeFilter !== 'all'}
                        onPress={() => openPaywallFromFreeLimit('home_feed_locked', story.story_id)}
                      />
                    );
                  }
                  return (
                    <StoryCard
                      key={entry.key}
                      story={story}
                      type="ready"
                      hideCategory={activeFilter !== 'all'}
                      isRead={checkIfRead(story.story_id)}
                      onPress={() => openStory(story, { source: 'home_feed_locked' })}
                      onUseInConversation={() => navigation.navigate('UseInConversation', { story })}
                    />
                  );
                })}
              </View>
            </>
          )}
        </View>

        {isFetchingMore && (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
             <Animated.View style={{ transform: [{ rotateY: spin }] }}>
               <Ionicons name="book-outline" size={32} color={colors.primaryText} />
             </Animated.View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
      </>
      )}

      {/* FAB */}
      {(personalizedStories.length > 0 || (sortedStories && sortedStories.length > 0)) && (
          null
        )}

      {/* Profile prompt: rendered in-screen instead of a native <Modal>. On iOS the
          native Modal could end up "presented" but never drawn (e.g. when another
          modal was on screen at the same time), leaving an invisible layer that
          swallowed every touch and scroll on this tab. */}
      {!showHorizonHome && showProfilePrompt && (
        <View style={{
          ...StyleSheet.absoluteFillObject,
          zIndex: 10,
          elevation: 10,
          backgroundColor: colors.modalOverlay,
          justifyContent: 'center',
          paddingHorizontal: layout.padding.horizontal,
        }}>
          <View style={{
            backgroundColor: colors.modalSurface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 18,
            gap: 10,
          }}>
            <Text style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: colors.text }}>
              {t('home_profile_prompt_title', lang)}
            </Text>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, color: colors.textSecondary }}>
              {t('home_profile_prompt_body', lang)}
            </Text>

            <TextInput
              value={profileNameInput}
              onChangeText={setProfileNameInput}
              placeholder={t('home_profile_name_placeholder', lang)}
              placeholderTextColor={colors.textSecondary}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                color: colors.text,
                fontFamily: 'Inter_400Regular',
                backgroundColor: colors.backgroundDark,
              }}
            />


            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <TouchableOpacity onPress={skipProfilePrompt} style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
                <Text style={{ fontFamily: 'Inter_500Medium', color: colors.textSecondary }}>
                  {t('home_profile_prompt_later', lang)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveProfilePrompt} style={{ backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
                <Text style={{ fontFamily: 'Inter_500Medium', color: colors.onPrimary }}>
                  {t('home_profile_prompt_save', lang)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Ad or Premium Sheet */}
      <AdOrPremiumSheet
        visible={adSheet.visible}
        onClose={() => {
          trackEvent(ANALYTICS_EVENTS.AD_OR_PREMIUM_CHOICE, { source: adSheet.source, choice: 'dismiss' });
          setAdUnavailable(false);
          setAdSheet({ visible: false, source: null, storyId: null });
        }}
        onDismiss={flushPendingRewarded}
        onWatchAd={handleWatchAd}
        onGoPremium={handleAdSheetGoPremium}
        adUnavailable={adUnavailable}
        isAdLoading={isAdLoading}
        lang={lang}
      />
    </SafeAreaView>
  );
};

export default HomeScreen;
