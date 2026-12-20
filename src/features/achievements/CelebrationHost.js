import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, AppState, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, findNodeHandle, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { t } from '../../locales/i18n';
import LucideIcon from '../../components/icons/LucideIcon';
import useReducedMotion from '../../hooks/useReducedMotion';
import { useLibraryTheme } from '../../components/library/LibraryParts';
import { ACHIEVEMENT_BY_ID } from './catalog';
import { earnedOf, kickerOf, titleOf } from './copy';
import {
  ALBI_CANVAS, MEDAL_IN_ALBI, albiFor, medalFor, sceneFor,
} from './visuals';
import { useAchievements } from './AchievementsContext';

// The one celebration window (prompts/02-Modal-UX.md). It opens when an award
// is stored with a pending celebration and nothing else is on screen: not
// during reading, a question, the microphone, a share sheet or another modal.

const SCRIM = 'rgba(3, 13, 32, 0.67)';
const SURFACE = { light: '#FFF9EF', dark: '#1E3046' };
const SCENE_TINT = { light: 'rgba(16, 30, 48, 0.06)', dark: 'rgba(16, 30, 48, 0.54)' };
const HERO = { width: 346, height: 224 };
const ALBI_SIZE = 204;
const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

const MedalImage = ({ id, size, style }) => {
  const source = medalFor(id);
  const { c } = useLibraryTheme();
  if (!source) {
    return (
      <View {...hidden} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }, style]}>
        <LucideIcon name="Award" size={size * 0.5} color={c.onPrimary} />
      </View>
    );
  }
  return <Image {...hidden} source={source} resizeMode="contain" style={[{ width: size, height: size }, style]} />;
};

/** Albi holding the medal; both scale together inside one box. */
const AlbiWithMedal = ({ def, size }) => {
  const pose = albiFor(def.pose);
  if (!pose) return <MedalImage id={def.id} size={size * 0.6} />;
  const [cx, cy, diameter] = MEDAL_IN_ALBI[def.pose];
  const scale = size / ALBI_CANVAS;
  return (
    <View {...hidden} style={{ width: size, height: size }}>
      <Image source={pose} resizeMode="contain" style={{ width: size, height: size }} />
      <MedalImage
        id={def.id}
        size={diameter * scale}
        style={{ position: 'absolute', left: (cx - diameter / 2) * scale, top: (cy - diameter / 2) * scale }}
      />
    </View>
  );
};

