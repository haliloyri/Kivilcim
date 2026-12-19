import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPercent } from '../../utils/locale';

/**
 * "Yolum" hero, boxless editorial style: light surface, amber frame with a
 * thick left strip, current title, progress to the next one and the screen's
 * single primary action. `p` is a HOME_PALETTE entry.
 */
const CareerHero = ({ p, pathChip, eyebrow, title, copy, next, cta, onShare, shareLabel, lang }) => (
  <View style={[styles.card, { backgroundColor: p.surfaceSoft, borderColor: p.amber }]}>
    {onShare ? (
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={shareLabel} onPress={onShare} style={styles.share}>
        <Ionicons name="share-outline" size={20} color={p.petrol} />
      </TouchableOpacity>
    ) : null}
    <View style={[styles.chip, { backgroundColor: p.amberTrack }]}>
      {pathChip ? <Ionicons name={pathChip.icon} size={14} color={p.amberText} /> : null}
      <Text selectable style={[styles.chipText, { color: p.amberText }]}>{pathChip ? pathChip.label : eyebrow}</Text>
    </View>
    <Text selectable style={[styles.title, { color: p.petrol }]}>{title}</Text>
    <Text selectable style={[styles.copy, { color: p.text }]}>{copy}</Text>

    {next ? (
      <View style={styles.next}>
        <View style={styles.nextHeader}>
          <Text selectable numberOfLines={1} style={[styles.nextLabel, { color: p.text }]}>{next.label}</Text>
          <Text selectable style={[styles.nextPct, { color: p.amberText }]}>{formatPercent(next.pct, lang)}</Text>
        </View>
        <View style={[styles.track, { backgroundColor: p.amberTrack }]}>
          <View style={[styles.fill, { width: `${Math.max(4, next.pct)}%`, backgroundColor: p.amber }]} />
        </View>
        {next.remaining ? <Text selectable style={[styles.remaining, { color: p.textSecondary }]}>{next.remaining}</Text> : null}
      </View>
    ) : null}

    {cta ? (
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={cta.label} accessibilityState={{ disabled: !!cta.disabled }} onPress={cta.onPress} style={[styles.cta, { backgroundColor: p.amber, opacity: cta.disabled ? 0.55 : 1 }]}>
        <Text selectable style={[styles.ctaText, { color: p.onAmber }]}>{cta.label}</Text>
        <Ionicons name="arrow-forward" size={18} color={p.onAmber} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1.5, borderLeftWidth: 6, paddingVertical: 20, paddingLeft: 18, paddingRight: 20, overflow: 'hidden' },
  share: { position: 'absolute', right: 8, top: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  chip: { alignSelf: 'flex-start', minHeight: 28, borderRadius: 14, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  title: { marginTop: 10, maxWidth: '82%', fontFamily: 'PlayfairDisplay_700Bold', fontSize: 25, lineHeight: 30 },
  copy: { marginTop: 6, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  next: { marginTop: 18, gap: 8 },
  nextHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nextLabel: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  nextPct: { fontFamily: 'Inter_700Bold', fontSize: 14, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  remaining: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  cta: { minHeight: 52, marginTop: 18, paddingHorizontal: 18, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});

export default CareerHero;
