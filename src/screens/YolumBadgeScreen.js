import React from 'react';
import {
  ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import { BackHeader, Divider, useLibraryTheme } from '../components/library/LibraryParts';
import { BigButton, Eyebrow } from '../components/yolum/YolumParts';
import { useAchievements } from '../features/achievements/AchievementsContext';
import { Medal, ProgressBar, targetFor } from '../features/achievements/AchievementParts';
import { isCategorySlot } from '../features/achievements/catalog';
import {
  dayLabel, earnedOf, eyebrowOf, lockedOf, metalOf, progressLabel, remainingLabel, titleOf,
} from '../features/achievements/copy';

// Rozet detayı: what was earned and when, or what it takes; then the next
// level of the same slot with real progress.
const YolumBadgeScreen = ({ navigation, route }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const { collection, earned } = useAchievements();
  const cell = collection.cells.find((item) => item.slot === route?.params?.slot) || null;

  if (!cell) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
        <BackHeader title={t('ach.detailTitle', lang)} onBack={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const def = cell.shown;
  const isEarned = Boolean(cell.earned);
  const next = cell.next;
  const date = isEarned ? dayLabel(earned[def.id]?.at, lang) : null;
  const target = next ? targetFor(next, lang) : null;
  const go = () => navigation.navigate(...target.route);

  let nextBlock = null;
  if (!next) {
    nextBlock = <Text style={[styles.body, { color: c.body, marginTop: 12 }]}>{t('ach.allLevelsDone', lang)}</Text>;
  } else if (next.metric === 'all') {
    nextBlock = cell.progress.parts.map((part) => (
      <View key={part.metric} style={styles.part} accessible accessibilityLabel={`${t(`ach.part.${part.metric}`, lang)}: ${part.current} / ${part.target}`}>
        <Text style={[styles.nextName, { color: c.title }]}>{t(`ach.part.${part.metric}`, lang)}</Text>
        <ProgressBar ratio={part.current / part.target} style={styles.bar} />
        <Text style={[styles.meta, { color: c.muted }]}>{`${part.current} / ${part.target}`}</Text>
      </View>
    ));
  } else {
    const current = cell.progress.current;
    const heading = isEarned
      ? `${titleOf(next, lang)} · ${metalOf(next, lang)}`
      : remainingLabel(next, current, lang);
    nextBlock = (
      <View accessible accessibilityLabel={`${heading}. ${progressLabel(next, current, lang)}`}>
        <Text style={[styles.nextName, { color: c.title }]}>{heading}</Text>
        <ProgressBar ratio={current / next.target} style={styles.bar} />
        <Text style={[styles.meta, { color: c.muted }]}>{progressLabel(next, current, lang)}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('ach.detailTitle', lang)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 32 }}>
        <View style={styles.top}>
          <Medal id={def.id} size={152} earned={isEarned} />
          <Eyebrow style={styles.eyebrow}>{eyebrowOf(def, lang)}</Eyebrow>
          <Text accessibilityRole="header" style={[styles.title, { color: c.title }]}>{titleOf(def, lang)}</Text>
          <Text style={[styles.body, styles.center, { color: c.body }]}>{isEarned ? earnedOf(def, lang) : lockedOf(def, lang)}</Text>
          {date ? <Text style={[styles.meta, styles.center, { color: c.muted }]}>{t('ach.earnedOn', lang, { date })}</Text> : null}
        </View>

        <Divider style={styles.divider} />
        <Text accessibilityRole="header" style={[styles.section, { color: c.title }]}>{t('ach.nextStep', lang)}</Text>
        {nextBlock}

        {isCategorySlot(cell.slot) ? (
          <View style={styles.levels} accessibilityLabel={t('ach.levelsLabel', lang)}>
            {cell.levels.map((level) => {
              const done = Boolean(cell.earned && level.level <= cell.earned.level);
              return (
                <View
                  key={level.id}
                  accessible
                  accessibilityLabel={t('ach.levelA11y', lang, { target: level.target, state: t(done ? 'ach.levelEarned' : 'ach.levelLocked', lang) })}
                  style={styles.level}
                >
                  <Medal id={level.id} size={48} earned={done} />
                  <Text style={[styles.levelTarget, { color: done ? c.title : c.muted }]}>{level.target}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {target ? <View style={styles.cta}><BigButton label={target.label} onPress={go} /></View> : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { alignItems: 'center', paddingTop: 32 },
  eyebrow: { marginTop: 20, textAlign: 'center' },
  title: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38, textAlign: 'center', marginTop: 8 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 8 },
  center: { textAlign: 'center' },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginTop: 8 },
  divider: { marginTop: 32 },
  section: { fontFamily: 'Lora_700Bold', fontSize: 22, lineHeight: 28, marginTop: 28, marginBottom: 12 },
  nextName: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21 },
  bar: { marginTop: 12 },
  part: { marginBottom: 16 },
  levels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28 },
  level: { alignItems: 'center', gap: 6, minWidth: 48 },
  levelTarget: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18 },
  cta: { marginTop: 32 },
});

export default YolumBadgeScreen;
