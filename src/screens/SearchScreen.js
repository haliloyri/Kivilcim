import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList, Pressable, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { t } from '../locales/i18n';
import useLibraryData from '../hooks/useLibraryData';
import LucideIcon from '../components/icons/LucideIcon';
import Albi from '../components/Albi';
import {
  BookRow, Chip, Divider, LinkButton, SectionHeader, StatusMessage, StoryListRow, topicLabelOf, useLibraryTheme,
} from '../components/library/LibraryParts';
import { searchLibrary } from '../utils/libraryData';

// Full-screen search over book titles, authors and story titles. The arrow
// closes the screen, the X only clears the text. A book opens its stories in
// the Library tab; a story opens the reader.

const RECENT_SEARCHES_KEY = '@albor_recent_searches';
const MAX_RECENT_SEARCHES = 8;
export const SEARCH_DEBOUNCE_MS = 300;
const CAREER_ICONS = { application: 'MessagesSquare', connection: 'Lightbulb' };

const SearchScreen = ({ navigation, route }) => {
  const { c, isDark, lang, gutter } = useLibraryTheme();
  const data = useLibraryData(navigation);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState([]);
  const careerAction = route?.params?.careerAction;

  useEffect(() => {
    AsyncStorage.getItem(RECENT_SEARCHES_KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : [];
        setRecentSearches(Array.isArray(parsed) ? parsed : []);
      })
      .catch(() => setRecentSearches([]));
  }, []);

  // Only the latest text is searched; an older timer is cancelled.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const results = useMemo(
    () => searchLibrary({ query: debouncedQuery, stories: data.listedStories, books: data.books, lang }),
    [debouncedQuery, data.listedStories, data.books, lang],
  );

  const persistRecentSearch = (term) => {
    const normalized = String(term || '').trim();
    if (!normalized) return;
    const next = [normalized, ...recentSearches.filter((item) => item.toLowerCase() !== normalized.toLowerCase())]
      .slice(0, MAX_RECENT_SEARCHES);
    setRecentSearches(next);
    AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)).catch(() => {});
  };

  const clearQuery = () => {
    setQuery('');
    setDebouncedQuery('');
    inputRef.current?.focus?.();
  };

  const openBook = (book) => {
    persistRecentSearch(query);
    navigation.navigate('MainTabs', {
      screen: 'LibraryTab',
      params: { screen: 'LibraryStories', params: { kind: 'book', id: book.id, title: book.title } },
    });
  };

  const openStory = (story) => {
    persistRecentSearch(query);
    data.openStory(story, 'search');
  };

  const trimmed = query.trim();
  const settled = trimmed === debouncedQuery.trim();
  const hasResults = results.books.length > 0 || results.stories.length > 0;

  const rows = [];
  if (trimmed && settled) {
    if (results.books.length) {
      rows.push({ key: 'books-title', type: 'title', label: t('libBooks', lang) });
      results.books.forEach((book) => rows.push({ key: `book-${book.id}`, type: 'book', book }));
    }
    if (results.stories.length) {
      rows.push({ key: 'stories-title', type: 'title', label: t('libStories', lang) });
      results.stories.forEach((story) => rows.push({ key: `story-${story.story_id}`, type: 'story', story }));
    }
  }

  const idle = (
    <View>
      {careerAction ? (
        <View style={[styles.guide, { backgroundColor: c.surface }]}>
          <LucideIcon name={CAREER_ICONS[careerAction] || 'Compass'} size={20} color={c.accent} />
          <Text style={[styles.guideText, { color: c.body }]}>{t(`career.searchGuide.${careerAction}`, lang)}</Text>
        </View>
      ) : null}
      <Text style={[styles.hint, { color: c.body }]}>{t('libSearchHint', lang)}</Text>
      {recentSearches.length > 0 ? (
        <>
          <SectionHeader title={t('searchRecentTitle', lang)} />
          <View style={styles.chips}>
            {recentSearches.map((term) => (
              <Chip key={term} role="button" label={term} selected={false} onPress={() => setQuery(term)} />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );

  let empty = null;
  if (!trimmed) empty = idle;
  else if (settled && !hasResults) {
    empty = (
      <View style={styles.noResults}>
        <Albi pose="dusunme" size={112} />
        <StatusMessage
          title={t('libSearchNoResults', lang, { query: trimmed })}
          body={t('libSearchNoResultsBody', lang)}
          linkLabel={t('libSearchClear', lang)}
          onLink={clearQuery}
        />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingHorizontal: gutter }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('libSearchClose', lang)}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <LucideIcon name="ArrowLeft" size={24} color={c.title} />
        </Pressable>
        <View style={[styles.field, { backgroundColor: c.surface }]}>
          <LucideIcon name="Search" size={20} color={c.muted} />
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: c.title }]}
            placeholder={t('libSearch', lang)}
            placeholderTextColor={c.muted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => persistRecentSearch(query)}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel={t('libSearch', lang)}
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('libSearchClear', lang)}
              onPress={clearQuery}
              hitSlop={8}
              style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
            >
              <LucideIcon name="X" size={20} color={c.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={empty}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 40 }}
        renderItem={({ item, index }) => {
          if (item.type === 'title') return <SectionHeader title={item.label} />;
          const separator = index > 0 && rows[index - 1].type !== 'title' ? <Divider /> : null;
          if (item.type === 'book') return <>{separator}<BookRow book={item.book} onPress={openBook} /></>;
          return (
            <>
              {separator}
              <StoryListRow
                story={item.story}
                topic={topicLabelOf(item.story, lang)}
                saved={data.isSaved(item.story.story_id)}
                onPress={openStory}
                onToggleSave={data.toggleSave}
              />
            </>
          );
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  noResults: { alignItems: 'center', paddingTop: 24 },
  pressed: { opacity: 0.7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 15, paddingLeft: 14, paddingRight: 6 },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14, paddingVertical: 12 },
  clear: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  guide: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 14, padding: 14, marginTop: 16 },
  guideText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, marginTop: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});

export default SearchScreen;