export const CelebrationCard = ({ pending, onContinue, onSeeAll }) => {
  const { c, isDark, lang } = useLibraryTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const appear = useRef(new Animated.Value(0)).current;
  const titleRef = useRef(null);
  const def = ACHIEVEMENT_BY_ID[pending.primary];
  const extra = (pending.more || []).filter((id) => ACHIEVEMENT_BY_ID[id]);
  const cardWidth = Math.min(width - 44, 390);
  // Large text: a smaller scene leaves room for the words (prompts/02-Modal-UX.md).
  const heroHeight = Math.round(cardWidth * (HERO.height / HERO.width) * ((fontScale || 1) >= 1.3 ? 0.7 : 1));
  const albiSize = Math.min(ALBI_SIZE, heroHeight - 10);
  const surface = SURFACE[isDark ? 'dark' : 'light'];
  const scene = sceneFor(def.scene);
  const title = titleOf(def, lang);
  const description = earnedOf(def, lang);
  const moreLabel = extra.length === 1 ? t('ach.moreOne', lang) : t('ach.more', lang, { count: extra.length });

  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    // Read once: title, what was done and how many more.
    AccessibilityInfo.announceForAccessibility([title, description, extra.length ? moreLabel : null].filter(Boolean).join('. '));
    const node = findNodeHandle(titleRef.current);
    if (node) setTimeout(() => AccessibilityInfo.setAccessibilityFocus(node), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.txId]);

  const scale = reduceMotion ? 1 : appear.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] });
  return (
    <Animated.View
      accessibilityViewIsModal
      style={[styles.card, {
        width: cardWidth,
        maxHeight: height - insets.top - insets.bottom - 32,
        backgroundColor: surface,
        opacity: appear,
        transform: [{ scale }],
      }]}
    >
      <ScrollView bounces={false} style={styles.scrollArea} contentContainerStyle={styles.scroll}>
        <View style={{ height: heroHeight, overflow: 'hidden' }}>
          {scene ? <Image {...hidden} source={scene} resizeMode="cover" style={StyleSheet.absoluteFill} /> : null}
          {scene ? <View {...hidden} style={[StyleSheet.absoluteFill, { backgroundColor: SCENE_TINT[isDark ? 'dark' : 'light'] }]} /> : null}
          {scene ? (
            <LinearGradient
              {...hidden}
              pointerEvents="none"
              colors={[`${surface}00`, surface]}
              locations={[0.53, 1]}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <View style={styles.albi}>
            <AlbiWithMedal def={def} size={albiSize} />
          </View>
        </View>

        <View style={styles.content}>
          <Text style={[styles.kicker, { color: c.accent }]}>{kickerOf(def, lang).toLocaleUpperCase(lang)}</Text>
          <Text ref={titleRef} accessibilityRole="header" style={[styles.title, { color: c.title }]}>{title}</Text>
          <Text style={[styles.body, { color: c.body }]}>{description}</Text>
          {extra.length ? (
            <View style={styles.more}>
              <View {...hidden} style={styles.moreMedals}>
                {extra.slice(0, 2).map((id) => <MedalImage key={id} id={id} size={34} />)}
              </View>
              <Text style={[styles.moreText, { color: c.title }]}>{moreLabel}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Outside the scroll view so the action stays on screen with large text. */}
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ach.continue', lang)}
          onPress={onContinue}
          style={({ pressed }) => [styles.primary, { backgroundColor: c.primary }, pressed && styles.pressed]}
        >
          <Text style={[styles.primaryText, { color: c.onPrimary }]}>{t('ach.continue', lang)}</Text>
        </Pressable>
        {extra.length ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ach.seeCollection', lang)}
            onPress={onSeeAll}
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          >
            <Text style={[styles.secondaryText, { color: c.accent }]}>{t('ach.seeCollection', lang)}</Text>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('ach.close', lang)}
        onPress={onContinue}
        hitSlop={8}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
      >
        <View style={styles.closeDisc}>
          <LucideIcon name="X" size={18} color="#FFFFFF" />
        </View>
      </Pressable>
    </Animated.View>
  );
};

/** Mounted once at the app root, outside the navigator. */
const CelebrationHost = ({ navigationRef, navigationReady }) => {
  const { ready, pending, presentationBlocked, dismissCelebration } = useAchievements();
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const [shown, setShown] = useState(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);

  // Open only when nothing else holds the screen; once open, stay until closed.
  useEffect(() => {
    if (shown || !pending || !ready || !navigationReady || !foreground || presentationBlocked) return undefined;
    if (!ACHIEVEMENT_BY_ID[pending.primary]) { dismissCelebration(pending.txId); return undefined; }
    const timer = setTimeout(() => setShown(pending), 400);
    return () => clearTimeout(timer);
  }, [shown, pending, ready, navigationReady, foreground, presentationBlocked, dismissCelebration]);

  const close = () => {
    if (shown) dismissCelebration(shown.txId);
    setShown(null);
  };
  const seeAll = () => {
    close();
    navigationRef?.current?.navigate('MainTabs', { screen: 'ProgressTab', params: { screen: 'YolumAwards', initial: false } });
  };

  return (
    <Modal visible={Boolean(shown)} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {/* The scrim catches taps but does not close: a stray tap must not dismiss the award. */}
      <View style={[styles.scrim, { backgroundColor: SCRIM }]}>
        {shown ? <CelebrationCard pending={shown} onContinue={close} onSeeAll={seeAll} /> : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 26, overflow: 'hidden' },
  scrollArea: { flexGrow: 0, flexShrink: 1 },
  scroll: { flexGrow: 1 },
  albi: { position: 'absolute', top: 10, left: 0, right: 0, alignItems: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4, alignItems: 'center' },
  kicker: { fontFamily: 'Inter_700Bold', fontSize: 11.5, lineHeight: 16, letterSpacing: 1.2, textAlign: 'center' },
  title: { fontFamily: 'Lora_700Bold', fontSize: 26, lineHeight: 33, textAlign: 'center', marginTop: 6 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  moreMedals: { flexDirection: 'row', gap: 6 },
  moreText: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19, flexShrink: 1 },
  footer: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 4 },
  primary: { minHeight: 54, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryText: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, textAlign: 'center' },
  secondary: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 20, textAlign: 'center' },
  close: { position: 'absolute', top: 12, right: 12, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  closeDisc: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#172B44', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});

export default CelebrationHost;
