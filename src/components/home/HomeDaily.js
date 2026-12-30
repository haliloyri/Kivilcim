import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Easing, Image, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { DAILY_PALETTE, DAILY_TYPE } from '../../theme/theme';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';
import { getStoryImage } from '../../utils/storyImages';
import { getCategoryCoverColor } from '../../utils/categoryImages';
import { LOGO_HORIZONTAL, LOGO_HORIZONTAL_DARK } from '../../constants/logos';
import StoryCover from './StoryCover';
import useReducedMotion from '../../hooks/useReducedMotion';
import { STORY_CARD_STATES } from '../../utils/dailyHome';

const GUTTER = 22;
const COMPACT_GUTTER = 16;
// Covers are 4:3; the lower ~27% fades into the page.
const HERO_RATIO = 4 / 3;
const HERO_FADE_SHARE = 0.27;
// The logo sits on its own row above the picture.
const LOGO_ROW = 56;
const TAB_BAR_ESTIMATE = 80;
// Eyebrow, a two-line title, the subtitle and the main button at the default text size.
const HERO_TEXT_ESTIMATE = 250;
import Albi from '../Albi';

// Bundled art from the design kit, only for the stories it was drawn for.
const LOCAL_ART = {
  1321: { light: require('../../../assets/stories/Polaroid-Acik.png'), dark: require('../../../assets/stories/Polaroid-Koyu.png') },
  2401: { light: require('../../../assets/stories/Kodak.png') },
};

export const getDailyArt = (storyId, ratio, isDark, catName, bookNo) => {
  const local = LOCAL_ART[Number(storyId)];
  if (local) return (isDark && local.dark) || local.light;
  return getStoryImage(storyId, ratio, catName, bookNo);
};

const Thumb = ({ story, size, isDark }) => {
  const local = LOCAL_ART[Number(story?.story_id)];
  if (!local) return <StoryCover story={story} width={size} height={size} radius={10} />;
  return (
    <Image
      source={(isDark && local.dark) || local.light}
      resizeMode="cover"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: 10 }}
    />
  );
};

/** Text styles from the tokens. React Native scales size and line height with the system text size. */
const type = (role, overrides = {}) => {
  const [fontFamily, fontSize, lineHeight] = DAILY_TYPE[role];
  return { fontFamily, fontSize, lineHeight, ...overrides };
};

const Divider = ({ c, style }) => <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: c.divider }, style]} />;

const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

const LinkButton = ({ label, icon, onPress, c, type, center = false, iconLeft = false, disabled = false, accessibilityLabel }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || label}
    accessibilityState={{ disabled, busy: disabled }}
    disabled={disabled}
    onPress={onPress}
    hitSlop={8}
    style={(state) => [styles.link, center && styles.linkCenter, disabled && { opacity: 0.5 }, pressed(state)]}
  >
    {iconLeft ? <Ionicons name={icon} size={20} color={c.accent} /> : null}
    <Text style={[type('body', { fontFamily: 'Inter_700Bold' }), { color: c.accent, flexShrink: 1 }]}>{label}</Text>
    {!iconLeft && icon ? <Ionicons name={icon} size={20} color={c.accent} /> : null}
  </Pressable>
);

const StoryRow = ({ story, meta, metaColor, size, titleStyle, onPress, c, type, isDark, chevron = true, children }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={[meta, story.title].filter(Boolean).join(', ')}
    onPress={onPress}
    style={(state) => [styles.row, pressed(state)]}
  >
    <Thumb story={story} size={size} isDark={isDark} />
    <View style={styles.rowText}>
      {meta ? <Text style={[type('meta', { fontSize: 14 }), { color: metaColor || c.muted }]}>{meta}</Text> : null}
      <Text style={[titleStyle, { color: c.title }]}>{story.title}</Text>
      {children}
    </View>
    {chevron ? <Ionicons name="chevron-forward" size={20} color={c.muted} /> : null}
  </Pressable>
);

const SectionTitle = ({ icon, children, c, type }) => (
  <View style={styles.sectionTitleRow}>
    {icon ? <Ionicons name={icon} size={24} color={c.accent} /> : null}
    <Text accessibilityRole="header" style={[type('section'), { color: c.title, flexShrink: 1 }]}>{children}</Text>
  </View>
);

