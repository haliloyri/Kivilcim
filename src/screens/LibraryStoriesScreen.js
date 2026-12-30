import React, { useMemo } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import useLibraryData from '../hooks/useLibraryData';
import {
  BackHeader, StatusMessage, StoryGridList, useLibraryTheme,
} from '../components/library/LibraryParts';

// The stories of one book or one topic. Back returns to the Library tab the
// reader came from, with its scroll position kept.
const LibraryStoriesScreen = ({ navigation, route }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const data = useLibraryData(navigation);
  const { kind, id, title: fallbackTitle } = route?.params || {};

  const { stories, title, author } = useMemo(() => {
    if (kind === 'book') {
      const book = data.books.find((item) => item.id === String(id));
      return {
        stories: data.listedStories.filter((story) => String(story.source_book_id) === String(id)),
        title: book?.title || fallbackTitle,
        author: book?.author,
      };
    }
    const topic = data.topics.find((item) => item.id === String(id));
    return {
      stories: data.listedStories.filter((story) => String(story.parent_cat_id) === String(id)),
      title: topic?.name || fallbackTitle,
      author: null,
    };
  }, [data.books, data.listedStories, data.topics, fallbackTitle, id, kind]);

  const count = t(stories.length === 1 ? 'libStoryCountOne' : 'libStoryCount', lang, { count: stories.length });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={title || ''} onBack={() => navigation.goBack()} />
      <StoryGridList
        stories={data.loading || data.error ? [] : stories}
        header={(
          <View style={[styles.intro, { paddingHorizontal: gutter }]}>
            {author ? <Text style={[styles.author, { color: c.muted }]}>{author}</Text> : null}
            <Text style={[styles.count, { color: c.accent }]}>{count}</Text>
          </View>
        )}
        empty={(
          <View style={{ paddingHorizontal: gutter }}>
            {data.error ? (
              <StatusMessage title={t('libErrorTitle', lang)} body={t('libErrorBody', lang)} actionLabel={t('libRetry', lang)} onAction={data.retry} />
            ) : (
              <StatusMessage title={t(data.loading ? 'libLoading' : 'libFilterEmptyTitle', lang)} />
            )}
          </View>
        )}
        footer={<View style={{ height: 32 }} />}
        isSaved={data.isSaved}
        onOpen={(story) => data.openStory(story, 'library')}
        onToggleSave={data.toggleSave}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { paddingTop: 16, paddingBottom: 20, gap: 4 },
  author: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 19 },
  count: { fontFamily: 'Inter_700Bold', fontSize: 12.5, lineHeight: 17 },
});

export default LibraryStoriesScreen;
