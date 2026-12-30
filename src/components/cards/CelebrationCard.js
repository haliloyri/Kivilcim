import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';
import { DAILY_PALETTE, SCRIM } from '../../theme/theme';
import { ALBI_CANVAS, MEDAL_IN_ALBI, albiFor } from '../../features/achievements/visuals';

// Celebration window (Yolum design kit, prompts/02-Modal-UX.md): a category
// scene on top, Albi holding the emblem in the medal disk, paper body below.
export const SURFACE = { light: '#FFF9EF', dark: '#1E3046' };
const SCENE_TINT = { light: 'rgba(16, 30, 48, 0.06)', dark: 'rgba(16, 30, 48, 0.54)' };
const HERO = { width: 346, height: 224 };
const ALBI_SIZE = 204;
const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' };

export const paletteOf = (isDark) => DAILY_PALETTE[isDark ? 'dark' : 'light'];

/** Scene, tint, fade to the card surface, and Albi with the emblem in the medal disk. */
export const CelebrationHero = ({ scene, pose, emblem, width, height, surface, isDark }) => {
  const albi = albiFor(pose);
  const albiSize = Math.min(ALBI_SIZE, height - 10);
  const scale = albiSize / ALBI_CANVAS;
  const [cx, cy, diameter] = MEDAL_IN_ALBI[pose] || MEDAL_IN_ALBI.hold;
  const disk = diameter * scale;
  return (
    <View {...hidden} style={{ width, height, overflow: 'hidden' }}>
      {scene ? <Image source={scene} resizeMode="cover" style={StyleSheet.absoluteFill} /> : null}
      {scene ? <View style={[StyleSheet.absoluteFill, { backgroundColor: SCENE_TINT[isDark ? 'dark' : 'light'] }]} /> : null}
      {scene ? (
        <LinearGradient pointerEvents="none" colors={[`${surface}00`, surface]} locations={[0.53, 0.97]} style={StyleSheet.absoluteFill} />
      ) : null}
      {albi ? (
        <View style={[styles.albi, { width: albiSize, height: albiSize, marginLeft: -albiSize / 2 }]}>
          <Image source={albi} resizeMode="contain" style={{ width: albiSize, height: albiSize }} />
          {emblem ? (
            <View
              style={[styles.disk, {
                left: (cx - diameter / 2) * scale, top: (cy - diameter / 2) * scale, width: disk, height: disk, borderRadius: disk / 2,
              }]}
            >
              {emblem}
            </View>
          ) : null}
        </View>
      ) : (
        // No Albi: the emblem alone, centred.
        <View style={[styles.disk, styles.diskAlone, { width: albiSize * 0.6, height: albiSize * 0.6, borderRadius: albiSize * 0.3, marginLeft: -albiSize * 0.3 }]}>
          {emblem}
        </View>
      )}
    </View>
  );
};

/**
 * Shared celebration card (learning milestones and other career moments).
 *
 * `scene`  image source for the top area; null leaves a plain surface.
 * `pose`   Albi pose: "hold" | "raise" | "jump".
 * `emblem` node drawn inside Albi's medal disk (an image or an icon disc).
 */
export const CelebrationCard = ({
  scene,
  pose = 'hold',
  emblem,
  kicker,
  title,
  subtitle,
  description,
  onClose,
  closeLabel,
  stats,
  children,
  actions,
}) => {
  const { isDark, lang } = useTheme();
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const p = paletteOf(isDark);
  const surface = SURFACE[isDark ? 'dark' : 'light'];
  const width = Math.min(screenWidth - 44, 390);
  // Large text: a smaller scene leaves room for the words.
  const heroHeight = Math.round(width * (HERO.height / HERO.width) * ((fontScale || 1) >= 1.3 ? 0.7 : 1));
  return (
    <View style={[styles.card, { width, backgroundColor: surface }]}>
      <CelebrationHero scene={scene} pose={pose} emblem={emblem} width={width} height={heroHeight} surface={surface} isDark={isDark} />
      {onClose ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={closeLabel || t('career.close', lang)}
          onPress={onClose}
          style={styles.close}
        >
          <View style={styles.closeDisc}>
            <Ionicons name="close" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      ) : null}
      <View style={styles.body}>
        {kicker ? <Text style={[styles.kicker, { color: p.accent }]}>{toUpperFor(kicker, lang)}</Text> : null}
        {title ? <Text accessibilityRole="header" style={[styles.title, { color: p.title }]}>{title}</Text> : null}
        {subtitle ? <Text style={[styles.subtitle, { color: p.accent }]}>{subtitle}</Text> : null}
        {description ? <Text style={[styles.desc, { color: p.body }]}>{description}</Text> : null}
        {stats ? <CelebrationStats items={stats} /> : null}
        {children}
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
    </View>
  );
};

