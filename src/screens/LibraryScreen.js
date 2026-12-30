import TabHero, { useStatusBackdrop } from '../components/TabHero';
import { useUserData } from '../context/UserDataContext';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Pressable, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScrollToTop } from '@react-navigation/native';
import { t } from '../locales/i18n';
import { filterByStoryCollections } from '../constants/storyCollections';
import useLibraryData from '../hooks/useLibraryData';
import LucideIcon from '../components/icons/LucideIcon';
import {
  BookGridCard, BookRow, BottomSheet, Chip, Divider, LinkButton, PrimaryButton, SectionHeader, StatusMessage,
  BookmarkButton, STORY_GAP, StoryArt, topicLabelOf, TopicTile, useLibraryTheme,
} from '../components/library/LibraryParts';
import {
  BOOK_SORTS, EMPTY_STORY_FILTER, READ_STATES, filterStories, sortBooks,
} from '../utils/libraryData';

// Kitaplık: every story, book and topic. Three local tabs keep their own
// scroll position; search opens the app's full-screen Search; saved stories
// live on their own page in this tab's stack.

export const LIBRARY_TABS = ['stories', 'books', 'topics'];
const TAB_LABELS = { stories: 'libStories', books: 'libBooks', topics: 'libTopics' };
const READ_LABELS = { all: 'libAll', unread: 'libUnread', read: 'libRead' };
const SORT_LABELS = { stories: 'libSortStories', title: 'libSortTitle', author: 'libSortAuthor' };
const TOPIC_PREVIEW = 6;
const TOPIC_GAP = 14;
const STORY_THUMB = 64;
const BOTTOM_SPACE = 32;
const HERO = {
  light: require('../../assets/library/library-light.webp'),
  dark: require('../../assets/library/library-dark.webp'),
};
const LibraryScreen = ({ navigation, route }) => {
  const { c, isDark, lang, gutter, columns, width } = useLibraryTheme();
  const { fontScale } = useWindowDimensions();
  // Very large text needs the full row width for the title.
  const showThumb = (fontScale || 1) < 1.6;
  // Three side-by-side labels: the icon moves above the label before words would break.
  const stackShortcuts = (fontScale || 1) >= 1.3;
  const data = useLibraryData(navigation);
  const { careerTakeaways, inProgressStories, preferences } = useUserData();
  const [notesOnly, setNotesOnly] = useState(false);
  const progress = useMemo(() => new Map((inProgressStories || []).map(item => [String(item.id), item.progress])), [inProgressStories]);

  const [tab, setTab] = useState(LIBRARY_TABS.includes(route?.params?.tab) ? route.params.tab : 'stories');
  const [filter, setFilter] = useState(EMPTY_STORY_FILTER);
  const [draft, setDraft] = useState(EMPTY_STORY_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [allTopicsOpen, setAllTopicsOpen] = useState(false);
  const [bookSort, setBookSort] = useState('stories');
  const [sortOpen, setSortOpen] = useState(false);

  const storiesRef = useRef(null);
  const booksRef = useRef(null);
  const topicsRef = useRef(null);
  const listRefs = { stories: storiesRef, books: booksRef, topics: topicsRef };
  const backdrops = { stories: useStatusBackdrop(c), books: useStatusBackdrop(c), topics: useStatusBackdrop(c) };
  // Tapping the Library tab again scrolls the visible list to the top.
  const activeList = useRef({ scrollToTop: () => {} });
  activeList.current.scrollToTop = () => listRefs[tab].current?.scrollToOffset?.({ offset: 0, animated: true });
  useScrollToTop(activeList);

  // Home's "explore all stories" and the saved page's empty state open a tab directly.
  const requestedTab = route?.params?.tab;
  useEffect(() => {
    if (!LIBRARY_TABS.includes(requestedTab)) return;
    setTab(requestedTab);
    navigation.setParams({ tab: undefined });
  }, [navigation, requestedTab]);

  // The collection setting narrows the list; the reader's own read stories and notes stay whole.
  const filteredStories = useMemo(
    () => {
      const ownList = notesOnly || filter.readState === 'read';
      const source = ownList ? data.stories : filterByStoryCollections(data.stories, preferences?.storyCollections);
      const result = filterStories(source, filter, data.readIds);
      return notesOnly ? result.filter(item => careerTakeaways?.[item.story_id]) : result;
    }, [data.stories, filter, data.readIds, notesOnly, careerTakeaways, preferences?.storyCollections],
  );
  const sortedBooks = useMemo(() => sortBooks(data.books, bookSort, lang), [data.books, bookSort, lang]);
  const filterCount = (filter.readState !== 'all' ? 1 : 0) + filter.topicIds.length;

  // The sheet edits a draft; only "Show results" applies it.
  const openFilter = () => {
    setDraft(filter);
    setAllTopicsOpen(false);
    setFilterOpen(true);
  };
  const applyFilter = () => {
    setFilter(draft);
    setFilterOpen(false);
    storiesRef.current?.scrollToOffset?.({ offset: 0, animated: false });
  };
  const toggleDraftTopic = (id) => setDraft((prev) => ({
    ...prev,
    topicIds: prev.topicIds.includes(id) ? prev.topicIds.filter((item) => item !== id) : [...prev.topicIds, id],
  }));

  const { openStory: openLibraryStory } = data;
  const openStory = useCallback((story) => openLibraryStory(story, 'library'), [openLibraryStory]);
  const openBook = (book) => navigation.navigate('LibraryStories', { kind: 'book', id: book.id, title: book.title });
  const openTopic = (topic) => navigation.navigate('LibraryStories', { kind: 'topic', id: topic.id, title: topic.name });

  const header = (
    <View>
      <TabHero title={t('libTitle', lang)} source={HERO[isDark ? 'dark' : 'light']} c={c} gutter={gutter} />
      <View style={{ paddingHorizontal: gutter }}>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel={t('libSearch', lang)}
          onPress={() => navigation.navigate('Search')}
          style={({ pressed }) => [styles.search, { backgroundColor: c.surface }, pressed && styles.pressed]}
        >
          <LucideIcon name="Search" size={20} color={c.muted} />
          <Text style={[styles.searchText, { color: c.muted }]}>{t('libSearch', lang)}</Text>
        </Pressable>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {LIBRARY_TABS.map((id) => {
            const selected = id === tab;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={t(TAB_LABELS[id], lang)}
                onPress={() => setTab(id)}
                style={styles.tab}
              >
                <Text maxFontSizeMultiplier={1.3} style={[styles.tabText, { color: selected ? c.accent : c.muted, fontFamily: selected ? 'Inter_700Bold' : 'Inter_400Regular' }]}>
                  {t(TAB_LABELS[id], lang)}
                </Text>
                <View style={[styles.tabLine, { backgroundColor: selected ? c.accent : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>
        <Divider />
      </View>
    </View>
  );

  let status = null;
  if (data.loading) {
    status = (
      <View style={styles.loading} accessibilityLiveRegion="polite">
        <ActivityIndicator color={c.accent} />
        <Text style={[styles.loadingText, { color: c.muted }]}>{t('libLoading', lang)}</Text>
      </View>
    );
  } else if (data.error) {
    status = (
      <View style={{ paddingHorizontal: gutter }}>
        <StatusMessage title={t('libErrorTitle', lang)} body={t('libErrorBody', lang)} actionLabel={t('libRetry', lang)} onAction={data.retry} />
      </View>
    );
  }
  const footer = <View style={{ height: BOTTOM_SPACE }} />;

  const topicColumns = columns > 1 ? 2 : 1;
  const topicWidth = Math.floor((width - gutter * 2 - TOPIC_GAP * (topicColumns - 1)) / topicColumns);
  const bookWidth = Math.floor((width - gutter * 2 - STORY_GAP) / 2);
  const visibleTopicChoices = allTopicsOpen ? data.topics : data.topics.slice(0, TOPIC_PREVIEW);

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.flex, { backgroundColor: c.page }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View testID="library-tab-stories" style={[styles.flex, tab !== 'stories' && styles.hiddenTab]}>
        <FlatList
          ref={storiesRef}
          onScroll={backdrops.stories.onScroll}
          scrollEventThrottle={16}
          data={status ? [] : filteredStories}
          ListHeaderComponent={(
            <>
              {header}
              {status ? null : (
                <View style={{ paddingHorizontal: gutter }}>
                  <View style={[styles.shortcuts, { borderColor: c.divider }]}>
                    {[
                      ['libRead', 'CircleCheck', filter.readState === 'read', () => setFilter(prev => ({ ...prev, readState: prev.readState === 'read' ? 'all' : 'read' }))],
                      ['libSaved', 'Bookmark', false, () => navigation.navigate('LibrarySaved')],
                      ['libMyNotes', 'Lightbulb', notesOnly, () => setNotesOnly(prev => !prev)],
                    ].map(([key, icon, active, onPress]) => (
                      <Pressable key={key} accessibilityRole="button" accessibilityLabel={t(key, lang)}
                        accessibilityState={{ selected: active }} onPress={onPress}
                        style={({ pressed }) => [styles.shortcut, stackShortcuts && styles.shortcutStacked, pressed && styles.pressed, active && { backgroundColor: c.surface }]}>
                        <LucideIcon name={icon} size={18} color={c.accent} />
                        <Text maxFontSizeMultiplier={1.3} style={[styles.shortLabel, { color: active ? c.accent : c.title }]}>{t(key, lang)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <SectionHeader
                    title={t(notesOnly ? 'libMyNotes' : filter.readState !== 'all' ? READ_LABELS[filter.readState] : 'libAllStories', lang)}
                    actionLabel={filterCount ? `${t('libFilter', lang)} (${filterCount})` : t('libFilter', lang)}
                    actionA11y={filterCount ? t('libFilterActive', lang, { count: filterCount }) : t('libFilter', lang)}
                    actionIcon="SlidersHorizontal"
                    onAction={openFilter}
                  />
                </View>
              )}
            </>
          )}
          ListEmptyComponent={status || (
            <View style={{ paddingHorizontal: gutter }}>
              <StatusMessage
                title={t('libFilterEmptyTitle', lang)}
                body={t('libFilterEmptyBody', lang)}
                linkLabel={t('libClear', lang)}
                onLink={() => { setNotesOnly(false); setFilter(EMPTY_STORY_FILTER); }}
              />
            </View>
          )}
          ListFooterComponent={footer}
          keyExtractor={story => String(story.story_id)}
          renderItem={({ item }) => {
            const id = String(item.story_id);
            const topic = topicLabelOf(item, lang);
            const minutes = item.min || item.possible_read_minutes;
            const read = data.readIds.has(id);
            const percent = read ? 0 : Math.min(100, Math.round((progress.get(id) || 0) * 100));
            const meta = [
              minutes && `${minutes} ${t('minLabel', lang)}`,
              read ? '✓ ' + t('homeStudioStatusRead', lang) : percent ? `${percent}%` : null,
              careerTakeaways?.[id] && t('libNoteSaved', lang),
            ].filter(Boolean).join(' · ');
            return (
              <View style={[styles.storyRow, { marginHorizontal: gutter, borderColor: c.divider }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={[topic, item.title].filter(Boolean).join(', ')}
                  accessibilityHint={meta} onPress={() => openStory(item)} style={({ pressed }) => [styles.storyMain, pressed && styles.pressed]}>
                  {showThumb ? <StoryArt story={item} width={STORY_THUMB} height={STORY_THUMB} radius={12} /> : null}
                  <View style={styles.flex}>
                    <Text style={[styles.storyTitle, { color: c.title }]}>{item.title}</Text>
                    <Text style={[styles.meta, { color: c.muted }]}>
                      <Text style={{ color: c.accent, fontFamily: 'Inter_700Bold' }}>{topic}</Text>
                      {topic && meta ? ' · ' : ''}{meta}
                    </Text>
                    {percent > 0 && (
                      <View style={[styles.track, { backgroundColor: c.divider }]}>
                        <View style={{ height: 3, borderRadius: 2, width: `${percent}%`, backgroundColor: c.accent }} />
                      </View>
                    )}
                  </View>
                </Pressable>
                <BookmarkButton story={item} saved={data.isSaved(item.story_id)} onToggle={data.toggleSave} size={20} />
              </View>
            );
          }}
        />
      </View>

      <View testID="library-tab-books" style={[styles.flex, tab !== 'books' && styles.hiddenTab]}>
        <FlatList
          ref={booksRef}
          onScroll={backdrops.books.onScroll}
          scrollEventThrottle={16}
          key={`books-${columns}`}
          data={status ? [] : sortedBooks}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? { gap: STORY_GAP, paddingHorizontal: gutter } : undefined}
          keyExtractor={(book) => book.id}
          ListHeaderComponent={(
            <>
              {header}
              {status ? null : (
                <View style={{ paddingHorizontal: gutter }}>
                  <SectionHeader
                    title={t('libAllBooks', lang)}
                    actionLabel={t(SORT_LABELS[bookSort], lang)}
                    actionA11y={`${t('libSort', lang)}: ${t(SORT_LABELS[bookSort], lang)}`}
                    actionIcon="ArrowDownAZ"
                    onAction={() => setSortOpen(true)}
                  />
                </View>
              )}
            </>
          )}
          ListEmptyComponent={status}
          ListFooterComponent={footer}
          ItemSeparatorComponent={() => (columns > 1 ? <View style={styles.bookGap} /> : <Divider style={{ marginHorizontal: gutter }} />)}
          renderItem={({ item }) => (columns > 1 ? <BookGridCard book={item} width={bookWidth} onPress={openBook} /> : (
            <View style={{ paddingHorizontal: gutter }}>
              <BookRow book={item} onPress={openBook} />
            </View>
          ))}
        />
      </View>

      <View testID="library-tab-topics" style={[styles.flex, tab !== 'topics' && styles.hiddenTab]}>
        <FlatList
          ref={topicsRef}
          onScroll={backdrops.topics.onScroll}
          scrollEventThrottle={16}
          key={`topics-${topicColumns}`}
          data={status ? [] : data.topics}
          numColumns={topicColumns}
          keyExtractor={(topic) => topic.id}
          columnWrapperStyle={topicColumns > 1 ? { gap: TOPIC_GAP, paddingHorizontal: gutter } : undefined}
          ListHeaderComponent={(
            <>
              {header}
              {status ? null : <View style={{ paddingHorizontal: gutter }}><SectionHeader title={t('libAllTopics', lang)} /></View>}
            </>
          )}
          ListEmptyComponent={status}
          ListFooterComponent={footer}
          ItemSeparatorComponent={() => <View style={{ height: TOPIC_GAP }} />}
          renderItem={({ item }) => (
            <View style={topicColumns > 1 ? null : { paddingHorizontal: gutter }}>
              <TopicTile topic={item} width={topicWidth} onPress={openTopic} />
            </View>
          )}
        />
      </View>

      {backdrops[tab].backdrop}

      <BottomSheet
        visible={filterOpen}
        title={t('libFilter', lang)}
        onClose={() => setFilterOpen(false)}
        footer={(
          <View style={styles.sheetFooter}>
            <LinkButton label={t('libClear', lang)} onPress={() => setDraft(EMPTY_STORY_FILTER)} />
            <PrimaryButton label={t('libShow', lang)} onPress={applyFilter} style={styles.flex} />
          </View>
        )}
      >
        <Text accessibilityRole="header" style={[styles.sheetLabel, { color: c.title }]}>{t('libReadState', lang)}</Text>
        <View accessibilityRole="radiogroup" style={styles.chips}>
          {READ_STATES.map((state) => (
            <Chip
              key={state}
              label={t(READ_LABELS[state], lang)}
              selected={draft.readState === state}
              onPress={() => setDraft((prev) => ({ ...prev, readState: state }))}
            />
          ))}
        </View>
        <Text accessibilityRole="header" style={[styles.sheetLabel, { color: c.title }]}>{t('libTopic', lang)}</Text>
        <View style={styles.chips}>
          {visibleTopicChoices.map((topic) => (
            <Chip
              key={topic.id}
              role="checkbox"
              label={topic.name}
              selected={draft.topicIds.includes(topic.id)}
              onPress={() => toggleDraftTopic(topic.id)}
            />
          ))}
        </View>
        {!allTopicsOpen && data.topics.length > TOPIC_PREVIEW ? (
          <LinkButton label={t('libMore', lang)} icon="ChevronDown" onPress={() => setAllTopicsOpen(true)} />
        ) : null}
      </BottomSheet>

      <BottomSheet visible={sortOpen} title={t('libSort', lang)} onClose={() => setSortOpen(false)}>
        <View accessibilityRole="radiogroup" style={[styles.chips, styles.sortChips]}>
          {BOOK_SORTS.map((sort) => (
            <Chip
              key={sort}
              label={t(SORT_LABELS[sort], lang)}
              selected={bookSort === sort}
              onPress={() => {
                setBookSort(sort);
                setSortOpen(false);
                booksRef.current?.scrollToOffset?.({ offset: 0, animated: false });
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hiddenTab: { display: 'none' },
  pressed: { opacity: 0.7 },
  shortcuts: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  shortcut: { flexGrow: 1, flexShrink: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 10 },
  shortcutStacked: { flexBasis: 0, flexDirection: 'column', paddingVertical: 6 },
  shortLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, flexShrink: 1, textAlign: 'center' },
  storyRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 14, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  storyMain: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  storyTitle: { fontFamily: 'Lora_700Bold', fontSize: 18, lineHeight: 24 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 4 },
  track: { marginTop: 8, width: '85%', borderRadius: 2 },
  bookGap: { height: 28 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 15, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 },
  searchText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 19 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  tab: { minHeight: 48, justifyContent: 'flex-end', paddingHorizontal: 9 },
  tabText: { fontSize: 15, lineHeight: 20, paddingBottom: 10 },
  tabLine: { height: 2.4, borderRadius: 1.2 },
  loading: { paddingVertical: 48, alignItems: 'center', gap: 12 },
  loadingText: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21 },
  sheetLabel: { fontFamily: 'Inter_700Bold', fontSize: 15, lineHeight: 21, marginTop: 20, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sortChips: { marginTop: 20 },
  sheetFooter: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16, paddingTop: 16 },
});

export default LibraryScreen;
