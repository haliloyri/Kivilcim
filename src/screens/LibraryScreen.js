import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, FlatList, TouchableOpacity, StyleSheet,
  StatusBar, Modal, TextInput, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useUserData } from '../context/UserDataContext';
import { useStories } from '../context/StoriesContext';
import { t } from '../locales/i18n';
import CategoryPill from '../components/CategoryPill';
import Albi from '../components/Albi';
import StoryCover from '../components/home/StoryCover';
import { HOME_PALETTE } from '../theme/theme';
import { intlLocaleFor } from '../utils/locale';
import { getTakeawayText } from '../utils/storyMarkup';
import useRecordedStoryIds from '../hooks/useRecordedStoryIds';
import useNativeAdsEnabled from '../hooks/useNativeAdsEnabled';
import NativeAdCard from '../components/cards/NativeAdCard';
import ResumeCard from '../components/cards/ResumeCard';
import { insertAdSlots, isAdSlot } from '../utils/adSlots';

// Library = "action on top, archive below":
//   1. Kaldığın yerden  – stories scrolled into but not finished (inProgressStories)
//   2. Sonra oku        – favoriteCollections.saved_for_later
//   3. Cebimdekiler     – saved takeaways (careerTakeaways) as quote cards
//   4. Arşiv            – Okunanlar / Favoriler / Kayıtlar + category + sort
// The top sections hide while searching or when empty.

const READ_LATER_PREVIEW = 3;
const CONTINUE_MAX = 3;

const normalizeSearchValue = (value = '') =>
  String(value || '').toLocaleLowerCase('tr-TR').trim();

const storyMatchesSearch = (story, query) => {
  const normalizedQuery = normalizeSearchValue(query);
  if (!normalizedQuery) return true;
  const searchable = [
    story?.title, story?.body, story?.quote, story?.lesson, story?.source_book,
    story?.cat, story?.cat_display, story?.parent_cat, story?.parent_cat_raw,
  ].map(normalizeSearchValue).join(' ');
  return searchable.includes(normalizedQuery);
};

const categoryKeyOf = (story) => story?.parent_cat_raw || story?.parent_cat || story?.cat || '';

// Archive / "Sonra oku" row: a card on the paper like Home's story rows. Story
// artwork (or the category drawing when the story has none), serif title, one
// quiet meta line.
const LibraryRow = ({ story, readCount, hasRecording, usageDate, onPress, onUse }) => {
  const { isDark, lang } = useTheme();
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];
  const catLabel = t(story.parent_cat || story.cat, lang) || '';
  const mins = Number(story?.min || story?.possible_read_minutes) || null;

  const meta = [
    catLabel,
    mins ? `${mins} ${t('minLabel', lang)}` : null,
    readCount > 0 ? t('libraryReadCount', lang, { n: readCount }) : null,
    hasRecording ? t('libraryCollectionRecordings', lang) : null,
  ].filter(Boolean).join(' · ');
  const usageText = usageDate
    ? t('storyCraftedLabel', lang, { date: new Date(usageDate).toLocaleDateString(intlLocaleFor(lang)) })
    : null;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={story.title}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 9, paddingRight: 12, minHeight: 96,
        borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card,
      }}
    >
      <StoryCover story={story} width={78} height={78} radius={12} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={2} style={{ fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, lineHeight: 22, color: c.petrol }}>
          {story.title}
        </Text>
        {meta ? (
          <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 13, color: c.textSecondary, marginTop: 3 }}>{meta}</Text>
        ) : null}
        {usageText ? (
          <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: c.textSecondary, marginTop: 2 }}>{usageText}</Text>
        ) : null}
      </View>
      {onUse ? (
        <TouchableOpacity
          onPress={onUse}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessibilityRole="button"
          accessibilityLabel={t('story_detail_use_cta', lang)}
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.petrol }}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={19} color={c.onPetrol} />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
};

