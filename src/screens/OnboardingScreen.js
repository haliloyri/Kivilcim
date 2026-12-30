import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { DAILY_PALETTE, DAILY_TYPE } from '../theme/theme';
import { t } from '../locales/i18n';
import { toUpperFor } from '../utils/locale';
import { toLocalDay } from '../utils/localDate';
import { topicIconFor } from '../utils/libraryData';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import LucideIcon from '../components/icons/LucideIcon';
import { getDailyArt } from '../components/home/HomeDaily';
import { REMINDER_OFFER_KEY } from './ReadingReminderScreen';

// First run only (Albor flow kit, screens 01-03): one short sample story, then
// an optional topic choice. The name and the reading reminder are not asked
// here; both live in Profile.

const PROFILE_INFO_PROMPT_SEEN_KEY = '@albor_profile_info_prompt_seen';
// Read and cleared once by AppNavigator, after the reader finishes their first
// story (not when the main stack mounts).
export const PENDING_ONBOARDING_PAYWALL_KEY = '@albor_pending_onboarding_paywall';
// { storyId, day }: Home does not offer the sample again as that day's story.
export const ONBOARDING_SAMPLE_KEY = '@albor_onboarding_sample';
// The Polaroid story the sample text and picture were written for.
const SAMPLE_STORY_ID = '1321';

// Readable names in the funnel, so a step change doesn't silently reinterpret
// historical events.
const STEP_NAMES = { first: 'welcome', topics: 'categories' };
const LANGUAGE_OPTIONS = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
];
const COMPASS = {
  light: require('../../assets/onboarding/compass-light.webp'),
  dark: require('../../assets/onboarding/compass-dark.webp'),
};
const COMPASS_RATIO = 1170 / 447;
const HERO_ASPECT = 1.3;
const MIN_HERO = 120;
const HERO_FADE = 80;
const HEADER_HEIGHT = 50;
const TOPIC_GAP = 10;
const SELECTED_TOPIC = { light: '#FFE8D6', dark: '#3A2F2D' };

const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };
const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);
const type = (role) => {
  const [fontFamily, fontSize, lineHeight] = DAILY_TYPE[role];
  return { fontFamily, fontSize, lineHeight };
};

/** The horizontal Albor logo from the kit (albor-light.svg / albor-dark.svg). */
const Wordmark = ({ height, ink }) => (
  <Svg width={(height * 1980) / 550} height={height} viewBox="0 0 1980 550" {...hidden}>
    <Path fill="#FFA447" d="M63 2H415Q477 2 477 64V520Q477 560 439 545L249 432Q239 426 229 432L39 545Q1 560 1 520V64Q1 2 63 2Z" />
    <Path fill="#172B44" d="M156 285a83 83 0 0 1 166 0Z" />
    <Path fill="none" stroke="#172B44" strokeWidth={35} strokeLinecap="round" d="M239 89V152M128 141L162 178M350 141L316 178M71 233L117 242M407 233L361 242M94 315H384" />
    <Path
      fill={ink}
      fillRule="evenodd"
      transform="translate(-112 -88)"
      d="M635 547V522Q668 518 678 489L815 145H873L1015 488Q1026 518 1056 522V547H872V522Q922 517 907 486L882 425H753L730 486Q717 519 771 522V547Z M768 386H867L816 254Z M1050 168V145L1161 115L1178 119V490Q1178 517 1215 522V547H1061V522Q1081 516 1081 493V192Q1081 172 1050 168Z M1206 168V145L1317 115L1335 119V300C1392 231 1529 259 1529 404C1529 549 1380 589 1284 527L1258 549H1237V192Q1237 171 1206 168Z M1335 335V487C1367 548 1431 530 1431 419C1431 325 1378 300 1335 335Z M1537 410C1537 319 1602 264 1687 264C1775 264 1837 319 1837 410C1837 502 1775 555 1687 555C1602 555 1537 502 1537 410Z M1633 410C1633 477 1651 521 1687 521C1722 521 1740 477 1740 410C1740 343 1722 298 1687 298C1651 298 1633 343 1633 410Z M1842 314V292L1951 264L1968 268V316C1986 283 2009 264 2039 264C2107 264 2106 363 2046 363C2013 363 2016 329 1996 329Q1981 329 1969 363V490Q1969 517 2015 522V547H1842V522Q1876 517 1876 490V342Q1876 320 1842 314Z"
    />
  </Svg>
);

