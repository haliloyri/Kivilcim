/**
 * AdOrPremiumSheet
 *
 * Full-height screen shown at every "gated content" point for free users
 * (AlborUX 2 · preview/state-1…4). Two ways on:
 *   1. Go Premium → the parent opens the plan selection (no purchase here)
 *   2. Watch a rewarded ad → the parent unlocks the one blocked action
 *
 * Props:
 *   visible        {boolean}
 *   onClose        {function}  — Close, "Not now" and the system back all call it
 *   onDismiss      {function}  — iOS: the Modal has fully closed
 *   onWatchAd      {function}  — called when user taps "Watch ad" / "Try again"
 *   onGoPremium    {function}  — called when user taps "See Premium plans"
 *   title          {string}    — custom gate title; without it this is the daily-limit screen
 *   subtitle       {string}    — optional line under a custom title
 *   adHint         {string}    — what the ad unlocks, when it is not "this story"
 *   adUnavailable  {boolean}   — the last ad failed to load: offer a retry
 *   isAdLoading    {boolean}   — an ad is loading: the ad button is busy
 *   lang           {string}
 *
 * The daily counter comes from UserDataContext, the same record the gate uses.
 */
import React from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { DAILY_PALETTE, DAILY_TYPE } from '../theme/theme';
import { LOGO_HORIZONTAL, LOGO_HORIZONTAL_DARK } from '../constants/logos';
import { t } from '../locales/i18n';
import { preloadRewarded } from '../utils/ads';
import { FREE_DAILY_STORY_QUOTA } from '../utils/freeQuota';
import useReducedMotion from '../hooks/useReducedMotion';

const LIBRARY_LIGHT = require('../../assets/library/library-light.webp');
const LIBRARY_DARK = require('../../assets/library/library-dark.webp');

const GUTTER = 22;
const COMPACT_GUTTER = 16;
const HERO_RATIO = 390 / 144;

const type = (role, overrides = {}) => {
  const [fontFamily, fontSize, lineHeight] = DAILY_TYPE[role];
  return { fontFamily, fontSize, lineHeight, ...overrides };
};

const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

