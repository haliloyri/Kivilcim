import React, { useRef } from 'react';
import {
  ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { HOME_PALETTE } from '../theme/theme';
import { t } from '../locales/i18n';
import { HomePathFeed, HomePathHeader, HomePathStepCard } from '../components/home/HomePathSections';
import HomeAgendaCard from '../components/cards/HomeAgendaCard';
import {
  HomeCategoryChips,
  HomePremiumBanner,
  HomeRankedList,
  HomeSectionHeader,
  HomeStoryPair,
  HomeStoryShelf,
} from '../components/home/HomeDiscoverSections';

const FEED_TITLE_KEYS = {
  all: 'homeAllStoriesTitle',
  newest: 'homeNewestTitle',
  conversation: 'homeConversationTitle',
  voice: 'homeVoiceTitle',
};

// A Turkish punchline can stand in for a missing translation; show only our own language.
const conversationNote = (story) => (story.conversation_punchline_localized ? story.conversation_punchline : '');

const HomeHorizon = ({
  navigation,
  homePath,
  agendaPath = null,
  nextRankTitle = '',
  onOpenPath,
  onStepPress,
  isLocked,
  streak = 0,
  loading = false,
  isOffline = false,
  openStory,
  getCategoryLabel,
  getDurationLabel,
  defaultMinutes = 9,
  categories = [],
  activeFilter = 'all',
  onSelectFilter,
  sections,
  feedList = 'all',
  onShowList,
  isFavorite,
  onToggleFavorite,
  showPremiumBanner = false,
  dailyQuota = 3,
  onPremiumPress,
  entries = [],
  hasStories = false,
  isSearchActive = false,
  checkIfRead,
  onLockedPress,
  onLoadMore,
  isFetchingMore = false,
}) => {
  const { layout, isDark, lang } = useTheme();
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const isSmallPhone = width < 380;
  const scrollRef = useRef(null);
  const feedY = useRef(0);

  // "See all" links open their list in the feed at the bottom of the page.
  const showList = (list, filter = 'all') => {
    onShowList?.(list, filter);
    scrollRef.current?.scrollTo({ y: feedY.current, animated: true });
  };
  const pressFrom = (source) => (story) => {
    if (isLocked?.(story.story_id)) onLockedPress?.(source, story.story_id);
    else openStory?.(story, { source });
  };
  const activeCategory = categories.find((item) => item.key === activeFilter);
  const curated = sections?.curated;
  const cardProps = { width, getCategoryLabel, isLocked };

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      {isFocused ? <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={c.background} /> : null}
      <View style={{ height: insets.top, backgroundColor: c.background }} />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: showPremiumBanner ? 92 : 26 }]}
        onScroll={({ nativeEvent }) => onLoadMore?.(nativeEvent)}
        onMomentumScrollEnd={({ nativeEvent }) => onLoadMore?.(nativeEvent)}
        scrollEventThrottle={100}
      >
        <HomePathHeader
          homePath={homePath}
          nextRankTitle={nextRankTitle}
          streak={streak}
          navigation={navigation}
          onOpenPath={onOpenPath}
          isSmallPhone={isSmallPhone}
        />

        {isOffline ? (
          <View style={[styles.offline, { marginHorizontal: layout.padding.horizontal, backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="cloud-offline-outline" size={15} color={c.petrol} />
            <Text style={[styles.offlineText, { color: c.textSecondary }]}>{t('homeOfflineStoriesNotice', lang)}</Text>
          </View>
        ) : null}

        <HomePathStepCard
          homePath={homePath}
          nextRankTitle={nextRankTitle}
          loading={loading}
          onStepPress={onStepPress}
          width={width}
        />

        <HomeAgendaCard path={loading ? null : agendaPath} onPress={pressFrom('home_agenda_path')} />

        <HomeCategoryChips categories={categories} activeFilter={activeFilter} onSelectFilter={onSelectFilter} />

        {!loading && curated?.stories.length ? (
          <>
            <HomeSectionHeader
              title={activeFilter === 'all' || !activeCategory
                ? t('homeCuratedAllTitle', lang, { count: curated.total })
                : t('homeCuratedTitle', lang, { category: activeCategory.label, count: curated.total })}
              actionLabel={t('homeSeeAll', lang)}
              onPress={() => showList('all', activeFilter)}
            />
            <HomeStoryPair {...cardProps} stories={curated.stories} onStoryPress={pressFrom('home_section_curated')} />
          </>
        ) : null}

        {!loading && sections?.newest.length ? (
          <>
            <HomeSectionHeader title={t('homeNewestTitle', lang)} onPress={() => showList('newest')} />
            <HomeStoryPair {...cardProps} stories={sections.newest} onStoryPress={pressFrom('home_section_newest')} />
          </>
        ) : null}

        {!loading && sections?.editor.length ? (
          <>
            <HomeSectionHeader title={t('homeEditorTitle', lang)} actionLabel={t('homeSeeMore', lang)} onPress={() => showList('all')} />
            <HomeRankedList
              {...cardProps}
              stories={sections.editor}
              isFavorite={isFavorite}
              onToggleFavorite={onToggleFavorite}
              onStoryPress={pressFrom('home_section_editor')}
            />
          </>
        ) : null}

        {!loading && sections?.conversation.length ? (
          <>
            <HomeSectionHeader title={t('homeConversationTitle', lang)} onPress={() => showList('conversation')} />
            <HomeStoryShelf {...cardProps} stories={sections.conversation} getNote={conversationNote} onStoryPress={pressFrom('home_section_conversation')} />
          </>
        ) : null}

        {!loading && sections?.voice.length ? (
          <>
            <HomeSectionHeader title={t('homeVoiceTitle', lang)} onPress={() => showList('voice')} />
            <HomeStoryShelf {...cardProps} stories={sections.voice} onStoryPress={pressFrom('home_section_voice')} />
          </>
        ) : null}

        <View onLayout={({ nativeEvent }) => { feedY.current = nativeEvent.layout.y; }}>
          <HomeSectionHeader
            title={t(FEED_TITLE_KEYS[feedList] || FEED_TITLE_KEYS.all, lang)}
            actionLabel={feedList === 'all' ? undefined : t('homeSeeAll', lang)}
            onPress={feedList === 'all' ? undefined : () => showList('all')}
          />
          <HomePathFeed
            entries={entries}
            width={width}
            loading={loading}
            isFetchingMore={isFetchingMore}
            hasStories={hasStories}
            isSearchActive={isSearchActive}
            getCategoryLabel={getCategoryLabel}
            getDurationLabel={getDurationLabel}
            defaultMinutes={defaultMinutes}
            checkIfRead={checkIfRead}
            isLocked={isLocked}
            openStory={openStory}
            onLockedPress={onLockedPress}
          />
        </View>
      </ScrollView>
      {showPremiumBanner ? <HomePremiumBanner dailyQuota={dailyQuota} onPress={onPremiumPress} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingTop: 8 },
  offline: { marginTop: 13, borderRadius: 12, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  offlineText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15 },
});

export default HomeHorizon;
