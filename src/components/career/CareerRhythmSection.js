import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getReadHistory } from '../../db/db';
import { useTheme } from '../../context/ThemeContext';
import { t } from '../../locales/i18n';
import { HOME_PALETTE } from '../../theme/theme';
import { localToday, toLocalDay } from '../../utils/localDate';
import CareerSectionHeading from './CareerSectionHeading';

const HEATMAP_WEEKS = 8;

const CareerRhythmSection = ({ weekLine, onShareWeek, shareWeekLabel, totalReads, streak, longestStreak, todayReadsCount, isPremium, streakFreezeCredits, streakFreezeDates, onUseFreeze, onOpenPaywall }) => {
  const { isDark, lang } = useTheme();
  const p = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const [days, setDays] = useState([]);
  const todayKey = localToday();
  const protectedToday = (streakFreezeDates || []).includes(todayKey);
  const atRisk = Number(streak) > 0 && Number(todayReadsCount) === 0 && !protectedToday;
  const activeDays = useMemo(() => days.filter((day) => day.level > 0).length, [days]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const history = await getReadHistory(70);
        const byDay = Object.fromEntries(history.map((row) => [row.day, Number(row.count) || 0]));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const mondayOffset = (today.getDay() + 6) % 7;
        const start = new Date(today);
        start.setDate(today.getDate() - mondayOffset - (HEATMAP_WEEKS - 1) * 7);
        const next = Array.from({ length: HEATMAP_WEEKS * 7 }, (_, index) => {
          const date = new Date(start);
          date.setDate(start.getDate() + index);
          const key = toLocalDay(date);
          const count = byDay[key] || 0;
          return { key, future: date > today, level: count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3 };
        });
        if (active) setDays(next);
      } catch (error) {
        if (active) setDays([]);
      }
    };
    load();
    return () => { active = false; };
  }, [totalReads]);

  const columns = useMemo(() => Array.from({ length: HEATMAP_WEEKS }, (_, week) => days.slice(week * 7, week * 7 + 7)), [days]);
  const colorFor = (day) => {
    if (day?.future) return 'transparent';
    if (!day?.level) return p.amberTrack;
    if (day.level === 1) return `${p.brand}80`;
    if (day.level === 2) return p.brand;
    return p.amber;
  };
  const heatmapLabel = t('career.rhythm.heatmapLabel', lang, { weeks: HEATMAP_WEEKS, days: activeDays });
  const showFreeze = atRisk || protectedToday;
  const freezeAction = () => {
    if (protectedToday) return;
    if (isPremium) onUseFreeze?.(todayKey);
    else onOpenPaywall?.();
  };

  return (
    <View style={styles.section}>
      <CareerSectionHeading
        p={p}
        subtitle={weekLine ? (
          <View style={[styles.weekPill, { backgroundColor: p.amberTrack }]}>
            <Ionicons name="calendar-outline" size={14} color={p.text} />
            <Text selectable style={[styles.weekText, { color: p.text }]}>{weekLine}</Text>
          </View>
        ) : t('career.rhythm.copy', lang)}
      >
        {t('career.rhythm.title', lang)}
      </CareerSectionHeading>
      {weekLine && onShareWeek ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={shareWeekLabel} onPress={onShareWeek} style={[styles.weekShare, { borderColor: p.hairline }]}>
          <Ionicons name="share-social-outline" size={15} color={p.brand} />
          <Text style={[styles.weekShareText, { color: p.text }]}>{shareWeekLabel}</Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.stats}>
        {[[streak, 'streakDays'], [longestStreak, 'longestStreak'], [activeDays, 'career.summary.activeDays']].map(([value, labelKey], index) => (
          <View key={labelKey} style={[styles.stat, index > 0 && { borderLeftWidth: 1, borderColor: p.hairline }]}>
            <Text selectable style={[styles.value, { color: p.text }]}>{String(value || 0)}</Text>
            <Text selectable style={[styles.label, { color: p.textSecondary }]}>{t(labelKey, lang)}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.card, { borderColor: p.hairline, backgroundColor: p.surfaceSoft }]}>
        <View>
          <Text selectable style={[styles.matrixTitle, { color: p.text }]}>{t('career.rhythm.matrixTitle', lang)}</Text>
          <Text selectable style={[styles.period, { color: p.textSecondary }]}>{heatmapLabel}</Text>
        </View>
        <View accessible accessibilityLabel={heatmapLabel} style={styles.grid}>
          {columns.map((week, weekIndex) => <View key={weekIndex} style={styles.column}>{week.map((day) => <View key={day.key} style={[styles.cell, { backgroundColor: colorFor(day) }]} />)}</View>)}
        </View>
        <View style={styles.legend}><Text selectable style={[styles.legendText, { color: p.textSecondary }]}>{t('career.rhythm.less', lang)}</Text>{[0, 1, 2, 3].map((level) => <View key={level} style={[styles.legendDot, { backgroundColor: colorFor({ level }) }]} />)}<Text selectable style={[styles.legendText, { color: p.textSecondary }]}>{t('career.rhythm.more', lang)}</Text></View>
      </View>
      {showFreeze ? <View style={[styles.freeze, { borderColor: p.hairline, backgroundColor: p.surfaceSoft }]}><Ionicons name={protectedToday ? 'shield-checkmark-outline' : 'shield-outline'} size={20} color={p.brand} /><View style={{ flex: 1 }}><Text selectable style={[styles.freezeTitle, { color: p.text }]}>{t(protectedToday ? 'streakFreezeProtectedTitle' : 'streakFreezeTitle', lang)}</Text><Text selectable style={[styles.freezeCopy, { color: p.textSecondary }]}>{t(protectedToday ? 'streakFreezeProtectedSub' : isPremium ? 'streakFreezePremiumSub' : 'streakFreezeLockedSub', lang).replace('{{credits}}', String(streakFreezeCredits || 0))}</Text></View>{!protectedToday ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={t(isPremium ? 'streakFreezeUseCta' : 'streakFreezePremiumCta', lang)} onPress={freezeAction} style={[styles.freezeButton, { borderColor: p.hairline }]}><Text selectable style={[styles.freezeButtonText, { color: p.brand }]}>{t(isPremium ? 'streakFreezeUseCta' : 'streakFreezePremiumCta', lang)}</Text></TouchableOpacity> : null}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { gap: 16, marginTop: 8 },
  weekShare: { alignSelf: 'flex-start', minHeight: 40, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  weekShareText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  weekPill: { alignSelf: 'flex-start', minHeight: 32, borderRadius: 999, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  weekText: { fontFamily: 'Inter_500Medium', fontSize: 13, fontVariant: ['tabular-nums'] },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 16 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, gap: 2, alignItems: 'center', paddingHorizontal: 4 },
  value: { fontFamily: 'Inter_700Bold', fontSize: 26, fontVariant: ['tabular-nums'] },
  label: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16, textAlign: 'center' },
  matrixTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  period: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', justifyContent: 'space-between' },
  column: { gap: 10 },
  cell: { width: 22, height: 22, borderRadius: 11 },
  legend: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  legendText: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  freeze: { minHeight: 72, borderWidth: 1, borderRadius: 17, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  freezeTitle: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  freezeCopy: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15, marginTop: 2 },
  freezeButton: { minHeight: 44, maxWidth: 110, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  freezeButtonText: { fontFamily: 'Inter_700Bold', fontSize: 11, textAlign: 'center' },
});

export default CareerRhythmSection;