const LibraryScreen = ({ navigation }) => {
  const { colors, layout, isDark, lang } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const {
    favorites,
    history,
    readCountsByStory,
    isPremium,
    variantUsage,
    favoriteCollections,
    careerTakeaways,
    inProgressStories,
  } = useUserData();
  const { stories } = useStories();
  const recordedStoryIds = useRecordedStoryIds(navigation);

  const [sortBy, setSortBy] = useState('recent');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeCollection, setActiveCollection] = useState('read');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [showAllReadLater, setShowAllReadLater] = useState(false);

  const isSearching = searchQuery.trim().length > 0;
  const hPad = layout.padding.horizontal;
  // Editorial tokens shared with Home/Profile: paper, petrol, amber, hairlines.
  const c = HOME_PALETTE[isDark ? 'dark' : 'light'];

  // ── Lookups ────────────────────────────────────────────────────────────
  const storyById = useMemo(() => {
    const map = new Map();
    (stories || []).forEach((s) => map.set(String(s.story_id), s));
    return map;
  }, [stories]);

  const resolveIds = useCallback((ids) => {
    const seen = new Set();
    const out = [];
    (Array.isArray(ids) ? ids : []).forEach((id) => {
      const key = String(id);
      if (seen.has(key)) return;
      seen.add(key);
      const story = storyById.get(key);
      if (story) out.push(story);
    });
    return out;
  }, [storyById]);

  // `history` keeps only the 20 most recent reads; readCountsByStory (SQLite)
  // knows every story ever read. Recent first, then the rest newest-id first.
  const readIds = useMemo(() => {
    const recent = (Array.isArray(history) ? history : []).map(String);
    const recentSet = new Set(recent);
    const older = Object.keys(readCountsByStory || {})
      .filter((id) => (readCountsByStory[id] || 0) > 0 && !recentSet.has(String(id)))
      .sort((a, b) => Number(b) - Number(a));
    return [...recent, ...older];
  }, [history, readCountsByStory]);
  const readIdSet = useMemo(() => new Set(readIds), [readIds]);

  // Premium "Sohbette kullan" usage → shown inline on the row, not a tab.
  const usageDateById = useMemo(() => {
    const map = new Map();
    if (!isPremium || !Array.isArray(variantUsage)) return map;
    variantUsage.forEach((entry) => {
      const id = String(entry?.storyId || '').trim();
      if (id && !map.has(id)) map.set(id, entry.usedAt || null);
    });
    return map;
  }, [isPremium, variantUsage]);

  // ── Top sections ───────────────────────────────────────────────────────
  const continueItems = useMemo(() => (Array.isArray(inProgressStories) ? inProgressStories : [])
    .filter((entry) => !readIdSet.has(String(entry.id)))
    .map((entry) => {
      const story = storyById.get(String(entry.id));
      return story ? { story, progress: entry.progress || 0 } : null;
    })
    .filter(Boolean)
    .slice(0, CONTINUE_MAX), [inProgressStories, readIdSet, storyById]);

  const readLaterStories = useMemo(
    () => resolveIds(favoriteCollections?.saved_for_later).reverse(),
    [favoriteCollections, resolveIds]
  );

  const pocketItems = useMemo(() => Object.entries(careerTakeaways || {})
    .map(([id, meta]) => {
      const story = storyById.get(String(id));
      if (!story) return null;
      const text = getTakeawayText(story);
      return text ? { story, text, savedAt: meta?.savedAt || '' } : null;
    })
    .filter(Boolean)
    .sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))), [careerTakeaways, storyById]);

  // ── Archive ────────────────────────────────────────────────────────────
  const readStories = useMemo(() => resolveIds(readIds), [readIds, resolveIds]);
  // Favorites are appended on toggle → newest last; show newest first.
  const favoriteStories = useMemo(() => resolveIds(favorites).reverse(), [favorites, resolveIds]);
  const recordedStories = useMemo(
    () => (stories || [])
      .filter((story) => recordedStoryIds.has(String(story.story_id)))
      .sort((a, b) => Number(b.story_id) - Number(a.story_id)),
    [stories, recordedStoryIds]
  );

  const collectionItems = useMemo(() => [
    { id: 'read', label: t('libraryCollectionRead', lang), count: readStories.length },
    { id: 'favorites', label: t('libraryCollectionFavorites', lang), count: favoriteStories.length },
    { id: 'recordings', label: t('libraryCollectionRecordings', lang), count: recordedStories.length },
  ], [lang, readStories.length, favoriteStories.length, recordedStories.length]);

  const baseArchive = activeCollection === 'favorites'
    ? favoriteStories
    : activeCollection === 'recordings'
      ? recordedStories
      : readStories;

  const categoryOptions = useMemo(() => {
    const map = new Map();
    baseArchive.forEach((story) => {
      const catId = Number(story.parent_cat_id);
      if (!catId || map.has(catId)) return;
      map.set(catId, {
        id: catId,
        label: String(story.parent_cat || story.cat || ''),
        rawName: String(categoryKeyOf(story)),
      });
    });
    return [{ id: 'all', label: t('libraryFilterAll', lang), rawName: 'Tümü' }, ...Array.from(map.values())];
  }, [baseArchive, lang]);

  // A filter left over from another collection that has no such category.
  const effectiveCategory = categoryOptions.some((c) => c.id === activeCategory) ? activeCategory : 'all';

  const visibleArchive = useMemo(() => {
    let list = effectiveCategory === 'all'
      ? baseArchive
      : baseArchive.filter((story) => Number(story.parent_cat_id) === Number(effectiveCategory));
    if (sortBy === 'most_read') {
      list = list.slice().sort((a, b) => {
        const diff = (readCountsByStory?.[String(b.story_id)] || 0) - (readCountsByStory?.[String(a.story_id)] || 0);
        return diff !== 0 ? diff : Number(b.story_id) - Number(a.story_id);
      });
    }
    if (isSearching) list = list.filter((story) => storyMatchesSearch(story, searchQuery));
    return list;
  }, [baseArchive, effectiveCategory, sortBy, readCountsByStory, isSearching, searchQuery]);

  // Counts and empty states keep using visibleArchive; only the list adds ad slots.
  const nativeAdsOn = useNativeAdsEnabled();
  const listData = useMemo(
    () => (nativeAdsOn ? insertAdSlots(visibleArchive, 6, 3) : visibleArchive),
    [nativeAdsOn, visibleArchive],
  );

  const emptyState = useMemo(() => {
    const goHome = () => navigation.navigate('HomeTab');
    if (isSearching) {
      return {
        icon: 'search', title: t('searchNoResultsTitle', lang), sub: t('searchNoResultsSub', lang),
        cta: t('searchClearAccessibility', lang), action: () => setSearchQuery(''),
      };
    }
    if (effectiveCategory !== 'all') {
      return {
        icon: 'search', title: t('libraryFilteredEmptyTitle', lang), sub: t('libraryFilteredEmptySub', lang),
        cta: t('libraryClearFilterCta', lang), action: () => setActiveCategory('all'),
      };
    }
    if (activeCollection === 'favorites') {
      return { hero: true, art: 'favorites', icon: 'heart-outline', title: t('noFavs', lang), sub: t('libraryEmptyFavoritesSub', lang), cta: t('libraryEmptyFavoritesCta', lang), action: goHome };
    }
    if (activeCollection === 'recordings') {
      return { hero: true, art: 'recordings', icon: 'mic-outline', title: t('libraryNoRecordings', lang), sub: t('libraryEmptyRecordingsSub', lang), cta: t('libraryEmptyRecordingsCta', lang), action: goHome };
    }
    return { hero: true, art: 'read', icon: 'book-outline', title: t('noHistory', lang), sub: t('libraryEmptyReadSub', lang), cta: t('libraryEmptyReadCta', lang), action: goHome };
  }, [activeCollection, effectiveCategory, isSearching, lang, navigation]);

  const openStory = useCallback((story) => navigation.navigate('StoryDetail', { story }), [navigation]);
  const openUseInConversation = useCallback((story) => navigation.navigate('UseInConversation', { story }), [navigation]);

  const styles = useMemo(() => StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background },
    titleWrap: {
      paddingHorizontal: hPad, paddingTop: layout.padding.screenTop,
      flexDirection: 'row', alignItems: 'center',
    },
    titleBar: { flex: 1, borderLeftWidth: 3, borderLeftColor: c.amber, paddingLeft: 12 },
    searchToggleBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
    title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 30, lineHeight: 38, color: c.petrol },
    subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, color: c.textSecondary, marginTop: 2 },
    searchWrap: {
      marginHorizontal: hPad, marginTop: 20, minHeight: 48, borderRadius: 12,
      borderWidth: 1, borderColor: c.hairline, backgroundColor: c.surfaceSoft,
      flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4,
    },
    searchInput: {
      flex: 1, minHeight: 48, paddingHorizontal: 10,
      fontFamily: 'Inter_400Regular', fontSize: 15, color: c.text,
    },
    searchClearBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    sectionRow: {
      flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
      marginHorizontal: hPad, marginTop: 28, marginBottom: 12,
    },
    sectionTitle: {
      fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, lineHeight: 26, color: c.petrol, flexShrink: 1,
      borderLeftWidth: 3, borderLeftColor: c.amber, paddingLeft: 10,
    },
    sectionCount: { fontFamily: 'Inter_400Regular', fontSize: 17, color: c.petrol },
    sectionAction: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: c.amberText },
    hList: { gap: 12, paddingHorizontal: hPad },
    stackList: { paddingHorizontal: hPad, gap: 10 },
    // Cebimdekiler
    pocketCard: {
      width: Math.min(300, windowWidth * 0.78), minHeight: 150, borderRadius: 14, overflow: 'hidden',
      borderWidth: 1.5, borderLeftWidth: 5, borderColor: c.amber, backgroundColor: c.surfaceSoft,
      paddingTop: 16, paddingBottom: 6, paddingLeft: 18, paddingRight: 12,
    },
    pocketMark: {
      position: 'absolute', right: 14, top: -10, fontFamily: 'PlayfairDisplay_700Bold',
      fontSize: 96, lineHeight: 110, color: c.amber, opacity: 0.14,
    },
    pocketEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    pocketEyebrowText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: c.amberText },
    pocketText: {
      fontFamily: 'PlayfairDisplay_400Regular_Italic', fontSize: 16, lineHeight: 23,
      color: c.text, marginTop: 10,
    },
    pocketFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 'auto', paddingTop: 10 },
    pocketSource: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, color: c.textSecondary },
    pocketUseBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    // Arşiv
    // Underline tabs: hairline under the row, amber bar under the active tab.
    segment: {
      flexDirection: 'row', marginHorizontal: hPad, marginBottom: 14,
      borderBottomWidth: 1, borderBottomColor: c.hairline,
    },
    segmentItem: {
      flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 4, marginBottom: -1, borderBottomWidth: 2.5, borderBottomColor: 'transparent',
    },
    segmentItemActive: { borderBottomColor: c.amber },
    segmentText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: c.textSecondary, flexShrink: 1 },
    segmentTextActive: { fontFamily: 'Inter_600SemiBold', color: c.petrol },
    filterRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    sortBtn: {
      width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
      marginLeft: 4, marginRight: hPad - 10,
    },
    countLine: {
      fontFamily: 'Inter_400Regular', fontSize: 12, color: c.textSecondary,
      marginHorizontal: hPad, marginBottom: 2,
    },
    rowWrap: { paddingHorizontal: hPad },
    emptyState: { paddingHorizontal: 36, paddingTop: 28, paddingBottom: 44, alignItems: 'center' },
    emptyRing: {
      width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center',
      backgroundColor: colors.primaryContainer,
    },
    emptyTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 21, color: c.petrol, textAlign: 'center', marginTop: 18 },
    emptyText: {
      fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, color: colors.textSecondary,
      textAlign: 'center', marginTop: 8,
    },
    emptyButton: {
      marginTop: 20, minHeight: 48, borderRadius: 24, paddingHorizontal: 24,
      alignItems: 'center', justifyContent: 'center', backgroundColor: c.petrol,
    },
    emptyButtonText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: c.onPetrol },
    // Collection empty state: one quiet paper card. Albi + copy on top, a
    // hairline, then a text-link CTA — no heavy filled block.
    heroEmpty: {
      marginHorizontal: hPad, marginTop: 4, borderRadius: 14, overflow: 'hidden',
      borderWidth: 1, borderColor: c.hairline, backgroundColor: c.surfaceSoft,
    },
    heroEmptyBody: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
    heroEmptyArt: {
      width: 64, height: 64, borderRadius: 32, overflow: 'hidden',
      alignItems: 'center', justifyContent: 'center', backgroundColor: c.amberTrack,
    },
    heroEmptyTitle: {
      fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, lineHeight: 24, color: c.petrol,
    },
    heroEmptyText: {
      fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, color: c.textSecondary, marginTop: 4,
    },
    heroEmptyButton: {
      minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10,
      borderTopWidth: 1, borderTopColor: c.hairline,
    },
    heroEmptyButtonText: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15, color: c.petrol },
    sortOverlay: { flex: 1, backgroundColor: colors.modalOverlay, justifyContent: 'flex-end' },
    sortSheet: {
      backgroundColor: colors.modalSurface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
      paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, borderTopWidth: 1, borderColor: colors.border,
    },
    sortTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: colors.text, marginBottom: 6 },
    sortOption: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      minHeight: 52, borderBottomWidth: 1, borderColor: colors.border,
    },
    sortOptionText: { fontFamily: 'Inter_500Medium', fontSize: 16, color: colors.text },
  }), [colors, c, layout, hPad, windowWidth]);

  // ── Pieces ─────────────────────────────────────────────────────────────
  const SectionHeader = ({ title, count, actionLabel, onAction }) => (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} numberOfLines={1}>
        {title}
        {count ? <Text style={styles.sectionCount}>{` · ${count}`}</Text> : null}
      </Text>
      {actionLabel ? (
        <TouchableOpacity
          onPress={onAction}
          style={{ minHeight: 44, justifyContent: 'center' }}
          accessibilityRole="button"
        >
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderPocketCard = ({ story, text }, fullWidth) => {
    return (
      <TouchableOpacity
        key={`pocket-${story.story_id}`}
        activeOpacity={0.86}
        onPress={() => openStory(story)}
        accessibilityRole="button"
        style={[styles.pocketCard, fullWidth && { width: windowWidth - hPad * 2 }]}
      >
        <Text style={styles.pocketMark}>{'“'}</Text>
        <View style={styles.pocketEyebrow}>
          <Ionicons name="bookmark" size={13} color={c.amber} />
          <Text style={styles.pocketEyebrowText} numberOfLines={1}>
            {t(story.parent_cat || story.cat, lang) || ''}
          </Text>
        </View>
        <Text style={styles.pocketText} numberOfLines={5}>{text}</Text>
        <View style={styles.pocketFooter}>
          <Text style={styles.pocketSource} numberOfLines={1}>{story.title}</Text>
          <TouchableOpacity
            onPress={() => openUseInConversation(story)}
            accessibilityRole="button"
            accessibilityLabel={t('story_detail_use_cta', lang)}
            style={styles.pocketUseBtn}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={c.textSecondary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderStoryRow = (story, keyPrefix) => (
    <LibraryRow
      key={`${keyPrefix}-${story.story_id}`}
      story={story}
      readCount={readCountsByStory?.[String(story.story_id)] || 0}
      hasRecording={recordedStoryIds.has(String(story.story_id))}
      usageDate={usageDateById.get(String(story.story_id)) || null}
      onPress={() => openStory(story)}
      onUse={() => openUseInConversation(story)}
    />
  );

  const showTopSections = !isSearching;
  const hasTopContent = showTopSections && (continueItems.length > 0 || readLaterStories.length > 0 || pocketItems.length > 0);
  const readLaterVisible = showAllReadLater ? readLaterStories : readLaterStories.slice(0, READ_LATER_PREVIEW);
  const singleCardWidth = windowWidth - hPad * 2;
  const continueCardWidth = continueItems.length === 1 ? singleCardWidth : Math.min(330, windowWidth * 0.82);
  const continueOffsets = continueItems.map((_, i) => i * (continueCardWidth + 12));

  const listHeader = (
    <View>
      <View style={styles.titleWrap}>
        <View style={styles.titleBar}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{t('tabLibrary', lang)}</Text>
          <Text style={styles.subtitle}>{t('librarySubtitle', lang)}</Text>
        </View>
        {!searchOpen && (
          <TouchableOpacity
            style={styles.searchToggleBtn}
            onPress={() => setSearchOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('searchInputAccessibility', lang)}
          >
            <Ionicons name="search" size={24} color={c.petrol} />
          </TouchableOpacity>
        )}
      </View>
      {searchOpen && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={20} color={c.petrol} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('searchPlaceholder', lang)}
            placeholderTextColor={c.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoFocus
            accessibilityLabel={t('searchInputAccessibility', lang)}
          />
          <TouchableOpacity
            style={styles.searchClearBtn}
            onPress={() => { setSearchQuery(''); setSearchOpen(false); }}
            accessibilityRole="button"
            accessibilityLabel={t('searchCloseAccessibility', lang)}
          >
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* ── 1. Kaldığın yerden ─────────────────────────────── */}
      {showTopSections && continueItems.length > 0 && (
        <>
          <SectionHeader title={t('libraryContinueTitle', lang)} />
          {continueItems.length === 1 ? (
            <View style={{ paddingHorizontal: hPad }}>
              <ResumeCard {...continueItems[0]} width={singleCardWidth} onPress={() => openStory(continueItems[0].story)} />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hList}
              snapToOffsets={continueOffsets}
              decelerationRate="fast"
            >
              {continueItems.map((item) => (
                <ResumeCard
                  key={`continue-${item.story.story_id}`}
                  {...item}
                  width={continueCardWidth}
                  onPress={() => openStory(item.story)}
                />
              ))}
            </ScrollView>
          )}
        </>
      )}

      {/* ── 2. Sonra oku ───────────────────────────────────── */}
      {showTopSections && readLaterStories.length > 0 && (
        <>
          <SectionHeader
            title={t('libraryReadLaterTitle', lang)}
            count={readLaterStories.length}
            actionLabel={readLaterStories.length > READ_LATER_PREVIEW
              ? (showAllReadLater ? t('libraryShowLess', lang) : t('librarySeeAll', lang))
              : null}
            onAction={() => setShowAllReadLater((v) => !v)}
          />
          <View style={styles.stackList}>
            {readLaterVisible.map((story) => renderStoryRow(story, 'later'))}
          </View>
        </>
      )}

      {/* ── 3. Cebimdekiler ────────────────────────────────── */}
      {showTopSections && pocketItems.length > 0 && (
        <>
          <SectionHeader title={t('libraryPocketTitle', lang)} count={pocketItems.length} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
            {pocketItems.map((item) => renderPocketCard(item, pocketItems.length === 1))}
          </ScrollView>
        </>
      )}

      {/* ── 4. Arşiv ───────────────────────────────────────── */}
      {hasTopContent ? <SectionHeader title={t('libraryArchiveTitle', lang)} /> : <View style={{ height: 16 }} />}

      <View style={styles.segment}>
        {collectionItems.map((item) => {
          const active = activeCollection === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
              onPress={() => setActiveCollection(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text numberOfLines={1} style={[styles.segmentText, active && styles.segmentTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 8, paddingLeft: hPad, paddingRight: 4 }}
        >
          {categoryOptions.length > 2 && categoryOptions.map((item) => (
            <CategoryPill
              key={String(item.id)}
              inline
              label={item.label}
              categoryName={item.rawName || item.label}
              active={effectiveCategory === item.id}
              activeColor={c.petrol}
              activeTextColor={c.onPetrol}
              showImage={false}
              isDark={isDark}
              onPress={() => setActiveCategory(item.id)}
            />
          ))}
        </ScrollView>
        {visibleArchive.length > 0 && (
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() => setSortModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t('librarySortAction', lang)}
          >
            <Ionicons name="swap-vertical-outline" size={20} color={sortBy === 'recent' ? c.petrol : c.amber} />
          </TouchableOpacity>
        )}
      </View>

      {visibleArchive.length > 0 && (
        <Text style={styles.countLine}>
          {`${visibleArchive.length} ${t(visibleArchive.length === 1 ? 'onboarding_story' : 'onboarding_stories', lang)}`}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={c.background} />

      <FlatList
        data={listData}
        keyExtractor={(item) => (isAdSlot(item) ? `${activeCollection}-${item.key}` : `${activeCollection}-${item.story_id}`)}
        renderItem={({ item }) => (isAdSlot(item)
          ? <View style={styles.rowWrap}><NativeAdCard lang={lang} compact style={{ marginBottom: 10 }} /></View>
          : <View style={styles.rowWrap}>{renderStoryRow(item, activeCollection)}</View>)}
        // No gap after an ad slot: the card carries its own bottom margin, so an
        // ad that never loads leaves no double gap.
        ItemSeparatorComponent={({ leadingItem }) => (isAdSlot(leadingItem) ? null : <View style={{ height: 10 }} />)}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyState.hero ? (
          <View style={styles.heroEmpty}>
            <View style={styles.heroEmptyBody}>
              <View style={styles.heroEmptyArt}>
                <Albi pose={emptyState.art === 'recordings' ? 'dinleme' : 'bos_kutuphane'} size={72} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.heroEmptyTitle}>{emptyState.title}</Text>
                <Text style={styles.heroEmptyText}>{emptyState.sub}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.heroEmptyButton}
              onPress={emptyState.action}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={emptyState.cta}
            >
              <Ionicons name={emptyState.icon} size={18} color={c.amber} />
              <Text style={styles.heroEmptyButtonText}>{emptyState.cta}</Text>
              <Ionicons name="arrow-forward" size={18} color={c.petrol} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyRing}>
              <Ionicons name={emptyState.icon} size={32} color={colors.primaryText} />
            </View>
            <Text style={styles.emptyTitle}>{emptyState.title}</Text>
            <Text style={styles.emptyText}>{emptyState.sub}</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={emptyState.action}
              accessibilityRole="button"
              accessibilityLabel={emptyState.cta}
            >
              <Text style={styles.emptyButtonText}>{emptyState.cta}</Text>
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        windowSize={7}
      />

      <Modal
        transparent
        animationType="fade"
        visible={sortModalVisible}
        onRequestClose={() => setSortModalVisible(false)}
      >
        <TouchableOpacity activeOpacity={1} style={styles.sortOverlay} onPress={() => setSortModalVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.sortSheet} onPress={() => {}}>
            <Text style={styles.sortTitle}>{t('librarySortLabel', lang)}</Text>
            {[
              { id: 'recent', label: t('librarySortAddedOrder', lang) },
              { id: 'most_read', label: t('librarySortMostRead', lang) },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={styles.sortOption}
                onPress={() => {
                  setSortBy(opt.id);
                  setSortModalVisible(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={opt.label}
                accessibilityState={{ selected: sortBy === opt.id }}
              >
                <Text style={[styles.sortOptionText, sortBy === opt.id && { color: colors.primaryText, fontFamily: 'Inter_500Medium' }]}>{opt.label}</Text>
                {sortBy === opt.id ? <Ionicons name="checkmark" size={20} color={colors.primaryText} /> : null}
              </TouchableOpacity>
            ))}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

export default LibraryScreen;
