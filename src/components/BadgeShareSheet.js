import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, findNodeHandle, View, Text, Modal, Pressable, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../context/ThemeContext';
import { t } from '../locales/i18n';
import { BADGE_MAP, BADGE_IMAGES } from './BadgeIcon';
import { SCRIM, SHEET_RADIUS } from '../theme/theme';
import { getCareerVisual } from '../constants/careerVisuals';
import { getShareLabel } from '../utils/share';
import { toUpperFor } from '../utils/locale';
import useReducedMotion from '../hooks/useReducedMotion';
import { ANALYTICS_EVENTS, trackEvent } from '../utils/analytics';
import { getLogo } from '../constants/logos';
import { sceneFor } from '../features/achievements/visuals';
import { CelebrationHero, CelebrationIconEmblem, SURFACE, paletteOf } from './cards/CelebrationCard';

const buildLines = ({ badge, achievement }, name, lang) => {
  const title = achievement?.rankTitle || t(badge.titleKey, lang);
  const safeName = String(name || '').trim().slice(0, 30);
  const nameStr = safeName || t('badgeShareReaderFallback', lang);
  const l1 = achievement?.line
    ? achievement.line
    : achievement
    ? t('career.share.line', lang, { name: nameStr, title, path: achievement.pathLabel })
    : t('badgeShare.legacyLine', lang, { name: nameStr, title });
  const hook = safeName
    ? t('badgeShareMilestoneNamed', lang, { name: safeName })
    : t('badgeShareMilestoneFallback', lang);
  return { l1, hook: achievement?.hook || achievement?.evidenceSummary || hook, title };
};

// Design size of the shareable card. The preview renders the exact same card
// at this size and scales it down, so preview and exported PNG always match
// (fixed font sizes on a smaller preview box used to overflow and overlap).
const CARD_W = 360;
const CARD_H = { square: 450, story: 640 };

