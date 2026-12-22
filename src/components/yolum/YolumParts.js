import React from 'react';
import {
  Image, Pressable, StyleSheet, Text, View,
} from 'react-native';
import TabHero from '../TabHero';
import { t } from '../../locales/i18n';
import LucideIcon from '../icons/LucideIcon';
import { useLibraryTheme } from '../library/LibraryParts';

// Building blocks of the Yolum tab (Albor design kit, Albor-Yolum).

const HERO = {
  light: require('../../../assets/yolum/path-light.png'),
  dark: require('../../../assets/yolum/path-dark.png'),
};

const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };
const pressed = ({ pressed: isPressed }) => (isPressed ? { opacity: 0.7 } : null);

/** "9 hikâye" style count; each language has its own singular. */
export const countLabel = (key, count, lang) => t(count === 1 ? `${key}One` : key, lang, { count });

export const YolumHero = ({ stats }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  return (
    <View>
      <TabHero title={t('yolumTitle', lang)} source={HERO[isDark ? 'dark' : 'light']} c={c} gutter={gutter} />
      {stats?.stories > 0 ? (
        <Text style={[styles.heroStats, { color: c.title, paddingHorizontal: gutter }]}>
          {`${countLabel('yolumCountStories', stats.stories, lang)}  ·  ${countLabel('yolumCountTopics', stats.topics, lang)}`}
        </Text>
      ) : null}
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