/** Pill chip: tone "success" | "muted" | "reward". */
export const CelebrationChip = ({ tone = 'success', icon, label }) => {
  const { colors } = useTheme();
  const palette = {
    success: { bg: `${colors.success}22`, fg: colors.success },
    muted: { bg: colors.surfaceContainerHigh, fg: colors.textSecondary },
    reward: { bg: `${colors.dawn}38`, fg: colors.dawnText },
  }[tone];
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      {icon ? <Ionicons name={icon} size={14} color={palette.fg} /> : null}
      <Text style={[styles.chipText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
};

/** Stat row: [{ value, label }]. */
export const CelebrationStats = ({ items }) => {
  const { colors } = useTheme();
  const shown = (items || []).filter((item) => Number(item.value) > 0);
  if (!shown.length) return null;
  return (
    <View style={[styles.stats, { backgroundColor: colors.primaryContainer }]}>
      {shown.map((item, i) => (
        <View key={item.label} style={[styles.stat, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.text }]}>{String(item.value)}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
};

/** Icon emblem for Albi's medal disk: navy disc with a gold ring. */
export const CelebrationIconEmblem = ({ icon, size = 30 }) => (
  <View accessible={false} style={styles.iconEmblem}>
    <Ionicons name={icon} size={size} color="#FFF9EF" />
  </View>
);

/** Buttons. variant: "primary" (filled, the single main action) | "secondary" (outlined) | "text". */
export const CelebrationButton = ({ variant = 'primary', icon, label, onPress, tone = 'neutral', disabled }) => {
  const { isDark } = useTheme();
  const p = paletteOf(isDark);
  const isPrimary = variant === 'primary';
  const isText = variant === 'text';
  const fg = isPrimary ? p.onPrimary : isText ? p.muted : tone === 'primary' ? p.accent : p.title;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.btn,
        isPrimary && { backgroundColor: p.primary, minHeight: 54 },
        variant === 'secondary' && { borderWidth: 1, borderColor: tone === 'primary' ? p.accent : p.divider },
        isText && { minHeight: 48 },
        disabled && { opacity: 0.6 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={17} color={fg} /> : null}
      <Text style={[styles.btnText, { color: fg }, !isPrimary && { fontSize: 15 }]}>{label}</Text>
    </TouchableOpacity>
  );
};

/** Quote block with an accent bar. */
export const CelebrationQuote = ({ quote, author }) => {
  const { isDark } = useTheme();
  const p = paletteOf(isDark);
  return (
    <View style={[styles.quote, { backgroundColor: isDark ? p.page : p.surface, borderLeftColor: p.accent }]}>
      <Text style={[styles.quoteText, { color: p.title }]}>{`“${quote}”`}</Text>
      <Text style={[styles.quoteAuthor, { color: p.muted }]}>{`— ${author}`}</Text>
    </View>
  );
};

/** Shared backdrop wrapper style for the modals that host a CelebrationCard. */
export const celebrationBackdrop = () => ({
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
  paddingHorizontal: 20,
  paddingVertical: 24,
  backgroundColor: SCRIM,
});

const styles = StyleSheet.create({
  card: { borderRadius: 26, overflow: 'hidden' },
  albi: { position: 'absolute', top: 10, left: '50%' },
  disk: { position: 'absolute', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  diskAlone: { top: 24, left: '50%' },
  close: { position: 'absolute', top: 12, right: 12, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', zIndex: 3 },
  closeDisc: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#172B44', alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, alignItems: 'center' },
  kicker: { fontFamily: 'Inter_700Bold', fontSize: 11.5, lineHeight: 16, letterSpacing: 1.2, textAlign: 'center' },
  title: { fontFamily: 'Lora_700Bold', fontSize: 26, lineHeight: 33, textAlign: 'center', marginTop: 6 },
  subtitle: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19, textAlign: 'center', marginTop: 4 },
  desc: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 14, borderRadius: 16, marginTop: 14 },
  chipText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16, paddingVertical: 12, borderRadius: 14 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 2 },
  actions: { alignSelf: 'stretch', gap: 4, marginTop: 16 },
  btn: { minHeight: 48, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  iconEmblem: { flex: 1, alignSelf: 'stretch', backgroundColor: '#172B44', borderWidth: 3, borderColor: '#C9893F', borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  quote: { alignSelf: 'stretch', marginTop: 18, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderLeftWidth: 3 },
  quoteText: { fontFamily: 'Lora_400Regular_Italic', fontSize: 15, lineHeight: 22 },
  quoteAuthor: { fontFamily: 'Inter_500Medium', fontSize: 12, marginTop: 6 },
});

export default CelebrationCard;