const Bone = ({ c, width = '100%', height, radius = 6, style }) => (
  <View style={[{ width, height, borderRadius: radius, backgroundColor: c.surface }, style]} />
);

/** Loading placeholder shaped like the ready page: text, main button and the first rows. */
const DailySkeleton = ({ c, gutter, label }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      testID="home-daily-skeleton"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={{ paddingHorizontal: gutter, opacity: pulse }}
    >
      <Bone c={c} width={120} height={12} style={{ marginTop: 8 }} />
      <Bone c={c} width="90%" height={28} style={{ marginTop: 14 }} />
      <Bone c={c} width="60%" height={28} style={{ marginTop: 8 }} />
      <Bone c={c} height={14} style={{ marginTop: 16 }} />
      <Bone c={c} width="75%" height={14} style={{ marginTop: 8 }} />
      <Bone c={c} height={54} radius={15} style={{ marginTop: 24 }} />
      <Divider c={c} style={styles.dividerGap} />
      <Bone c={c} width={140} height={22} style={{ marginTop: 24, marginBottom: 8 }} />
      {[0, 1, 2].map((index) => (
        <View key={index} style={styles.row}>
          <Bone c={c} width={58} height={58} radius={10} />
          <View style={[styles.rowText, { gap: 8 }]}>
            <Bone c={c} width={80} height={12} />
            <Bone c={c} width="85%" height={16} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
};

const STATUS_KEYS = {
  [STORY_CARD_STATES.NOT_STARTED]: 'homeStoryStatusNew',
  [STORY_CARD_STATES.IN_PROGRESS]: 'homeStoryStatusInProgress',
  [STORY_CARD_STATES.COMPLETED]: 'homeStoryStatusDone',
  [STORY_CARD_STATES.USED_IN_CONVERSATION]: 'homeStoryStatusUsed',
};

/** Small finished / used-in-a-conversation line; the tick grows in once. */
const DoneLine = ({ c, type, icon, text, onPress, action, reduceMotion }) => {
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.6)).current;
  useEffect(() => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [scale, reduceMotion, icon]);
  const body = (
    <View style={styles.statusRow}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={icon} size={18} color={c.accent} />
      </Animated.View>
      <Text style={[type('meta', { fontFamily: 'Inter_500Medium', fontSize: 14 }), { color: c.title, flexShrink: 1 }]}>{text}</Text>
    </View>
  );
  return (
    <View testID="home-story-done" style={styles.done} accessibilityLiveRegion="polite">
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={text} onPress={onPress} style={(state) => [{ flexShrink: 1 }, pressed(state)]}>
          {body}
        </Pressable>
      ) : body}
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} hitSlop={8} onPress={action.onPress} style={pressed}>
          <Text style={[type('meta', { fontFamily: 'Inter_700Bold', fontSize: 14 }), { color: c.accent }]}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

/**
 * The "story of the day" home: one vertical page under the app's tab bar.
 * Data comes in ready-made from HomeScreen (see utils/dailyHome.js); this
 * component only lays it out and reports taps.
 */