// The shareable card follows the in-app celebration window: the scene with
// Albi holding the medal, then the words on paper (light) or navy (dark).
//   hero   : Albor logo (top-left) · scene · Albi and medal
//   body   : kicker, serif title, path, line, stats panel (+quote in story)
//   footer : hairline, hook (max 2 lines), link — own reserved space
const ShareCard = ({ badge, achievement, theme, lang, name, quote, tall, shareLink }) => {
  const dark = theme === 'dark';
  const p = paletteOf(dark);
  const surface = SURFACE[dark ? 'dark' : 'light'];
  const panel = dark ? p.page : p.surface;
  const { l1, hook, title } = buildLines({ badge, achievement }, name, lang);
  const visual = achievement ? getCareerVisual(achievement.visualKey) : null;
  const emblemImage = achievement ? (achievement.icon ? null : visual.image) : BADGE_IMAGES[badge?.id];
  const emblemIcon = achievement ? (achievement.icon || visual.icon) : (BADGE_MAP[badge?.id]?.icon || 'trophy');
  const earnedDate = achievement?.earnedDate ? String(achievement.earnedDate).slice(0, 10) : null;
  const stats = (achievement?.stats || []).filter((stat) => Number(stat.value) > 0);
  const kicker = achievement?.kicker || null;

  return (
    <View style={[s.card, { backgroundColor: surface, height: tall ? CARD_H.story : CARD_H.square }]}>
      <CelebrationHero
        scene={sceneFor(achievement?.scene || 'reading')}
        pose="hold"
        width={CARD_W}
        height={tall ? 262 : 158}
        surface={surface}
        isDark={dark}
        emblem={emblemImage
          ? <Image source={emblemImage} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          : <CelebrationIconEmblem icon={emblemIcon} size={tall ? 22 : 16} />}
      />
      <View style={s.brand}>
        <Image source={getLogo(true)} style={s.brandLogo} resizeMode="contain" />
        <Text style={s.brandText}>Albor</Text>
      </View>

      <View style={[s.body, tall && { justifyContent: 'center' }]}>
        {kicker ? <Text style={[s.kicker, { color: p.accent }]} numberOfLines={1}>{toUpperFor(kicker, lang)}</Text> : null}
        <Text
          style={[s.title, { color: p.title }]}
          numberOfLines={stats.length && !tall ? 1 : 2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {title}
        </Text>
        {achievement?.pathLabel ? <Text style={[s.sub, { color: p.accent }]} numberOfLines={1}>{achievement.pathLabel}</Text> : null}
        {achievement?.subLabel ? <Text style={[s.sub, { color: p.muted }]} numberOfLines={1}>{achievement.subLabel}</Text> : null}

        <Text style={[s.line, { color: p.body }]} numberOfLines={stats.length ? 2 : 3}>{l1}</Text>

        {stats.length ? (
          <View style={[s.panel, { backgroundColor: panel }]}>
            {stats.map((stat, index) => (
              <View key={stat.label} style={[s.stat, index > 0 && { borderLeftWidth: 1, borderLeftColor: p.divider }]}>
                <Text style={[s.statValue, { color: p.title }]}>{String(stat.value)}</Text>
                <Text style={[s.statLabel, { color: p.muted }]} numberOfLines={1}>{stat.label}</Text>
              </View>
            ))}
          </View>
        ) : earnedDate ? (
          <Text style={[s.date, { color: p.muted }]}>{t('career.share.earnedDate', lang, { date: earnedDate })}</Text>
        ) : null}

        {tall && quote ? (
          <View style={[s.quoteWrap, { backgroundColor: panel, borderLeftColor: p.accent }]}>
            <Text style={[s.quote, { color: p.title }]} numberOfLines={4}>{`“${quote.q}”`}</Text>
            <Text style={[s.author, { color: p.muted }]}>{`— ${quote.a}`}</Text>
          </View>
        ) : null}
      </View>

      <View style={[s.footer, { borderTopColor: p.divider }]}>
        <Text
          style={[s.hook, { color: p.title }]}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {hook}
        </Text>
        {shareLink ? <Text style={[s.link, { color: p.muted }]}>{shareLink}</Text> : null}
      </View>
    </View>
  );
};

// Preview = the real card at design size, scaled to fit `boxWidth`.
const ScaledCard = ({ boxWidth, tall, ...props }) => {
  const h = tall ? CARD_H.story : CARD_H.square;
  const scale = boxWidth / CARD_W;
  return (
    <View style={{ width: boxWidth, height: h * scale, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(36,33,30,0.14)' }}>
      <View
        style={{
          position: 'absolute', width: CARD_W, height: h,
          left: (boxWidth - CARD_W) / 2, top: (h * scale - h) / 2,
          transform: [{ scale }],
        }}
      >
        <ShareCard tall={tall} {...props} />
      </View>
    </View>
  );
};

const BadgeShareSheet = ({ visible, badge, achievement = null, name, quote, onClose }) => {
  const { lang, isDark } = useTheme();
  const p = paletteOf(isDark);
  const [theme, setTheme] = useState('light');
  const [capFmt, setCapFmt] = useState('square');
  const [busy, setBusy] = useState(false);
  const captureRefView = useRef(null);
  const titleRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const shareLink = getShareLabel(lang);

  useEffect(() => {
    if (!visible) return undefined;
    const timeout = setTimeout(() => {
      const nodeHandle = findNodeHandle(titleRef.current);
      if (nodeHandle) AccessibilityInfo.setAccessibilityFocus(nodeHandle);
    }, 250);
    return () => clearTimeout(timeout);
  }, [visible]);

  if (!badge && !achievement) return null;
  const shareTitle = achievement?.rankTitle || (badge ? t(badge.titleKey, lang) : t('career.title', lang));

  const neutral = { bg: p.surface, text: p.muted };

  const share = async (format) => {
    if (busy) return;
    setCapFmt(format);
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 100));
      const dims = format === 'story' ? { width: 1080, height: 1920 } : { width: 1080, height: 1350 };
      const uri = await captureRef(captureRefView, { format: 'png', quality: 1, ...dims });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: shareTitle });
        trackEvent(ANALYTICS_EVENTS.SHARE_CARD_EXPORTED, {
          kind: achievement?.kind || (achievement ? 'rank' : 'badge'),
          format,
          theme,
          hasStats: Boolean(achievement?.stats),
          badgeId: badge?.id,
        });
      }
    } catch (e) {
      console.warn('Badge share failed:', e?.message);
    } finally {
      setBusy(false);
    }
  };

  const Chip = ({ active, label, onPress }) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={{ flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12, paddingVertical: 9, backgroundColor: active ? p.primary : neutral.bg }}
    >
      <Text style={{ fontFamily: active ? 'Inter_600SemiBold' : 'Inter_500Medium', fontSize: 14, color: active ? p.onPrimary : neutral.text }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'fade' : 'slide'} onRequestClose={onClose} accessibilityViewIsModal>
      <View style={[st.overlay, { backgroundColor: SCRIM }]} testID="badge-share-overlay">
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[st.sheet, { backgroundColor: p.page }]}>
          <View style={st.handle} />
          <View style={st.headerRow}>
            <Text ref={titleRef} accessible accessibilityRole="header" style={[st.title, { color: p.title }]}>{t(achievement?.headingKey || (achievement?.kind === 'weekly' ? 'career.share.weekCta' : achievement ? 'career.share.title' : 'badgeShare.title'), lang)}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('career.close', lang)} onPress={onClose} style={st.closeButton}>
              <Ionicons name="close" size={22} color={p.muted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={[st.previewWrap, { backgroundColor: p.surface }]}>
<ScaledCard boxWidth={capFmt === 'story' ? 226 : 268} badge={badge} achievement={achievement} theme={theme} lang={lang} name={name} quote={quote} tall={capFmt === 'story'} shareLink={shareLink} />
            </View>

            <Text style={[st.label, { color: p.muted }]}>{t('badgeShare.format', lang)}</Text>
            <View style={st.row}>
              <Chip active={capFmt === 'square'} label={t('badgeShare.post', lang)} onPress={() => setCapFmt('square')} />
              <Chip active={capFmt === 'story'} label={t('badgeShare.story', lang)} onPress={() => setCapFmt('story')} />
            </View>

            <Text style={[st.label, { color: p.muted, marginTop: 14 }]}>{t('badgeShare.theme', lang)}</Text>
            <View style={st.row}>
              <Chip active={theme === 'light'} label={t('badgeShare.light', lang)} onPress={() => setTheme('light')} />
              <Chip active={theme === 'dark'} label={t('badgeShare.dark', lang)} onPress={() => setTheme('dark')} />
            </View>

            <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('badgeShare.share', lang)} accessibilityState={{ disabled: busy }} style={[st.shareBtn, { backgroundColor: p.primary, marginTop: 22, marginBottom: 8 }, busy && { opacity: 0.6 }]} onPress={() => share(capFmt)} disabled={busy}>
              <Ionicons name="share-social-outline" size={17} color={p.onPrimary} />
              <Text style={[st.shareText, { color: p.onPrimary }]}>{t('badgeShare.share', lang)}</Text>
            </TouchableOpacity>
            {busy ? <ActivityIndicator color={p.accent} style={{ marginTop: 6 }} /> : null}
          </ScrollView>
        </View>
      </View>

      <View style={st.captureHost} pointerEvents="none">
        <View
          ref={captureRefView}
          collapsable={false}
          style={{ width: CARD_W, height: capFmt === 'story' ? CARD_H.story : CARD_H.square }}
        >
          <ShareCard badge={badge} achievement={achievement} theme={theme} lang={lang} name={name} quote={quote} tall={capFmt === 'story'} shareLink={shareLink} />
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  card: { width: CARD_W, overflow: 'hidden' },
  brand: { position: 'absolute', left: 16, top: 16, flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15, backgroundColor: '#172B44' },
  brandLogo: { width: 18, height: 18 },
  brandText: { fontFamily: 'Lora_700Bold', fontSize: 16, color: '#FFF9EF' },
  body: { flex: 1, paddingHorizontal: 26, paddingTop: 4, paddingBottom: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kicker: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 1.2, textAlign: 'center' },
  title: { alignSelf: 'stretch', fontFamily: 'Lora_700Bold', fontSize: 26, lineHeight: 32, textAlign: 'center', marginTop: 4 },
  sub: { fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'center', marginTop: 3 },
  line: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  panel: { flexDirection: 'row', alignSelf: 'stretch', borderRadius: 14, paddingVertical: 10, marginTop: 10 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'Lora_700Bold', fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 2 },
  date: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 10 },
  quoteWrap: { alignSelf: 'stretch', marginTop: 18, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderLeftWidth: 3 },
  quote: { fontFamily: 'Lora_400Regular_Italic', fontSize: 14, lineHeight: 20 },
  author: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 6 },
  footer: { borderTopWidth: 1, marginHorizontal: 26, paddingTop: 10, paddingBottom: 14, alignItems: 'center' },
  hook: { fontFamily: 'Lora_700Bold', fontSize: 16, lineHeight: 20, textAlign: 'center' },
  link: { fontFamily: 'Inter_500Medium', fontSize: 11, letterSpacing: 0.6, marginTop: 6 },
});

const st = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: SHEET_RADIUS, borderTopRightRadius: SHEET_RADIUS, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28, maxHeight: '92%' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(128,128,128,0.45)', marginBottom: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 22 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  previewWrap: { alignItems: 'center', marginVertical: 14, paddingVertical: 18, borderRadius: 20 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 0.9, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shareBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, minHeight: 52 },
  shareText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  captureHost: { position: 'absolute', top: -10000, left: 0 },
});

export default BadgeShareSheet;
