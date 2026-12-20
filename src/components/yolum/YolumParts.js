import React from 'react';
import {
  Image, Pressable, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../../locales/i18n';
import LucideIcon from '../icons/LucideIcon';
import { useLibraryTheme } from '../library/LibraryParts';

// Building blocks of the Yolum tab (Albor design kit, Albor-Yolum).

const HERO = {
  light: require('../../../assets/yolum/path-light.png'),
  dark: require('../../../assets/yolum/path-dark.png'),
};

const HERO_RATIO = 16 / 9;
const HERO_FADE = 47;
const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };
const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

/** "9 hikâye" style count; each language has its own singular. */
export const countLabel = (key, count, lang) => t(count === 1 ? `${key}One` : key, lang, { count });

/** Mountain path scene with the page title and the reader's totals over its sky. */
export const YolumHero = ({ stats }) => {
  const { c, isDark, lang, width, gutter } = useLibraryTheme();
  const insets = useSafeAreaInsets();
  const height = Math.round(width / HERO_RATIO);
  const hasStats = Boolean(stats && stats.stories > 0);
  return (
    <View style={{ minHeight: height }}>
      <Image {...hidden} source={HERO[isDark ? 'dark' : 'light']} resizeMode="cover" style={[styles.heroImage, { width, height }]} />
      <LinearGradient
        pointerEvents="none"
        colors={[`${c.page}00`, c.page]}
        style={[styles.heroFade, { top: height - HERO_FADE, height: HERO_FADE }]}
      />
      {/* A light haze of the page colour keeps the title and totals readable over the scene. */}
      <LinearGradient
        pointerEvents="none"
        colors={[`${c.page}B3`, `${c.page}00`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.55, y: 0.9 }}
        style={[styles.heroImage, { width, height }]}
      />
      <View style={{ paddingHorizontal: gutter, paddingTop: Math.max(insets.top - 6, 24), paddingBottom: 24 }}>
        <Text accessibilityRole="header" style={[styles.heroTitle, { color: c.title }]}>{t('yolumTitle', lang)}</Text>
        {hasStats ? (
          <Text style={[styles.heroStats, { color: c.title }]}>
            {`${countLabel('yolumCountStories', stats.stories, lang)}  ·  ${countLabel('yolumCountTopics', stats.topics, lang)}`}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

// textTransform is not locale-aware: Turkish needs i → İ.
const UPPER_LOCALES = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', de: 'de-DE' };

export const Eyebrow = ({ children, style }) => {
  const { c, lang } = useLibraryTheme();
  return <Text style={[styles.eyebrow, { color: c.accent }, style]}>{String(children).toLocaleUpperCase(UPPER_LOCALES[lang])}</Text>;
};

/** Row that opens another Yolum page. `plain` drops the tinted circle (first-route and finished states). */
export const QuickLink = ({ icon, title, subtitle, plain, onPress }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      onPress={onPress}
      style={(state) => [styles.quick, pressed(state)]}
    >
      <View style={[styles.quickIcon, plain ? null : { backgroundColor: c.surface }]}>
        <LucideIcon name={icon} size={plain ? 24 : 20} color={c.accent} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.quickTitle, { color: c.title }]}>{title}</Text>
        {subtitle ? <Text style={[styles.quickSub, { color: c.muted }]}>{subtitle}</Text> : null}
      </View>
      <LucideIcon name="ChevronRight" size={18} color={c.body} />
    </Pressable>
  );
};

export const BigButton = ({ label, onPress, disabled, busy }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(busy) }}
      disabled={disabled}
      onPress={onPress}
      style={(state) => [styles.big, { backgroundColor: c.primary }, disabled && styles.disabled, pressed(state)]}
    >
      <Text style={[styles.bigText, { color: c.onPrimary }]}>{label}</Text>
    </Pressable>
  );
};

export const TextButton = ({ label, onPress }) => {
  const { c } = useLibraryTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={(state) => [styles.textButton, pressed(state)]}>
      <Text style={[styles.textButtonLabel, { color: c.accent }]}>{label}</Text>
    </Pressable>
  );
};

/** Centred drawing or icon, title, body and up to two actions. */
export const CenterMessage = ({ image, icon, title, body, actionLabel, onAction, linkLabel, onLink }) => {
  const { c } = useLibraryTheme();
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      {image ? <Image {...hidden} source={image} resizeMode="contain" style={styles.centerImage} /> : null}
      {icon ? <LucideIcon name={icon} size={36} color={c.accent} strokeWidth={2} style={styles.centerIcon} /> : null}
      <Text accessibilityRole="header" style={[styles.centerTitle, { color: c.title }]}>{title}</Text>
      {body ? <Text style={[styles.centerBody, { color: c.body }]}>{body}</Text> : null}
      {onAction ? <View style={styles.centerAction}><BigButton label={actionLabel} onPress={onAction} /></View> : null}
      {onLink ? <TextButton label={linkLabel} onPress={onLink} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroImage: { position: 'absolute', top: 0, left: 0 },
  heroFade: { position: 'absolute', left: 0, right: 0 },
  heroTitle: { fontFamily: 'Lora_700Bold', fontSize: 33.5, lineHeight: 40 },
  heroStats: { fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 20, marginTop: 2 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 11, lineHeight: 15, letterSpacing: 1.5 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80, paddingVertical: 12 },
  quickIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  quickTitle: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24 },
  quickSub: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 19, marginTop: 2 },
  big: { minHeight: 54, borderRadius: 15, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  bigText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  disabled: { opacity: 0.45 },
  textButton: { minHeight: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  textButtonLabel: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  center: { alignItems: 'center', paddingTop: 16 },
  centerImage: { width: 124, height: 124, marginBottom: 20 },
  centerIcon: { marginTop: 56, marginBottom: 36 },
  centerTitle: { fontFamily: 'Lora_700Bold', fontSize: 25, lineHeight: 32, textAlign: 'center' },
  centerBody: { fontFamily: 'Inter_400Regular', fontSize: 15.5, lineHeight: 23, textAlign: 'center', marginTop: 12 },
  centerAction: { alignSelf: 'stretch', marginTop: 28, marginBottom: 12 },
});
