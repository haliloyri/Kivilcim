import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';

// Brand motif: sun rising over a petrol card (same drawing as Home/Profile). Decorative only.
const HeroSun = ({ color }) => (
  <Svg
    width={150}
    height={116}
    viewBox="0 0 168 130"
    pointerEvents="none"
    style={{ position: 'absolute', right: -30, top: -26, transform: [{ scaleY: -1 }] }}
  >
    <Circle cx={96} cy={104} r={84} fill={color} opacity={0.08} />
    <Circle cx={96} cy={104} r={62} fill={color} opacity={0.14} />
    <Circle cx={96} cy={104} r={40} fill={color} opacity={0.95} />
    <Line x1={96} y1={40} x2={96} y2={22} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={60} y1={52} x2={50} y2={40} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={132} y1={52} x2={142} y2={40} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={40} y1={78} x2={24} y2={72} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    <Line x1={152} y1={78} x2={168} y2={72} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
  </Svg>
);

const HERO_TEXT = '#F5F1E8';
const HERO_SUB = '#D5E4E0';

// "Kaldığın yerden" card. All cards are equal peers (same surface, same CTA):
// the reader may pick any of them, so none is visually preferred.
export const ResumeCard = ({ story, progress, width, onPress }) => {
  const { colors, layout, lang } = useTheme();
  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  const catLabel = t(story.parent_cat || story.cat, lang) || '';
  const mins = Number(story?.min || story?.possible_read_minutes) || null;
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('libraryContinueCta', lang)}: ${story.title}`}
      style={{
        width, padding: 20, borderRadius: layout.radius.card, overflow: 'hidden',
        backgroundColor: colors.heroSurface, borderWidth: 1, borderColor: colors.heroBorder,
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 18, elevation: 6,
      }}
    >
      <HeroSun color={colors.dawn} />
      <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 1, color: colors.dawn, textTransform: 'uppercase' }} numberOfLines={1}>
        {toUpperFor(catLabel, lang)}{mins ? `  ·  ${mins} ${t('minLabel', lang)}` : ''}
      </Text>
      <Text style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, lineHeight: 26, color: HERO_TEXT, marginTop: 10, marginBottom: 18, maxWidth: '78%' }} numberOfLines={3}>
        {story.title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.18)' }}>
          <View style={{ width: `${Math.max(pct, 4)}%`, height: '100%', borderRadius: 3, backgroundColor: colors.dawn }} />
        </View>
        <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: HERO_SUB }}>
          {t('libraryProgressRead', lang, { pct })}
        </Text>
      </View>
      <View style={{ minHeight: 48, marginTop: 16, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.dawn }}>
        <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#2A1E08' }}>{t('libraryContinueCta', lang)}</Text>
        <Ionicons name="arrow-forward" size={17} color="#2A1E08" />
      </View>
    </TouchableOpacity>
  );
};

export default ResumeCard;
