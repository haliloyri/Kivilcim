/**
 * AdOrPremiumSheet
 *
 * Full-height screen shown at every "gated content" point for free users
 * (AlborUX 2 · preview/state-1…4). One way on: Go Premium → the parent opens
 * the plan selection (no purchase here).
 *
 * Props:
 *   visible        {boolean}
 *   onClose        {function}  — Close, "Not now" and the system back all call it
 *   onDismiss      {function}  — iOS: the Modal has fully closed
 *   onGoPremium    {function}  — called when user taps "See Premium plans"
 *   title          {string}    — custom gate title; without it this is the daily-limit screen
 *   subtitle       {string}    — optional line under a custom title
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
import { FREE_DAILY_STORY_QUOTA } from '../utils/freeQuota';
import useReducedMotion from '../hooks/useReducedMotion';

const ALBI = require('../../assets/daily-limit/albi.png');

const GUTTER = 22;
const COMPACT_GUTTER = 16;

const type = (role, overrides = {}) => {
  const [fontFamily, fontSize, lineHeight] = DAILY_TYPE[role];
  return { fontFamily, fontSize, lineHeight, ...overrides };
};

const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

const AdOrPremiumSheet = ({
  visible,
  onClose,
  onDismiss,
  onGoPremium,
  title,
  subtitle,
  lang = 'tr',
}) => {
  const { isDark } = useTheme();
  const { freeQuotaUsed } = useUserData();
  const base = DAILY_PALETTE[isDark ? 'dark' : 'light'];
  const c = { ...base, title: isDark ? '#7CC0B6' : '#1F5F5B',
    accent: isDark ? '#7CC0B6' : '#08796F',
    primary: isDark ? '#F0C170' : '#E9A94B',
    onPrimary: '#2A1E08', surface: isDark ? '#201F1D' : '#FFFDF9',
    page: isDark ? '#141413' : '#F7F3EC' };
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const gutter = width < 360 ? COMPACT_GUTTER : GUTTER;

  const isLimit = !title;
  const resolvedTitle = title || t('limitTitle', lang);
  const total = FREE_DAILY_STORY_QUOTA;
  const used = Math.min(total, Math.max(0, Number(freeQuotaUsed) || 0));
  const resetText = t('limitResetTomorrow', lang, { count: total });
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
          <View style={{ paddingHorizontal: gutter }}>
            <View style={[styles.intro, { borderLeftColor: c.primary }]}>
              <View style={{ flex: 1 }}>
                {isLimit && <Text style={[styles.eyebrow, { color: c.accent }]}>{t('limitDailyLabel', lang)}</Text>}
                {titleText}
                {subtitle ? <Text style={[type('body'), styles.subtitle, { color: c.body }]}>{subtitle}</Text> : isLimit ? (
                  <Text style={[type('body'), styles.subtitle, { color: c.body }]}>{t('limitReadCount', lang, { count: used })}</Text>
                ) : null}
              </View>
              <Image source={ALBI} resizeMode="contain" accessible={false} style={styles.albi} />
            </View>

            {isLimit ? (
              <View
                testID="limit-quota"
                accessible
                accessibilityLabel={`${t('limitUsedA11y', lang, { used, total })} ${resetText}`}
                style={[styles.quota, { backgroundColor: c.surface, borderColor: c.divider }]}
              >
                <View style={styles.quotaRow}>
                  <Text style={[styles.section, { color: c.title, marginTop: 0, flexShrink: 1 }]}>{`${used}/${total} ${t('limitStoryLabel', lang)}`}</Text>
                  <View style={styles.resetRow}>
                    <Ionicons name="time-outline" size={20} color={c.accent} />
                    <Text style={[type('body'), { color: c.body, flexShrink: 1 }]}>{t('limitRenews', lang)}</Text>
                  </View>
                </View>
                <View style={styles.segments}>
                  {Array.from({ length: total }).map((_, i) => (
                    <View key={i} style={[styles.segment, { backgroundColor: i < used ? c.accent : c.divider }]} />
                  ))}
                </View>
              </View>
            ) : null}

            <View style={[styles.premiumCard, { backgroundColor: c.surface, borderColor: c.primary }]}>
              <View style={[styles.badge, { backgroundColor: c.primary }]}>
                <Ionicons name="diamond-outline" size={16} color={c.onPrimary} />
                <Text style={[styles.eyebrow, { color: c.onPrimary }]}>{t('limitPremiumEyebrow', lang).toUpperCase()}</Text>
              </View>
              <Text accessibilityRole="header" style={[styles.section, { color: c.title }]}>{t('limitPremiumTitle', lang)}</Text>
              {['book-outline', 'headset-outline', 'ban-outline'].map((icon, i) => (
                <View key={icon} style={[styles.perk, { borderLeftColor: c.accent }]}>
                  <Ionicons name={icon} size={22} color={c.accent} />
                  <Text style={[type('body'), { color: c.body, flexShrink: 1 }]}>{t(['limitPerkAccess', 'limitPerkAudio', 'limitPerkAds'][i], lang)}</Text>
                </View>
              ))}
            <Pressable
              testID="limit-premium"
              accessibilityRole="button"
              onPress={onGoPremium}
              style={(state) => [styles.primary, { backgroundColor: c.primary }, pressed(state)]}
            >
              <Text style={[type('button'), { color: c.onPrimary, textAlign: 'center' }]}>{t('limitPremiumCta', lang)}  →</Text>
            </Pressable>
            </View>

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
  intro: { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, paddingLeft: 14, marginTop: 22, gap: 8 },
  albi: { width: 86, height: 120 },
  premiumCard: { borderWidth: 1.5, borderRadius: 18, padding: 16, marginTop: 32 },
  badge: { position: 'absolute', top: -14, left: 16, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12, borderLeftWidth: 2, paddingLeft: 12, marginTop: 14 },
  header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // Same lockup sizing as the home header: about 99 × 28 of visible logo.
  logo: { width: 120, height: 40, marginLeft: -6 },
  logoDark: { width: 108, height: 30 },
  closeTouch: { minWidth: 48, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  close: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 36, marginTop: 8 },
  heroTitle: { position: 'absolute', top: 0, bottom: 0, maxWidth: '52%', justifyContent: 'center' },
  titleBelow: { marginTop: 16 },
  subtitle: { marginTop: 8 },
  quota: { marginTop: 24, borderWidth: 1, borderRadius: 18, padding: 16 },
  quotaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  segments: { flexDirection: 'row', gap: 8, marginTop: 12 },
  segment: { flex: 1, height: 8, borderRadius: 4 },
  resetRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 24 },
  eyebrow: { letterSpacing: 1.1 },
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
  later: { alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, marginTop: 16 },
});

export default AdOrPremiumSheet;