const HomeDaily = ({
  status = 'ready', // loading | ready | empty | error
  story = null, // on the card: today's story or a discovered one
  dailyStory = null, // today's story, for the compact row while discovering
  isDiscovery = false,
  cardState = STORY_CARD_STATES.NOT_STARTED,
  dailyState = STORY_CARD_STATES.NOT_STARTED,
  progress = null, // { percent, chapter, chapters, minutesLeft } while half read
  hasConversation = false,
  isSaved = false,
  canGoBack = false,
  isDiscovering = false,
  discoveryNotice = null, // null | 'allDiscovered' | 'error'
  view = null,
  getTopicLabel = () => '',
  onRead,
  onToggleSave,
  onDiscover,
  onPrevious,
  onReturnDaily,
  onUseInConversation,
  onUndoUsed,
  onOpenStory,
  onOpenLibrary,
  onOpenPath,
  onSetReminder,
  onRetry,
  scrollToTop = false,
  onScrolledToTop,
}) => {
  const { isDark, lang } = useTheme();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { width, height, fontScale } = useWindowDimensions();
  const scrollRef = useRef(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const gutter = width < 360 ? COMPACT_GUTTER : GUTTER;

  // Keep the main button in the first view at the default text size: a short
  // screen shortens the picture first. Larger text is allowed to push it down.
  const naturalHero = width / HERO_RATIO;
  const heroBudget = height - insets.top - insets.bottom - LOGO_ROW - TAB_BAR_ESTIMATE - HERO_TEXT_ESTIMATE;
  const heroHeight = (fontScale || 1) > 1
    ? naturalHero
    : Math.max(Math.min(naturalHero, heroBudget), Math.min(naturalHero, 160));

  useEffect(() => {
    if (!isFocused || !scrollToTop) return;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    onScrolledToTop?.();
  }, [isFocused, scrollToTop, onScrolledToTop]);

  // Logo row under the status bar, then the picture.
  const heroTop = insets.top + LOGO_ROW;
  const heroBoxHeight = heroTop + heroHeight;
  // Once the picture has scrolled away, the status bar gets the page colour behind it.
  const statusBackdropOpacity = scrollY.interpolate({
    inputRange: [Math.max(0, heroTop + heroHeight - 48), Math.max(1, heroTop + heroHeight)],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  // Bundled design-kit art first; every other story goes through StoryCover's fallback chain.
  const localArt = story && status === 'ready' ? LOCAL_ART[Number(story.story_id)] : null;
  const heroArt = localArt ? (isDark && localArt.dark) || localArt.light : null;
  const reduceMotion = useReducedMotion();
  const isDone = cardState === STORY_CARD_STATES.COMPLETED || cardState === STORY_CARD_STATES.USED_IN_CONVERSATION;
  const isUsed = cardState === STORY_CARD_STATES.USED_IN_CONVERSATION;
  const topic = story ? getTopicLabel(story) : '';
  const minutes = Number(story?.min || story?.possible_read_minutes) || 0;
  const eyebrow = isDiscovery ? topic : t('homeDailyEyebrow', lang);
  // The category name keeps its cover colour (categories.json light / dark).
  const topicColor = story ? getCategoryCoverColor(story.parent_cat_raw || story.parent_cat || story.cat, isDark) : c.accent;
  const metaTopic = isDiscovery ? '' : topic;
  const metaRest = minutes ? `${minutes} ${t('minLabel', lang)}` : '';
  const metaLine = [metaTopic, metaRest].filter(Boolean).join(' · ');
  const subtitle = String(story?.hook || story?.description || '').trim();
  const discoverLabel = t(isDone ? 'homeStoryDiscover' : 'homeStoryAnother', lang);
  const discoverIcon = isDiscovering ? <ActivityIndicator size="small" color={c.onPrimary} /> : null;
  const startLabel = t(cardState === STORY_CARD_STATES.IN_PROGRESS ? 'homeDailyContinue' : 'homeStoryStart', lang);
  // The picture and the title open the story too; "again" only once it is finished.
  const openLabel = `${isDone ? t('homeStoryReopen', lang) : startLabel}: ${story?.title || ''}`;
  let primary;
  if (cardState === STORY_CARD_STATES.NOT_STARTED || cardState === STORY_CARD_STATES.IN_PROGRESS) {
    primary = { label: startLabel, a11y: openLabel, icon: 'arrow-forward', onPress: () => onRead?.(story) };
  } else if (!isUsed && hasConversation) {
    const label = t('homeDailyUseInConversation', lang);
    primary = { label, a11y: `${label}: ${story?.title || ''}`, icon: 'chatbubbles-outline', iconLeft: true, onPress: () => onUseInConversation?.(story) };
  } else {
    primary = { label: discoverLabel, a11y: discoverLabel, icon: isUsed ? 'arrow-forward' : 'shuffle', iconLeft: !isUsed, onPress: onDiscover, discover: true };
  }
  // The quieter discover link, when the main button is not already discovery.
  const showDiscoverLink = !primary.discover;

  // A new story on the card fades in and rises a little.
  const cardAnim = useRef(new Animated.Value(1)).current;
  const lastCardId = useRef(null);
  const cardId = story ? String(story.story_id) : null;
  useEffect(() => {
    if (lastCardId.current === null || lastCardId.current === cardId || reduceMotion) {
      lastCardId.current = cardId;
      return;
    }
    lastCardId.current = cardId;
    cardAnim.setValue(0);
    Animated.timing(cardAnim, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [cardId, cardAnim, reduceMotion]);
  const cardMotion = {
    opacity: cardAnim,
    transform: [{ translateY: cardAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  };

  const renderStatus = () => {
    if (status === 'loading') {
      return <DailySkeleton c={c} gutter={gutter} label={t('homeDailyLoading', lang)} />;
    }
    return (
      <View style={[styles.statusBox, { paddingHorizontal: gutter }]} accessibilityLiveRegion="polite">
        <Text style={[type('section'), { color: c.title, textAlign: 'center' }]}>
          {t(status === 'error' ? 'homeDailyErrorTitle' : 'homeDailyEmptyTitle', lang)}
        </Text>
        <Text style={[type('body'), { color: c.body, textAlign: 'center' }]}>
          {t(status === 'error' ? 'homeDailyErrorBody' : 'homeDailyEmptyBody', lang)}
        </Text>
        {onRetry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('homeDailyRetry', lang)}
            onPress={onRetry}
            style={(state) => [styles.primary, { backgroundColor: c.primary, alignSelf: 'stretch' }, pressed(state)]}
          >
            <Text style={[type('button'), { color: c.onPrimary }]}>{t('homeDailyRetry', lang)}</Text>
          </Pressable>
        ) : null}
        <LinkButton label={t('homeDailyExploreAll', lang)} icon="arrow-forward" onPress={onOpenLibrary} c={c} type={type} center />
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: c.page }]}>
      {isFocused ? <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} /> : null}
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        {/* Today's story: edge-to-edge picture, fading into the page. */}
        <View testID="home-daily-hero" style={{ height: heroBoxHeight, backgroundColor: c.page }}>
          <View style={[styles.heroArt, { top: heroTop, height: heroHeight, backgroundColor: c.surface }]}>
          {heroArt ? (
            <Animated.View style={[StyleSheet.absoluteFill, cardMotion]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={openLabel}
              onPress={() => onRead?.(story)}
              style={StyleSheet.absoluteFill}
            >
            <Image
              source={heroArt}
              resizeMode="cover"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={StyleSheet.absoluteFill}
            />
            </Pressable>
            </Animated.View>
          ) : story && status === 'ready' ? (
            // No bundled art: the story's own image, else its category cover.
            <Animated.View style={[StyleSheet.absoluteFill, cardMotion]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={openLabel}
                onPress={() => onRead?.(story)}
                style={StyleSheet.absoluteFill}
              >
                <StoryCover story={story} width={width} height={heroHeight} />
              </Pressable>
            </Animated.View>
          ) : null}
          <LinearGradient
            pointerEvents="none"
            colors={[`${c.page}00`, c.page]}
            style={[styles.fade, { height: Math.round(heroHeight * HERO_FADE_SHARE) }]}
          />
          </View>
          <View
            accessibilityRole="header"
            accessibilityLabel="Albor"
            style={[styles.logo, { top: insets.top, height: LOGO_ROW, left: gutter }]}
          >
            {isDark ? (
              <Image source={LOGO_HORIZONTAL_DARK} style={styles.logoFullDark} resizeMode="contain" accessible={false} />
            ) : (
              <Image source={LOGO_HORIZONTAL} style={styles.logoFull} resizeMode="contain" accessible={false} />
            )}
          </View>
        </View>

        {status !== 'ready' || !story ? renderStatus() : (
          <View style={{ paddingHorizontal: gutter }}>
            <Animated.View style={cardMotion}>
              <View style={styles.eyebrowRow}>
                <Text
                  accessibilityLabel={eyebrow}
                  style={[type('eyebrow'), styles.eyebrow, { color: isDiscovery ? topicColor : c.accent, flex: 1 }]}
                >
                  {toUpperFor(eyebrow, lang)}
                </Text>
                {onToggleSave ? (
                  <Pressable
                    testID="home-story-save"
                    accessibilityRole="button"
                    accessibilityLabel={t(isSaved ? 'homeStorySaved' : 'homeStorySave', lang)}
                    accessibilityState={{ selected: isSaved }}
                    hitSlop={10}
                    onPress={() => onToggleSave(story)}
                    style={(state) => [styles.save, pressed(state)]}
                  >
                    <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={c.accent} />
                  </Pressable>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={openLabel}
                onPress={() => onRead?.(story)}
                style={pressed}
              >
                <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[type('hero'), styles.heroTitle, { color: c.title }]}>{story.title}</Text>
              </Pressable>
              {metaLine ? (
                <Text accessibilityLabel={metaLine} style={[type('meta', { fontSize: 14 }), { color: c.muted, marginTop: 4 }]}>
                  {metaTopic ? <Text style={{ color: topicColor, fontFamily: 'Inter_700Bold' }}>{metaTopic}</Text> : null}
                  {metaTopic && metaRest ? ' · ' : ''}
                  {metaRest}
                </Text>
              ) : null}
              {subtitle ? <Text style={[type('body', { fontSize: 16, lineHeight: type('body').lineHeight + 1 }), { color: c.body, marginTop: 6 }]}>{subtitle}</Text> : null}

              {cardState === STORY_CARD_STATES.IN_PROGRESS && progress ? (
                <View testID="home-story-progress" style={styles.progressBox}>
                  <View
                    style={[styles.track, { backgroundColor: c.surface }]}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  >
                    <View style={[styles.fill, { backgroundColor: c.accent, width: `${progress.percent}%` }]} />
                  </View>
                  <Text style={[type('meta', { fontSize: 14 }), { color: c.body }]}>
                    {[
                      progress.chapter && progress.chapters
                        ? t('homeStoryChapters', lang, { chapter: progress.chapter, chapters: progress.chapters })
                        : t('homeStoryPercent', lang, { percent: progress.percent }),
                      progress.minutesLeft ? t('homeStoryMinutesLeft', lang, { minutes: progress.minutesLeft }) : '',
                    ].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              ) : null}

              {isDone ? (
                <DoneLine
                  c={c}
                  type={type}
                  reduceMotion={reduceMotion}
                  icon={isUsed ? 'checkmark-circle' : 'checkmark'}
                  text={t(isUsed ? 'homeStoryConversationUsed' : (isDiscovery ? 'homeStoryCompleted' : 'homeStoryDailyCompleted'), lang)}
                  onPress={isUsed && hasConversation ? () => onUseInConversation?.(story) : undefined}
                  action={isUsed && onUndoUsed ? { label: t('homeStoryUndo', lang), onPress: () => onUndoUsed(story) } : null}
                />
              ) : null}
            </Animated.View>

            <Pressable
              testID="home-story-primary"
              accessibilityRole="button"
              accessibilityLabel={primary.a11y}
              accessibilityState={{ disabled: Boolean(primary.discover && isDiscovering), busy: Boolean(primary.discover && isDiscovering) }}
              disabled={Boolean(primary.discover && isDiscovering)}
              onPress={primary.onPress}
              style={(state) => [styles.primary, { backgroundColor: c.primary }, pressed(state)]}
            >
              {primary.discover && discoverIcon}
              {primary.iconLeft && !(primary.discover && isDiscovering) ? <Ionicons name={primary.icon} size={22} color={c.onPrimary} /> : null}
              <Text style={[type('button'), { color: c.onPrimary, flexShrink: 1, textAlign: 'center' }]}>{primary.label}</Text>
              {!primary.iconLeft ? <Ionicons name={primary.icon} size={22} color={c.onPrimary} /> : null}
            </Pressable>

            {showDiscoverLink ? (
              <Pressable
                testID="home-story-discover"
                accessibilityRole="button"
                accessibilityLabel={discoverLabel}
                accessibilityState={{ disabled: isDiscovering, busy: isDiscovering }}
                disabled={isDiscovering}
                onPress={onDiscover}
                style={(state) => [styles.secondary, { borderColor: c.divider }, isDiscovering && { opacity: 0.6 }, pressed(state)]}
              >
                {isDiscovering
                  ? <ActivityIndicator size="small" color={c.accent} />
                  : <Ionicons name="shuffle" size={20} color={c.accent} />}
                <Text style={[type('body', { fontFamily: 'Inter_500Medium', fontSize: 15 }), { color: c.title, flexShrink: 1, textAlign: 'center' }]}>{discoverLabel}</Text>
              </Pressable>
            ) : null}

            {discoveryNotice ? (
              <View testID="home-story-notice" style={styles.notice} accessibilityLiveRegion="polite">
                <Text style={[type('body', { fontSize: 15 }), { color: c.body, textAlign: 'center' }]}>
                  {t(discoveryNotice === 'allDiscovered' ? 'homeStoryAllDiscovered' : 'homeStoryDiscoverError', lang)}
                </Text>
                <LinkButton
                  label={t(discoveryNotice === 'allDiscovered' ? 'homeStoryLibrary' : 'homeDailyRetry', lang)}
                  icon={discoveryNotice === 'allDiscovered' ? 'arrow-forward' : 'refresh'}
                  center
                  onPress={discoveryNotice === 'allDiscovered' ? onOpenLibrary : onDiscover}
                  c={c}
                  type={type}
                />
              </View>
            ) : null}

            {canGoBack ? (
              <LinkButton
                label={t('homeStoryPrevious', lang)}
                icon="arrow-back"
                iconLeft
                center
                disabled={isDiscovering}
                onPress={onPrevious}
                c={c}
                type={type}
              />
            ) : null}

            {isDiscovery && dailyStory ? (
              <>
                <Divider c={c} style={styles.dividerGap} />
                <Pressable
                  testID="home-story-today"
                  accessibilityRole="button"
                  accessibilityLabel={[t('homeStoryToday', lang), dailyStory.title, t(STATUS_KEYS[dailyState], lang)].join(', ')}
                  onPress={() => {
                    onReturnDaily?.();
                    // The story comes back on the card at the top of the page.
                    scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
                  }}
                  style={(state) => [styles.row, pressed(state)]}
                >
                  <Thumb story={dailyStory} size={58} isDark={isDark} />
                  <View style={styles.rowText}>
                    <Text style={[type('eyebrow'), { color: c.accent, letterSpacing: 1.2 }]}>{toUpperFor(t('homeStoryToday', lang), lang)}</Text>
                    <Text style={[type('storyRow', { fontSize: 17, lineHeight: type('storyRow').lineHeight + 1 }), { color: c.title }]}>{dailyStory.title}</Text>
                    <View style={styles.statusRow}>
                      {dailyState === STORY_CARD_STATES.COMPLETED || dailyState === STORY_CARD_STATES.USED_IN_CONVERSATION
                        ? <Ionicons name="checkmark" size={16} color={c.accent} />
                        : null}
                      <Text style={[type('meta', { fontSize: 13 }), { color: c.muted }]}>{t(STATUS_KEYS[dailyState], lang)}</Text>
                    </View>
                  </View>
                  <Ionicons name="arrow-forward" size={20} color={c.muted} />
                </Pressable>
              </>
            ) : null}

            {!isDone && view?.continueStory ? (
              <>
                <Divider c={c} style={styles.dividerGap} />
                <StoryRow
                  story={view.continueStory}
                  meta={t('homeDailyContinueRow', lang)}
                  size={61}
                  titleStyle={type('section', { fontSize: 19, lineHeight: type('section').lineHeight - 5 })}
                  onPress={() => onOpenStory?.(view.continueStory, 'home_daily_continue')}
                  c={c}
                  type={type}
                  isDark={isDark}
                />
              </>
            ) : null}

            {onSetReminder ? (
              <LinkButton
                label={t('reminder_offer_link', lang)}
                icon="notifications-outline"
                iconLeft
                center
                onPress={onSetReminder}
                c={c}
                type={type}
              />
            ) : null}

            {/* For you: at most three other stories. */}
            <Divider c={c} style={styles.dividerGap} />
            <View style={styles.section}>
              <SectionTitle c={c} type={type}>{t('homeDailyPicksTitle', lang)}</SectionTitle>
              <View style={styles.list}>
                {(view?.picks || []).map((story) => (
                  <StoryRow
                    key={String(story.story_id)}
                    story={story}
                    meta={getTopicLabel(story)}
                    size={58}
                    titleStyle={type('storyRow', { fontSize: 17, lineHeight: type('storyRow').lineHeight + 1 })}
                    onPress={() => onOpenStory?.(story, 'home_daily_picks')}
                    c={c}
                    type={type}
                    isDark={isDark}
                  />
                ))}
              </View>
              <LinkButton label={t('homeDailyExploreAll', lang)} icon="arrow-forward" onPress={onOpenLibrary} c={c} type={type} />
            </View>

            {view?.recall ? (
              <>
                <Divider c={c} style={styles.dividerGap} />
                <View style={styles.section}>
                  <View style={styles.recallHead}>
                    <Albi pose="hatirlama" size={62} />
                    <View style={styles.rowText}>
                      <Text accessibilityRole="header" style={[type('section'), { color: c.title }]}>{t('homeDailyRecallTitle', lang)}</Text>
                      <Text style={[type('meta', { fontSize: 14 }), { color: c.muted }]}>{t('homeDailyRecallFrom', lang)}</Text>
                    </View>
                  </View>
                  <Text style={[type('quote', { fontSize: 18, lineHeight: type('quote').lineHeight + 1 }), { color: c.body }]}>
                    {`“${view.recall.idea}”`}
                  </Text>
                  <LinkButton
                    label={view.recall.story.title}
                    accessibilityLabel={`${t('homeDailyRecallOpen', lang)}: ${view.recall.story.title}`}
                    icon="arrow-forward"
                    onPress={() => onOpenStory?.(view.recall.story, 'home_daily_recall')}
                    c={c}
                    type={type}
                  />
                </View>
              </>
            ) : null}

            {isDone && view?.lifeAction ? (
              <>
                <Divider c={c} style={styles.dividerGap} />
                <View style={styles.section}>
                  <SectionTitle icon="leaf-outline" c={c} type={type}>{t('homeDailyLifeTitle', lang)}</SectionTitle>
                  <Text style={[type('body', { fontSize: 16 }), { color: c.body }]}>{t('homeDailyLifeLead', lang)}</Text>
                  <Text style={[type('quote', { fontSize: 18, lineHeight: type('quote').lineHeight + 1 }), { color: c.body }]}>
                    {`“${view.lifeAction}”`}
                  </Text>
                </View>
              </>
            ) : null}

            <Divider c={c} style={styles.dividerGap} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={[
                t('homeDailyJourneyTitle', lang),
                view?.journey ? t(view.journey.count === 1 ? 'homeDailyJourneyCountOne' : 'homeDailyJourneyCount', lang, { count: view.journey.count }) : t('homeDailyJourneyEmpty', lang),
              ].join(', ')}
              onPress={onOpenPath}
              style={(state) => [styles.journey, pressed(state)]}
            >
              <View style={styles.rowText}>
                <SectionTitle icon="trail-sign-outline" c={c} type={type}>{t('homeDailyJourneyTitle', lang)}</SectionTitle>
                <Text style={[type('body', { fontSize: 16 }), { color: c.body }]}>
                  {view?.journey
                    ? t(view.journey.count === 1 ? 'homeDailyJourneyCountOne' : 'homeDailyJourneyCount', lang, { count: view.journey.count })
                    : t('homeDailyJourneyEmpty', lang)}
                </Text>
                {view?.journey?.topic ? (
                  <Text style={[type('body', { fontSize: 16 }), { color: c.body }]}>
                    {t('homeDailyJourneyTopic', lang, { topic: view.journey.topic })}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={20} color={c.muted} />
            </Pressable>
          </View>
        )}
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        style={[styles.statusBackdrop, { height: insets.top, backgroundColor: c.page, opacity: statusBackdropOpacity }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: 40 },
  heroArt: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  logo: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8 },
  // 3:1 file with built-in padding: the negative margins leave a 26 × 30 mark at the row's origin.
  logoFull: { width: 120, height: 40, marginLeft: -6, marginTop: -5, marginBottom: -5 },
  // Tightly cropped 3.6:1 file: same 26 × 30 mark, no padding to offset.
  logoFullDark: { width: 108, height: 30 },
  eyebrow: { letterSpacing: 1.5, marginTop: 4 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  save: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  progressBox: { marginTop: 14, gap: 8 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  done: { marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondary: {
    marginTop: 10,
    minHeight: 46,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  notice: { marginTop: 16, gap: 4, alignItems: 'center' },
  // The line is tighter than the font: the padding keeps the dots of a first-line Ü, Ö or İ.
  heroTitle: { marginTop: 2, paddingTop: 6 },
  primary: {
    marginTop: 24,
    minHeight: 54,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
  linkCenter: { alignSelf: 'center', justifyContent: 'center', marginTop: 12 },
  statusBackdrop: { position: 'absolute', top: 0, left: 0, right: 0 },
  dividerGap: { marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 58, paddingVertical: 8 },
  rowText: { flex: 1, gap: 2 },
  section: { marginTop: 24, gap: 8 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  list: { gap: 4 },
  recallHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  journey: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24, paddingVertical: 4 },
  statusBox: { paddingVertical: 32, gap: 16, alignItems: 'center' },
});

export default HomeDaily;