const PrimaryButton = ({ label, onPress, busy, c, testID }) => (
  <Pressable
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled: busy, busy }}
    disabled={busy}
    onPress={onPress}
    style={(state) => [styles.primary, { backgroundColor: c.primary }, pressed(state)]}
  >
    {busy
      ? <ActivityIndicator color={c.onPrimary} />
      : <Text style={[type('button'), styles.center, { color: c.onPrimary }]}>{label}</Text>}
  </Pressable>
);

const OnboardingScreen = () => {
  const { isDark, lang, setLang } = useTheme();
  const { saveOnboarding, preferences } = useUserData();
  const { parentCategories, storiesLoading, contentLang } = useStories();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale = 1 } = useWindowDimensions();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const gutter = width < 360 ? 16 : 22;

  const [step, setStep] = useState('first');
  // Topic ids as strings. Choices saved before (a restored profile) stay selected.
  const [selected, setSelected] = useState(() => (preferences?.categories || []).map(String));
  const [languageOpen, setLanguageOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Measured on the first step: the space between header and buttons, and the text in it.
  const [viewHeight, setViewHeight] = useState(0);
  const [textHeight, setTextHeight] = useState(0);
  const savingRef = useRef(false);

  useEffect(() => {
    trackEvent(ANALYTICS_EVENTS.ONBOARDING_STEP_VIEWED, { step: step === 'first' ? 0 : 1, stepName: STEP_NAMES[step], lang });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Showing the sample is not a read: nothing is written to the reading history.
  useEffect(() => {
    trackEvent(ANALYTICS_EVENTS.ONBOARDING_FIRST_STORY_SHOWN, { storyId: SAMPLE_STORY_ID, lang });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (next) => {
    Haptics.selectionAsync().catch(() => {});
    setLanguageOpen(false);
    setStep(next);
  };

  const toggleTopic = (id) => {
    Haptics.selectionAsync().catch(() => {});
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // `skipped` leaves the stored topics as they are and asks for nothing.
  const finish = async (skipped) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    Haptics.selectionAsync().catch(() => {});
    const categoryIds = skipped ? preferences?.categories || [] : selected;
    // These are read by AppNavigator and Home, which mount as soon as
    // saveOnboarding flips `isOnboarded` and this screen unmounts.
    await AsyncStorage.setItem(PENDING_ONBOARDING_PAYWALL_KEY, 'true').catch(() => {});
    await AsyncStorage.setItem(PROFILE_INFO_PROMPT_SEEN_KEY, 'true').catch(() => {});
    await AsyncStorage.setItem(
      ONBOARDING_SAMPLE_KEY,
      JSON.stringify({ storyId: SAMPLE_STORY_ID, day: toLocalDay(new Date()) }),
    ).catch(() => {});
    // No reminder window: nothing is scheduled and no permission is requested.
    // Home offers the reminder once, after the first finished story.
    await AsyncStorage.setItem(REMINDER_OFFER_KEY, 'pending').catch(() => {});
    await saveOnboarding(categoryIds, null, []);
    if (skipped) trackEvent(ANALYTICS_EVENTS.ONBOARDING_SKIPPED, { stepName: STEP_NAMES.first, lang });
    trackEvent(ANALYTICS_EVENTS.ONBOARDING_COMPLETED, {
      categoryCount: categoryIds.length, reminderWindows: [], skipped, lang,
    });
  };

  const languageLabel = LANGUAGE_OPTIONS.find((option) => option.code === lang)?.label || 'English';
  const bottomSpace = Math.max(insets.bottom, 12) + 12;

  /* ── 01: sample story ── */
  const renderFirst = () => {
    // The picture gives way first on short screens and at large text sizes.
    const fullHero = Math.min(width / HERO_ASPECT, height * 0.36) / Math.max(1, fontScale);
    const room = viewHeight && textHeight ? viewHeight - textHeight : fullHero;
    const heroHeight = Math.round(Math.min(fullHero, Math.max(room, MIN_HERO)));
    return (
      <>
        <View style={[styles.header, { paddingHorizontal: gutter }]}>
          <View accessible accessibilityRole="header" accessibilityLabel="Albor">
            <Wordmark height={28} ink={isDark ? '#FFF9EF' : '#172B44'} />
          </View>
          <Pressable
            testID="onboarding-language"
            accessibilityRole="button"
            accessibilityLabel={`${t('languageLabel', lang)}: ${languageLabel}`}
            accessibilityState={{ expanded: languageOpen }}
            onPress={() => setLanguageOpen((open) => !open)}
            hitSlop={8}
            style={(state) => [styles.language, pressed(state)]}
          >
            <LucideIcon name="Globe" size={17} color={c.muted} />
            <Text style={[styles.languageText, { color: c.title }]}>{languageLabel}</Text>
            <LucideIcon name="ChevronDown" size={16} color={c.muted} />
          </Pressable>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          onLayout={(event) => setViewHeight(event.nativeEvent.layout.height)}
        >
          <View style={{ height: heroHeight, backgroundColor: c.surface }}>
            <Image
              source={getDailyArt(SAMPLE_STORY_ID, HERO_ASPECT, isDark)}
              resizeMode="cover"
              {...hidden}
              style={{ width, height: heroHeight }}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[`${c.page}00`, c.page]}
              style={[styles.fade, { height: Math.min(HERO_FADE, heroHeight) }]}
            />
          </View>
          <View style={{ paddingHorizontal: gutter }} onLayout={(event) => setTextHeight(event.nativeEvent.layout.height)}>
            <Text style={[type('eyebrow'), styles.eyebrow, { color: c.accent }]}>
              {toUpperFor(t('onboarding_first_eyebrow', lang), lang)}
            </Text>
            <Text accessibilityRole="header" style={[type('hero'), styles.firstTitle, { color: c.title }]}>
              {t('onboarding_first_title', lang)}
            </Text>
            <Text style={[styles.firstBody, { color: c.body }]}>
              {`${t('onboarding_first_body', lang)}\n${t('onboarding_first_result', lang)}`}
            </Text>
            <View style={[styles.quote, { borderLeftColor: c.accent }]}>
              <Text style={[type('quote'), { color: c.title }]}>{t('onboarding_first_question', lang)}</Text>
            </View>
          </View>
        </ScrollView>
        {/* Outside the scroll view: long texts must not push the way on off the screen. */}
        <View style={{ paddingHorizontal: gutter, paddingBottom: bottomSpace }}>
          <PrimaryButton
            testID="onboarding-choose"
            label={t('onboarding_choose_topics', lang)}
            onPress={() => goTo('topics')}
            busy={saving}
            c={c}
          />
          <Pressable
            testID="onboarding-skip"
            accessibilityRole="button"
            accessibilityLabel={t('onboarding_go_home', lang)}
            disabled={saving}
            onPress={() => finish(true)}
            style={(state) => [styles.skip, pressed(state)]}
          >
            <Text style={[styles.skipText, { color: c.accent }]}>{t('onboarding_go_home', lang)}</Text>
          </Pressable>
        </View>
        {languageOpen ? (
          <>
            <Pressable {...hidden} style={styles.fill} onPress={() => setLanguageOpen(false)} />
            <View
              accessibilityRole="radiogroup"
              style={[styles.menu, { top: insets.top + HEADER_HEIGHT, right: gutter, backgroundColor: c.page, borderColor: c.divider }]}
            >
              {LANGUAGE_OPTIONS.map((option) => {
                const active = option.code === lang;
                return (
                  <Pressable
                    key={option.code}
                    testID={`onboarding-language-${option.code}`}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setLang(option.code);
                      setLanguageOpen(false);
                    }}
                    style={(state) => [styles.menuRow, pressed(state)]}
                  >
                    <Text style={[styles.menuText, { color: active ? c.accent : c.title, fontFamily: active ? 'Inter_700Bold' : 'Inter_400Regular' }]}>
                      {option.label}
                    </Text>
                    {active ? <LucideIcon name="Check" size={18} color={c.accent} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}
      </>
    );
  };

  /* ── 02-03: topics, nothing selected / some selected ── */
  const renderTopics = () => {
    // After a language change the topic names reload; wait rather than show the old language.
    const topicsLoading = storiesLoading || Boolean(contentLang && contentLang !== lang);
    const columns = fontScale >= 1.6 || width < 340 ? 1 : 2;
    const tileWidth = (width - gutter * 2 - TOPIC_GAP * (columns - 1)) / columns;
    const bandHeight = Math.round((width / COMPASS_RATIO) / Math.min(Math.max(1, fontScale), 1.5));
    const count = selected.length;
    const hint = count
      ? t(count === 1 ? 'onboarding_topics_one' : 'onboarding_topics_many', lang).replace('{{count}}', count)
      : t('onboarding_topics_optional', lang);
    return (
      <>
        <View style={[styles.header, { paddingHorizontal: gutter - 12 }]}>
          <Pressable
            testID="onboarding-back"
            accessibilityRole="button"
            accessibilityLabel={t('back', lang)}
            onPress={() => goTo('first')}
            style={(state) => [styles.back, pressed(state)]}
          >
            <LucideIcon name="ArrowLeft" size={24} color={c.title} />
          </Pressable>
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.headerTitle, { color: c.title }]}>
            {t('onboarding_topics_header', lang)}
          </Text>
          <View style={styles.back} />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={[styles.band, { minHeight: bandHeight, paddingHorizontal: gutter }]}>
            <Image
              source={COMPASS[isDark ? 'dark' : 'light']}
              {...hidden}
              style={[styles.bandArt, { width: bandHeight * COMPASS_RATIO, height: bandHeight }]}
            />
            <LinearGradient pointerEvents="none" colors={[`${c.page}00`, c.page]} style={[styles.fade, { height: 28 }]} />
            <Text accessibilityRole="header" style={[styles.bandTitle, { color: c.title }]}>
              {t('onboarding_why', lang)}
            </Text>
          </View>
          <View style={{ paddingHorizontal: gutter }}>
            <Text style={[styles.topicsSub, { color: c.body }]}>{t('onboarding_topics_sub', lang)}</Text>
            {topicsLoading ? <ActivityIndicator color={c.accent} style={styles.loading} /> : (
              <View style={styles.grid}>
                {parentCategories.map((category) => {
                  const id = String(category.id);
                  const active = selected.includes(id);
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="checkbox"
                      accessibilityLabel={category.name}
                      accessibilityState={{ checked: active }}
                      onPress={() => toggleTopic(id)}
                      style={(state) => [
                        styles.topic,
                        { width: tileWidth, backgroundColor: c.surface, borderColor: c.divider },
                        active && { backgroundColor: SELECTED_TOPIC[isDark ? 'dark' : 'light'], borderColor: c.accent },
                        pressed(state),
                      ]}
                    >
                      <LucideIcon name={topicIconFor(category.raw_name)} size={20} color={c.accent} />
                      <Text style={[styles.topicName, { color: c.title, fontFamily: active ? 'Inter_700Bold' : 'Inter_400Regular' }]}>
                        {category.name}
                      </Text>
                      {active ? (
                        <View style={[styles.check, { backgroundColor: c.accent }]}>
                          <LucideIcon name="Check" size={13} color={c.page} strokeWidth={2.75} />
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.hint, count ? { color: c.accent, fontFamily: 'Inter_700Bold' } : { color: c.muted }]}
            >
              {hint}
            </Text>
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: gutter, paddingBottom: bottomSpace }}>
          <PrimaryButton
            testID="onboarding-save"
            label={t(count ? 'onboarding_save_topics' : 'onboarding_continue_without', lang)}
            onPress={() => finish(false)}
            busy={saving}
            c={c}
          />
          <Text style={[type('meta'), styles.footnote, { color: c.muted }]}>{t('onboarding_topics_footnote', lang)}</Text>
        </View>
      </>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: c.page, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={c.page} />
      {step === 'first' ? renderFirst() : renderTopics()}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: StyleSheet.absoluteFillObject,
  center: { textAlign: 'center' },
  scroll: { flexGrow: 1 },
  header: { minHeight: HEADER_HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  language: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 7 },
  languageText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21 },
  menu: {
    position: 'absolute',
    minWidth: 168,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  menuRow: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  menuText: { fontSize: 15, lineHeight: 21 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  eyebrow: { letterSpacing: 1.5, marginTop: 8 },
  // Padding keeps the dots of a first-line Ü, Ö or İ: the line is tighter than the font.
  firstTitle: { marginTop: 2, paddingTop: 6 },
  firstBody: { fontFamily: 'Lora_400Regular', fontSize: 16.5, lineHeight: 22, marginTop: 10 },
  quote: { borderLeftWidth: 2, paddingLeft: 12, marginTop: 16, marginBottom: 24 },
  primary: { minHeight: 54, borderRadius: 15, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  skip: { minHeight: 48, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  band: { justifyContent: 'center', overflow: 'hidden' },
  bandArt: { position: 'absolute', right: 0, bottom: 0 },
  bandTitle: { fontFamily: 'Lora_700Bold', fontSize: 26, lineHeight: 31, maxWidth: '58%', paddingVertical: 12 },
  topicsSub: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 22, marginTop: 16, marginBottom: 20 },
  loading: { marginVertical: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: TOPIC_GAP },
  topic: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topicName: { flex: 1, fontSize: 14.5, lineHeight: 20 },
  check: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 24, marginBottom: 16 },
  footnote: { textAlign: 'center', marginTop: 14 },
});

export default OnboardingScreen;
