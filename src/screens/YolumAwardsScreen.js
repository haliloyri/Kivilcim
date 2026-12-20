import React, { useMemo, useState } from 'react';
import {
  ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import LucideIcon from '../components/icons/LucideIcon';
import {
  BackHeader, Chip, Divider, useLibraryTheme,
} from '../components/library/LibraryParts';
import { Eyebrow } from '../components/yolum/YolumParts';
import { useAchievements } from '../features/achievements/AchievementsContext';
import { MedalCell, ProgressBar } from '../features/achievements/AchievementParts';

const FILTERS = ['all', 'earned', 'next'];
const FILTER_LABELS = { all: 'ach.filterAll', earned: 'ach.filterEarned', next: 'ach.filterNext' };

// Başarılarım: one cell per collection slot, grouped. A category shows its
// highest earned medal or its first target; finished levels are not extra badges.
const YolumAwardsScreen = ({ navigation }) => {
  const { c, isDark, lang, gutter, width } = useLibraryTheme();
  const { fontScale } = useWindowDimensions();
  const { collection, archive } = useAchievements();
  const [filter, setFilter] = useState('all');

  const columns = width < 360 || (fontScale || 1) >= 1.4 ? 2 : 3;
  const cellWidth = Math.floor((width - gutter * 2) / columns);
  const groups = useMemo(() => collection.groups
    .map((group) => ({
      ...group,
      cells: group.cells.filter((cell) => (filter === 'all' ? true : filter === 'earned' ? Boolean(cell.earned) : Boolean(cell.next))),
    }))
    .filter((group) => group.cells.length), [collection.groups, filter]);
  const archived = Object.entries(archive || {});

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('ach.collectionTitle', lang)} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 32 }}>
        <Eyebrow style={styles.eyebrow}>{t('ach.collectionEyebrow', lang)}</Eyebrow>
        <Text accessibilityRole="header" style={[styles.count, { color: c.title }]}>
          {t('ach.collectionCount', lang, { earned: collection.earnedSlots, total: collection.totalSlots })}
        </Text>
        <ProgressBar ratio={collection.earnedSlots / collection.totalSlots} style={styles.bar} />

        <View accessibilityRole="radiogroup" style={styles.filters}>
          {FILTERS.map((key) => (
            <Chip key={key} label={t(FILTER_LABELS[key], lang)} selected={filter === key} onPress={() => setFilter(key)} />
          ))}
        </View>

        {groups.length === 0 ? (
          <Text style={[styles.empty, { color: c.body }]}>{t(filter === 'earned' ? 'ach.emptyEarned' : 'ach.emptyNext', lang)}</Text>
        ) : groups.map((group) => (
          <View key={group.group} style={styles.group}>
            <Text accessibilityRole="header" style={[styles.groupTitle, { color: c.title }]}>{t(`ach.group.${group.group}`, lang)}</Text>
            <View style={styles.grid}>
              {group.cells.map((cell) => (
                <MedalCell
                  key={cell.slot}
                  cell={cell}
                  width={cellWidth}
                  onPress={() => navigation.navigate('YolumBadge', { slot: cell.slot })}
                />
              ))}
            </View>
          </View>
        ))}

        {archived.length && filter !== 'next' ? (
          <View style={styles.group}>
            <Divider />
            <Text accessibilityRole="header" style={[styles.groupTitle, { color: c.title, marginTop: 24 }]}>{t('ach.archiveTitle', lang)}</Text>
            <Text style={[styles.archiveBody, { color: c.muted }]}>{t('ach.archiveBody', lang)}</Text>
            {archived.map(([oldId, entry]) => (
              <View key={oldId} accessible accessibilityLabel={`${t(entry.titleKey, lang)}, ${t(`${entry.titleKey}Desc`, lang)}`} style={styles.archiveRow}>
                <View style={[styles.archiveIcon, { backgroundColor: c.surface }]}>
                  <LucideIcon name="Award" size={22} color={c.accent} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.archiveTitle, { color: c.title }]}>{t(entry.titleKey, lang)}</Text>
                  <Text style={[styles.archiveDesc, { color: c.body }]}>{t(`${entry.titleKey}Desc`, lang)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  eyebrow: { marginTop: 28 },
  count: { fontFamily: 'Lora_700Bold', fontSize: 30, lineHeight: 38, marginTop: 6 },
  bar: { marginTop: 12 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 },
  empty: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 28 },
  group: { marginTop: 28 },
  groupTitle: { fontFamily: 'Lora_700Bold', fontSize: 22, lineHeight: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20, marginTop: 16 },
  archiveBody: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginTop: 4 },
  archiveRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  archiveIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  archiveTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 20 },
  archiveDesc: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 2 },
});

export default YolumAwardsScreen;
