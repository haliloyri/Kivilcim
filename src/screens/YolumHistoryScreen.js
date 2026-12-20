import React, { useMemo, useState } from 'react';
import {
  FlatList, Pressable, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import useYolum from '../hooks/useYolum';
import { buildHistory } from '../utils/yolumData';
import { toLocalDay } from '../utils/localDate';
import LucideIcon from '../components/icons/LucideIcon';
import {
  BackHeader, BottomSheet, Chip, Divider, StatusMessage, StoryArt, useLibraryTheme,
} from '../components/library/LibraryParts';
import { Eyebrow, countLabel } from '../components/yolum/YolumParts';

const GROUPS = [['today', 'yolumToday'], ['thisWeek', 'yolumThisWeek'], ['earlier', 'yolumEarlier']];

// Okuma geçmişim: finished stories, newest first, grouped by the reader's
// local date. The topic filter changes the list and the total together.
const YolumHistoryScreen = ({ navigation }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const data = useYolum(navigation);
  const [topicId, setTopicId] = useState(null);
  const [topicsOpen, setTopicsOpen] = useState(false);

  // The day key regroups the list on the first render after local midnight.
  const today = toLocalDay(new Date());
  const history = useMemo(
    () => buildHistory({ stories: data.stories, readIds: data.readIds, careerEvents: data.careerEvents, topicId, now: new Date() }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.stories, data.readIds, data.careerEvents, topicId, today],
  );
  const items = useMemo(() => GROUPS.flatMap(([key, label]) => (history[key].length
    ? [{ key: `group-${key}`, label }, ...history[key].map((story, index) => ({ key: `story-${story.story_id}`, story, first: index === 0 }))]
    : [])).map((item, index) => ({ ...item, top: index === 0 })), [history]);

  const topicName = history.topics.find((topic) => topic.id === topicId)?.name || t('yolumAllTopics', lang);
  const pickTopic = (id) => { setTopicId(id); setTopicsOpen(false); };

  let empty = null;
  if (history.allTotal === 0) {
    empty = (
      <StatusMessage
        title={t('yolumHistoryEmptyTitle', lang)}
        body={t('yolumHistoryEmptyBody', lang)}
        actionLabel={t('yolumBrowse', lang)}
        onAction={() => navigation.navigate('LibraryTab')}
      />
    );
  } else if (history.total === 0) {
    empty = <StatusMessage title={t('yolumFilterEmptyTitle', lang)} linkLabel={t('yolumShowAll', lang)} onLink={() => setTopicId(null)} />;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('yolumHistory', lang)} onBack={() => navigation.goBack()} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 32, flexGrow: 1 }}
        ListHeaderComponent={history.allTotal > 0 ? (
          <View style={styles.summary}>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.total, { color: c.title }]}>
              {countLabel('yolumCountStories', history.total, lang)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('yolumTopicSheet', lang)}: ${topicName}`}
              onPress={() => setTopicsOpen(true)}
              style={({ pressed }) => [styles.filter, pressed && styles.pressed]}
            >
              <Text style={[styles.filterText, { color: c.accent }]}>{topicName}</Text>
              <LucideIcon name="ChevronDown" size={18} color={c.accent} />
            </Pressable>
          </View>
        ) : null}
        ListEmptyComponent={empty}
        renderItem={({ item }) => (item.story ? (
          <View>
            {item.first ? null : <Divider />}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.story.title}
              onPress={() => data.openStory(item.story, 'path_history')}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <StoryArt story={item.story} width={65} height={65} radius={10} />
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: c.title }]}>{item.story.title}</Text>
                <Text style={[styles.rowSub, { color: c.muted }]}>
                  {item.story.is_case ? t('yolumCase', lang) : item.story.source_book}
                </Text>
              </View>
              <LucideIcon name="ChevronRight" size={18} color={c.body} />
            </Pressable>
          </View>
        ) : (
          <View>
            {item.top ? null : <Divider />}
            <Eyebrow style={item.top ? styles.firstGroup : styles.group}>{t(item.label, lang)}</Eyebrow>
          </View>
        ))}
      />

      <BottomSheet visible={topicsOpen} title={t('yolumTopicSheet', lang)} onClose={() => setTopicsOpen(false)}>
        <View accessibilityRole="radiogroup" style={styles.chips}>
          <Chip label={t('yolumAllTopics', lang)} selected={topicId == null} onPress={() => pickTopic(null)} />
          {history.topics.map((topic) => (
            <Chip key={topic.id} label={topic.name} selected={topic.id === topicId} onPress={() => pickTopic(topic.id)} />
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12, marginTop: 20, marginBottom: 12 },
  total: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  filterText: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21 },
  group: { marginTop: 24, marginBottom: 6 },
  firstGroup: { marginTop: 8, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 93, paddingVertical: 14 },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { fontFamily: 'Lora_700Bold', fontSize: 17, lineHeight: 22 },
  rowSub: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
});

export default YolumHistoryScreen;
