import React, { useMemo } from 'react';
import {
  Pressable, ScrollView, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import { BackHeader, useLibraryTheme } from '../components/library/LibraryParts';
import { BigButton } from '../components/yolum/YolumParts';
import { useAchievements } from '../features/achievements/AchievementsContext';
import { Medal, recentEarned } from '../features/achievements/AchievementParts';
import { dayLabel, earnedOf, fullTitleOf } from '../features/achievements/copy';

// Yolculuğum: milestones from every route, newest first, with the dates the
// app recorded. Awards without a recorded date come last and say so; a date is
// never made up. Separate from Başarılarım, which is the collection.
const YolumJourneyScreen = ({ navigation }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const { earned, ready } = useAchievements();
  const moments = useMemo(() => recentEarned(earned).filter(({ def }) => def.journey), [earned]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('ach.journeyTitle', lang)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 32 }}>
        <Text accessibilityRole="header" style={[styles.heading, { color: c.title }]}>{t('ach.journeyHeading', lang)}</Text>
        <Text style={[styles.body, { color: c.body }]}>{t('ach.journeyBody', lang)}</Text>

        {ready && moments.length === 0 ? (
          <Text style={[styles.empty, { color: c.body }]}>{t('ach.journeyEmpty', lang)}</Text>
        ) : null}

        <View style={styles.list}>
          {moments.map(({ def, entry }, index) => {
            const day = dayLabel(entry.at, lang) || t('ach.journeyUndated', lang);
            const title = fullTitleOf(def, lang);
            return (
              <Pressable
                key={def.id}
                accessibilityRole="button"
                accessibilityLabel={`${day}, ${title}, ${earnedOf(def, lang)}`}
                onPress={() => navigation.navigate('YolumBadge', { slot: def.slot })}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.markColumn}>
                  {index < moments.length - 1 ? <View style={[styles.line, { backgroundColor: c.divider }]} /> : null}
                  <Medal id={def.id} size={56} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.day, { color: entry.at ? c.accent : c.muted }]}>{day}</Text>
                  <Text style={[styles.title, { color: c.title }]}>{title}</Text>
                  <Text style={[styles.desc, { color: c.body }]}>{earnedOf(def, lang)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.cta}>
          <BigButton label={t('ach.journeyHistory', lang)} onPress={() => navigation.navigate('YolumHistory')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  heading: { fontFamily: 'Lora_700Bold', fontSize: 28, lineHeight: 35, marginTop: 28 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 6 },
  empty: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 24 },
  list: { marginTop: 24 },
  row: { flexDirection: 'row', gap: 16, paddingBottom: 24, minHeight: 48 },
  markColumn: { width: 56, alignItems: 'center' },
  line: { position: 'absolute', top: 56, bottom: -4, width: 2 },
  day: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 18 },
  title: { fontFamily: 'Lora_700Bold', fontSize: 19, lineHeight: 25, marginTop: 2 },
  desc: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 2 },
  cta: { marginTop: 16 },
});

export default YolumJourneyScreen;
