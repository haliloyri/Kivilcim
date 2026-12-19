import React from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { toUpperFor } from '../../utils/locale';
import { getCategoryImage, getCategoryTheme } from '../../utils/categoryImages';
import { listReachedMilestones } from '../../utils/learningMilestones';
import { HOME_PALETTE } from '../../theme/theme';
import CareerSectionHeading from './CareerSectionHeading';

/**
 * "Öğrendiklerin" — answers "what did I actually get from this?" with books,
 * ideas, minutes, the strongest area, a small mind map and the latest ideas.
 */
const CareerLearnedSection = ({ summary, onOpenStory, onOpenMilestone }) => {
  const { isDark, lang } = useTheme();
  const p = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const surface = { backgroundColor: p.surfaceSoft, borderColor: p.hairline };
  if (!summary) return null;
  const isEmpty = summary.ideas === 0;
  const maxCount = Math.max(1, ...summary.categories.map((category) => category.count));
  const reachedMilestones = listReachedMilestones(summary);
  const kpis = [
    [summary.books, 'career.learned.books'],
    [summary.ideas, 'career.learned.ideas'],
    [summary.minutes, 'career.learned.minutes'],
  ];

  return (
    <View style={styles.section}>
      <CareerSectionHeading p={p}>{t('career.learned.title', lang)}</CareerSectionHeading>
        {isEmpty ? (
          <View style={styles.emptyRow}>
            <View style={[styles.emptyIcon, { backgroundColor: p.amberTrack }]}>
              <Ionicons name="library-outline" size={20} color={p.petrol} />
            </View>
            <Text style={[styles.body, { color: p.textSecondary, flex: 1 }]}>{t('career.learned.empty', lang)}</Text>
          </View>
        ) : (
          <>
            <View style={styles.kpiRow}>
              {kpis.map(([value, labelKey], index) => (
                <View key={labelKey} style={[styles.kpi, index > 0 && { borderLeftWidth: 1, borderColor: p.hairline }]}>
                  <Text style={[styles.kpiValue, { color: p.text }]}>{String(value)}</Text>
                  <Text style={[styles.kpiLabel, { color: p.textSecondary }]}>{t(labelKey, lang)}</Text>
                </View>
              ))}
            </View>

            {summary.nextBookMilestone ? (
              <View style={styles.milestone}>
                <View style={[styles.track, { backgroundColor: p.amberTrack }]}>
                  <View style={[styles.fill, { backgroundColor: p.petrol, width: `${Math.round((summary.books / summary.nextBookMilestone.target) * 100)}%` }]} />
                </View>
                <Text style={[styles.caption, { textAlign: 'right', color: p.textSecondary }]}>
                  {t('career.learned.nextBooks', lang, { target: summary.nextBookMilestone.target, remaining: summary.nextBookMilestone.remaining })}
                </Text>
              </View>
            ) : null}

            {reachedMilestones.length ? (
              <View style={styles.block}>
                <Text style={[styles.eyebrow, { color: p.textSecondary }]}>{toUpperFor(t('career.learned.milestones', lang), lang)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {reachedMilestones.map((milestone) => {
                    const isBooks = milestone.type === 'books';
                    const accent = isBooks ? p.petrol : getCategoryTheme(milestone.categoryRaw || milestone.category, isDark).accent;
                    const art = isBooks ? null : getCategoryImage(milestone.categoryRaw || milestone.category, isDark).source;
                    const label = isBooks ? t('career.milestone.booksChip', lang, { count: milestone.count }) : milestone.category;
                    const a11y = isBooks
                      ? t('career.milestone.booksTitle', lang, { count: milestone.count })
                      : t('career.milestone.categoryTitle', lang, { category: milestone.category });
                    return (
                      <TouchableOpacity
                        key={milestone.id}
                        accessibilityRole="button"
                        accessibilityLabel={a11y}
                        activeOpacity={0.75}
                        disabled={!onOpenMilestone}
                        onPress={() => onOpenMilestone?.(milestone)}
                        style={styles.chip}
                      >
                        <View style={[styles.chipIcon, { backgroundColor: `${accent}1F`, borderColor: `${accent}59` }]}>
                          {art ? <Image accessible={false} source={art} resizeMode="cover" style={styles.chipArt} /> : <Ionicons name={isBooks ? 'library-outline' : 'compass-outline'} size={22} color={accent} />}
                        </View>
                        <Text numberOfLines={1} style={[styles.chipLabel, { color: p.text }]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                  {summary.nextBookMilestone ? (
                    <View accessible accessibilityLabel={t('career.milestone.lockedChip', lang, { count: summary.nextBookMilestone.target })} style={styles.chip}>
                      <View style={[styles.chipIcon, styles.chipLocked, { borderColor: p.hairline }]}>
                        <Ionicons name="lock-closed-outline" size={18} color={p.textSecondary} />
                      </View>
                      <Text numberOfLines={1} style={[styles.chipLabel, { color: p.textSecondary }]}>
                        {t('career.milestone.booksChip', lang, { count: summary.nextBookMilestone.target })}
                      </Text>
                    </View>
                  ) : null}
                </ScrollView>
              </View>
            ) : null}

            {summary.strongest ? (
              <View style={[styles.strongest, surface]}>
                <View style={[styles.strip, { backgroundColor: p.amber }]} />
                <Text style={[styles.strongestText, { color: p.text }]}>{t('career.learned.strongest', lang, { category: summary.strongest.name })}</Text>
              </View>
            ) : null}

            {summary.strongest ? (
              <View style={[styles.card, surface]}>
                <Text style={[styles.eyebrow, { color: p.textSecondary }]}>{toUpperFor(t('career.learned.map', lang), lang)}</Text>
                {summary.categories.map((category) => {
                  const accent = getCategoryTheme(category.rawName || category.name, isDark).accent;
                  return (
                    <View key={category.name} style={styles.bar}>
                      <View style={styles.barHeader}>
                        <Text numberOfLines={1} style={[styles.barLabel, { color: p.text }]}>{category.name}</Text>
                        <Text style={[styles.barValue, { color: p.textSecondary }]}>{category.count}</Text>
                      </View>
                      <View style={[styles.track, { backgroundColor: p.amberTrack }]}>
                        <View style={[styles.fill, { backgroundColor: accent, width: `${Math.max(8, Math.round((category.count / maxCount) * 100))}%` }]} />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {summary.recent.length ? (
              <View>
                <Text style={[styles.eyebrow, { color: p.textSecondary }]}>{toUpperFor(t('career.learned.recent', lang), lang)}</Text>
                {summary.recent.map((item) => {
                  const accent = getCategoryTheme(item.categoryRaw || item.category, isDark).accent;
                  return (
                    <TouchableOpacity
                      key={item.storyId}
                      accessibilityRole="button"
                      accessibilityLabel={item.title}
                      activeOpacity={0.75}
                      disabled={!onOpenStory}
                      onPress={() => onOpenStory?.(item.storyId)}
                      style={[styles.recentRow, { borderColor: p.hairline }]}
                    >
                      <View style={[styles.recentDot, { backgroundColor: `${accent}1F` }]}>
                        <Ionicons name="bulb-outline" size={15} color={accent} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={2} style={[styles.recentTitle, { color: p.text }]}>{item.title}</Text>
                        {item.book ? <Text numberOfLines={1} style={[styles.caption, { color: p.textSecondary }]}>{item.book}</Text> : null}
                      </View>
                      {onOpenStory ? <Ionicons name="chevron-forward" size={16} color={p.textSecondary} /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </>
        )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 18, marginTop: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  strongest: { minHeight: 52, borderWidth: 1, borderLeftWidth: 0, borderRadius: 14, paddingVertical: 12, paddingLeft: 20, paddingRight: 16, justifyContent: 'center', overflow: 'hidden' },
  strip: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  strongestText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emptyIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  kpiRow: { flexDirection: 'row' },
  kpi: { flex: 1, gap: 1, alignItems: 'center' },
  kpiValue: { fontFamily: 'Inter_700Bold', fontSize: 26, fontVariant: ['tabular-nums'] },
  kpiLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  milestone: { gap: 6 },
  track: { height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  block: { gap: 8 },
  eyebrow: { fontFamily: 'Inter_500Medium', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  bar: { gap: 5 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  barLabel: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 13 },
  barValue: { fontFamily: 'Inter_500Medium', fontSize: 12, fontVariant: ['tabular-nums'] },
  chipRow: { gap: 12, paddingRight: 4 },
  chip: { width: 68, alignItems: 'center', gap: 6 },
  chipArt: { width: 46, height: 46, borderRadius: 23 },
  chipIcon: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipLocked: { borderStyle: 'dashed' },
  chipLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, textAlign: 'center', alignSelf: 'stretch' },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderBottomWidth: 1 },
  recentDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  recentTitle: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 19 },
});

export default CareerLearnedSection;