const AdOrPremiumSheet = ({
  visible,
  onClose,
  onDismiss,
  onWatchAd,
  onGoPremium,
  title,
  subtitle,
  adHint,
  adUnavailable = false,
  isAdLoading = false,
  lang = 'tr',
}) => {
  const { isDark } = useTheme();
  const { freeQuotaUsed } = useUserData();
  const c = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const gutter = width < 360 ? COMPACT_GUTTER : GUTTER;

  // Start fetching the ad as soon as the screen appears, so it is usually ready
  // by the time the user taps "Watch ad".
  React.useEffect(() => {
    if (visible) preloadRewarded();
  }, [visible]);

  const isLimit = !title;
  const resolvedTitle = title || t('limitTitle', lang);
  const total = FREE_DAILY_STORY_QUOTA;
  const used = Math.min(total, Math.max(0, Number(freeQuotaUsed) || 0));
  const resetText = t('limitResetTomorrow', lang, { count: total });
  // Large text, a narrow screen or a long translation: the title moves under the picture.
  const titleBelow = (fontScale || 1) > 1.15 || width < 360 || resolvedTitle.length > 32;
  const heroHeight = width / HERO_RATIO;

  let adLabel = t('limitWatchAd', lang);
  let adIcon = 'play-circle-outline';
  let adNote = adHint || t('limitWatchAdHint', lang);
  if (isAdLoading) {
    adLabel = t('limitAdLoading', lang);
  } else if (adUnavailable) {
    adLabel = t('limitAdRetry', lang);
    adIcon = 'refresh';
    adNote = t('limitAdFailed', lang);
  }

  const titleText = (
    <Text accessibilityRole="header" style={[styles.title, { color: c.title }]}>{resolvedTitle}</Text>
  );

  return (
    <Modal
      visible={visible}
      animationType={reduceMotion ? 'none' : 'slide'}
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <View style={[styles.root, { backgroundColor: c.page, paddingTop: insets.top }]}>
        {/* Logo and Close stay on screen while the content scrolls. */}
        <View style={[styles.header, { paddingHorizontal: gutter }]}>
          <View accessibilityRole="header" accessibilityLabel="Albor">
            <Image
              source={isDark ? LOGO_HORIZONTAL_DARK : LOGO_HORIZONTAL}
              style={isDark ? styles.logoDark : styles.logo}
              resizeMode="contain"
              accessible={false}
            />
          </View>
          <Pressable
            testID="limit-close"
            accessibilityRole="button"
            accessibilityLabel={t('limitClose', lang)}
            onPress={onClose}
            hitSlop={8}
            style={(state) => [styles.closeTouch, pressed(state)]}
          >
            <View style={[styles.close, { backgroundColor: c.surface }]}>
              <Ionicons name="close" size={22} color={c.title} />
            </View>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ height: heroHeight }}>
            <Image
              source={isDark ? LIBRARY_DARK : LIBRARY_LIGHT}
              resizeMode="cover"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={StyleSheet.absoluteFill}
            />
            {titleBelow ? null : (
              <View style={[styles.heroTitle, { left: gutter }]}>{titleText}</View>
            )}
          </View>

          <View style={{ paddingHorizontal: gutter }}>
            {titleBelow ? <View style={styles.titleBelow}>{titleText}</View> : null}
            {subtitle ? <Text style={[type('body'), styles.subtitle, { color: c.body }]}>{subtitle}</Text> : null}

            {isLimit ? (
              <View
                testID="limit-quota"
                accessible
                accessibilityLabel={`${t('limitUsedA11y', lang, { used, total })} ${resetText}`}
                style={styles.quota}
              >
                <View style={styles.quotaRow}>
                  <Text style={[type('body', { fontFamily: 'Inter_700Bold' }), { color: c.title, flexShrink: 1 }]}>
                    {t('limitFreeStories', lang)}
                  </Text>
                  <Text style={[type('body', { fontFamily: 'Inter_700Bold' }), { color: c.accent }]}>{`${used} / ${total}`}</Text>
                </View>
                <View style={styles.segments}>
                  {Array.from({ length: total }).map((_, i) => (
                    <View key={i} style={[styles.segment, { backgroundColor: i < used ? c.accent : c.divider }]} />
                  ))}
                </View>
                <View style={styles.resetRow}>
                  <Ionicons name="time-outline" size={18} color={c.muted} />
                  <Text style={[type('body'), { color: c.muted, flexShrink: 1 }]}>{resetText}</Text>
                </View>
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: c.divider }]} />

            <Text style={[type('eyebrow'), styles.eyebrow, { color: c.accent }]}>
              {/* Brand name: no locale casing, so Turkish keeps "PREMIUM" without a dotted İ. */}
              {t('limitPremiumEyebrow', lang).toUpperCase()}
            </Text>
            <Text accessibilityRole="header" style={[styles.section, { color: c.title }]}>{t('limitPremiumTitle', lang)}</Text>
            <Text style={[type('body'), { color: c.muted, marginTop: 6 }]}>{t('limitPremiumBody', lang)}</Text>
            <Pressable
              testID="limit-premium"
              accessibilityRole="button"
              accessibilityState={{ disabled: isAdLoading }}
              disabled={isAdLoading}
              onPress={onGoPremium}
              style={(state) => [styles.primary, { backgroundColor: c.primary }, isAdLoading && styles.dimmed, pressed(state)]}
            >
              <Text style={[type('button'), { color: c.onPrimary, textAlign: 'center' }]}>{t('limitPremiumCta', lang)}</Text>
            </Pressable>

            <View style={styles.orRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={[styles.orLine, { backgroundColor: c.divider }]} />
              <Text style={[type('meta', { fontSize: 14 }), { color: c.muted }]}>{t('adOrLabel', lang)}</Text>
              <View style={[styles.orLine, { backgroundColor: c.divider }]} />
            </View>

            <Pressable
              testID="limit-watch-ad"
              accessibilityRole="button"
              accessibilityLabel={adLabel}
              accessibilityHint={adNote}
              accessibilityState={{ disabled: isAdLoading, busy: isAdLoading }}
              disabled={isAdLoading}
              onPress={onWatchAd}
              style={(state) => [styles.secondary, { borderColor: c.divider }, pressed(state)]}
            >
              {isAdLoading ? (
                <ActivityIndicator size="small" color={c.title} />
              ) : (
                <Ionicons name={adIcon} size={24} color={c.title} />
              )}
              <Text style={[type('button'), { color: c.title, flexShrink: 1 }]}>{adLabel}</Text>
            </Pressable>
            <Text
              testID="limit-ad-note"
              accessibilityLiveRegion="polite"
              style={[type('meta', { fontSize: 14, lineHeight: 20 }), styles.adNote, { color: c.muted }]}
            >
              {adNote}
            </Text>

            <Pressable
              testID="limit-later"
              accessibilityRole="button"
              onPress={onClose}
              style={(state) => [styles.later, pressed(state)]}
            >
              <Text style={[type('button'), { color: c.accent }]}>{t('adSheetLater', lang)}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // Same lockup sizing as the home header: about 99 × 28 of visible logo.
  logo: { width: 120, height: 40, marginLeft: -6 },
  logoDark: { width: 108, height: 30 },
  closeTouch: { minWidth: 48, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  close: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Lora_700Bold', fontSize: 26, lineHeight: 31 },
  heroTitle: { position: 'absolute', top: 0, bottom: 0, maxWidth: '52%', justifyContent: 'center' },
  titleBelow: { marginTop: 16 },
  subtitle: { marginTop: 8 },
  quota: { marginTop: 24 },
  quotaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  segments: { flexDirection: 'row', gap: 8, marginTop: 12 },
  segment: { flex: 1, height: 5, borderRadius: 3 },
  resetRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 24 },
  eyebrow: { letterSpacing: 1.4, marginTop: 24 },
  section: { fontFamily: 'Lora_700Bold', fontSize: 24, lineHeight: 30, marginTop: 8 },
  primary: {
    marginTop: 24,
    minHeight: 54,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.5 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 24 },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth },
  secondary: {
    marginTop: 24,
    minHeight: 54,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  adNote: { marginTop: 12, textAlign: 'center' },
  later: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, marginTop: 16 },
});

export default AdOrPremiumSheet;
