import React, { useEffect, useRef } from 'react';
import {
  Animated, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import LucideIcon from '../../components/icons/LucideIcon';
import useReducedMotion from '../../hooks/useReducedMotion';
import { useLibraryTheme } from '../../components/library/LibraryParts';
import { ALBI_CANVAS, MEDAL_IN_ALBI, albiFor } from './visuals';

// The celebration window's look (prompts/02-Modal-UX.md), shared by awards
// and career titles. It holds no state of its own beyond the entrance.

export const SCRIM = 'rgba(3, 13, 32, 0.67)';
const SURFACE = { light: '#FFF9EF', dark: '#1E3046' };
const SCENE_TINT = { light: 'rgba(16, 30, 48, 0.06)', dark: 'rgba(16, 30, 48, 0.54)' };
const HERO = { width: 346, height: 224 };
const ALBI_SIZE = 204;
export const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

/**
 * Albi holding a medal; both scale together inside one box. `renderMedal`
 * draws the medal at the size it is given.
 */
const AlbiWithMedal = ({ pose, size, renderMedal }) => {
  const source = albiFor(pose);
  if (!source) return renderMedal(size * 0.6);
  const [cx, cy, diameter] = MEDAL_IN_ALBI[pose];
  const scale = size / ALBI_CANVAS;
  return (
    <View {...hidden} style={{ width: size, height: size }}>
      <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />
      <View style={{ position: 'absolute', left: (cx - diameter / 2) * scale, top: (cy - diameter / 2) * scale }}>
        {renderMedal(diameter * scale)}
      </View>
    </View>
  );
};

/**
 * The celebration window's shell, shared by awards and career titles: the
 * scene with Albi holding the medal, the words (children), the actions
 * (footer) and the close button. `frameKey` replays the entrance.
 */
export const CelebrationFrame = ({
  frameKey, scene, pose, renderMedal, children, footer, onClose, closeLabel,
}) => {
  const { isDark } = useLibraryTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const appear = useRef(new Animated.Value(0)).current;
  const cardWidth = Math.min(width - 44, 390);
  // Large text: a smaller scene leaves room for the words (prompts/02-Modal-UX.md).
  const heroHeight = Math.round(cardWidth * (HERO.height / HERO.width) * ((fontScale || 1) >= 1.3 ? 0.7 : 1));
  const albiSize = Math.min(ALBI_SIZE, heroHeight - 10);
  const surface = SURFACE[isDark ? 'dark' : 'light'];

  useEffect(() => {
    appear.setValue(0);
    Animated.timing(appear, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey]);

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
            <AlbiWithMedal pose={pose} size={albiSize} renderMedal={renderMedal} />
          </View>
        </View>

        <View style={styles.content}>{children}</View>
      </ScrollView>

      {/* Outside the scroll view so the action stays on screen with large text. */}
      <View style={styles.footer}>{footer}</View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={onClose}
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

export const celebrationStyles = StyleSheet.create({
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

const styles = celebrationStyles;
