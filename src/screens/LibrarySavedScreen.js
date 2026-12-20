import React from 'react';
import {
  FlatList, StatusBar, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../locales/i18n';
import useLibraryData from '../hooks/useLibraryData';
import {
  BackHeader, Divider, PrimaryButton, SectionHeader, StatusMessage, StoryListRow, topicLabelOf, useLibraryTheme,
} from '../components/library/LibraryParts';
import Albi from '../components/Albi';


// Kaydettiklerim: only the stories the reader saved. Removing the last one
// shows the empty state, which sends the reader to the Stories tab.
const LibrarySavedScreen = ({ navigation }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const data = useLibraryData(navigation);

  const goToStories = () => navigation.popTo('LibraryHome', { tab: 'stories' });

  let empty = null;
  if (data.loading) {
    empty = <StatusMessage title={t('libLoading', lang)} />;
  } else if (data.error) {
    empty = <StatusMessage title={t('libErrorTitle', lang)} body={t('libErrorBody', lang)} actionLabel={t('libRetry', lang)} onAction={data.retry} />;
  } else {
    empty = (
      <View style={styles.empty}>
        <Albi pose="kaydetme" size={140} />
        <Text accessibilityRole="header" style={[styles.emptyTitle, { color: c.title }]}>{t('libEmpty', lang)}</Text>
        <Text style={[styles.emptyBody, { color: c.body }]}>{t('libHint', lang)}</Text>
        <PrimaryButton label={t('libDiscover', lang)} onPress={goToStories} style={styles.stretch} />
      </View>
    );
  }

  const hasItems = data.savedStories.length > 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <BackHeader title={t('libSaved', lang)} onBack={() => navigation.goBack()} />
      <FlatList
        data={data.loading || data.error ? [] : data.savedStories}
        keyExtractor={(story) => String(story.story_id)}
        ListHeaderComponent={hasItems ? <SectionHeader title={t('libSavedTitle', lang)} /> : null}
        ListEmptyComponent={<View>{empty}</View>}
        ItemSeparatorComponent={() => <Divider />}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 32, flexGrow: 1 }}
        renderItem={({ item }) => (
          <StoryListRow
            story={item}
            topic={topicLabelOf(item, lang)}
            saved
            onPress={(story) => data.openStory(story, 'library_saved')}
            onToggleSave={data.toggleSave}
          />
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 40 },
  emptyTitle: { fontFamily: 'Lora_700Bold', fontSize: 23, lineHeight: 29, textAlign: 'center' },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, textAlign: 'center', marginBottom: 8 },
});

export default LibrarySavedScreen;
