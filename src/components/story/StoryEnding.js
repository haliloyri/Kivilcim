// StoryEnding — the last reader card, "Bir An Dur": a hero with Albi, one
// question handed back to the reader, one first step, and a quiet link to the
// conversation screen. Laid out edge to edge; it pads its own text.
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { DAILY_PALETTE } from '../../theme/theme';
import { CARD_GAP } from '../../utils/storyCards';
import { stripInline } from '../../utils/storyMarkup';
import Albi from '../Albi';

const HERO = {
  light: require('../../../assets/story-ending/light.webp'),
  dark: require('../../../assets/story-ending/dark.webp'),
};
const HERO_HEIGHT = 128;
const FADE_TOP = 20;
const FADE_BOTTOM = 42;
const GUTTER = 22;

/**
 * The question and the first step of a story, read from its last card.
 * @param {object[]} segments segments of the reader's 'apply' card
 * @returns {{question: string, step: {label: string, line: string}|null}|null}
 *   null when the story has no reflection question.
 */
export const getStoryEnding = (segments) => {
  const question = stripInline(segments.find((s) => s.type === 'reflection')?.content || '').trim();
  if (!question) return null;
  const step = segments.find((s) => s.type === 'usecase' && s.context === 'self' && (s.line || s.label)) || null;
  return { question, step };
};

// A longer translated title first makes room by shrinking Albi; past that it wraps.
const albiSize = ({ length }) => {
  if (length <= 11) return 109;
  if (length <= 15) return 84;
  return 72;
};

const StoryEnding = ({ ending, lang, onConversation }) => {
  const { isDark } = useTheme();
  const mode = isDark ? 'dark' : 'light';
  const c = DAILY_PALETTE[mode];
  const styles = makeStyles(c);
  const title = t('readerEndingTitle', lang);
  const fade = `${c.page}00`;

  return (
    <View>
      <View style={styles.hero}>
        <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image source={HERO[mode]} resizeMode="cover" style={styles.heroImage} />
          <LinearGradient colors={[c.page, fade]} style={[styles.fade, { top: 0, height: FADE_TOP }]} />
          <LinearGradient colors={[fade, c.page]} style={[styles.fade, { bottom: 0, height: FADE_BOTTOM }]} />
        </View>
        <View style={styles.heroText}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <View style={styles.rule} />
        </View>
        <Albi pose="dusunme" size={albiSize(title)} />
      </View>

      <View style={styles.body}>
        <Text style={styles.question}>{ending.question}</Text>

        {ending.step ? (
          <View style={styles.step}>
            <View style={styles.stepHead}>
              <Ionicons name="footsteps-outline" size={20} color={c.accent} />
              <Text style={styles.stepTitle} accessibilityRole="header">{t('readerFirstStep', lang)}</Text>
            </View>
            {ending.step.label ? <Text style={styles.stepText}>{ending.step.label}</Text> : null}
            {ending.step.line ? (
              <View style={styles.example}>
                <Text style={styles.exampleText}>{`“${ending.step.line}”`}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <TouchableOpacity
          onPress={onConversation}
          accessibilityRole="button"
          accessibilityLabel={t('homeDailyUseInConversation', lang)}
          style={styles.chat}
        >
          <Ionicons name="chatbubbles-outline" size={22} color={c.accent} />
          <Text style={styles.chatText}>{t('homeDailyUseInConversation', lang)}</Text>
          <Ionicons name="chevron-forward" size={18} color={c.accent} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const makeStyles = (c) => StyleSheet.create({
  hero: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: HERO_HEIGHT,
    // Pulled up over the card gap so the hero meets the progress line.
    marginTop: -CARD_GAP, paddingHorizontal: GUTTER, paddingVertical: 8, overflow: 'hidden',
  },
  // A percentage size, not absoluteFill: iOS otherwise draws the image at its own size.
  heroImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  fade: { position: 'absolute', left: 0, right: 0 },
  heroText: { flex: 1 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 36, lineHeight: 43, color: c.title },
  rule: { width: 36, height: 3, borderRadius: 2, marginTop: 8, backgroundColor: c.accent },
  body: { paddingHorizontal: GUTTER },
  question: { marginTop: 12, fontFamily: 'Lora_400Regular', fontSize: 23, lineHeight: 33, color: c.title },
  step: { marginTop: 32, padding: 18, borderRadius: 20, backgroundColor: c.surface },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepTitle: { flex: 1, fontFamily: 'Lora_700Bold', fontSize: 20, lineHeight: 26, color: c.title },
  stepText: { marginTop: 10, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, color: c.body },
  example: { marginTop: 16, paddingLeft: 14, borderLeftWidth: 3, borderLeftColor: c.accent },
  exampleText: { fontFamily: 'Lora_400Regular_Italic', fontSize: 17, lineHeight: 25, color: c.title },
  chat: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, marginTop: 24,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider,
  },
  chatText: { flex: 1, paddingVertical: 8, fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 22, color: c.accent },
});

export default StoryEnding;
