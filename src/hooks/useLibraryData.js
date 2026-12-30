import { useCallback, useMemo, useRef } from 'react';
import { useStories } from '../context/StoriesContext';
import { useUserData } from '../context/UserDataContext';
import { filterByStoryCollections } from '../constants/storyCollections';
import { showDailyLimit } from '../components/DailyLimitHost';
import { buildBooks, buildTopics, resolveSaved } from '../utils/libraryData';

const SAVE_LOCK_MS = 400;

/**
 * Library data shared by its screens, all from the app's single sources:
 * stories from StoriesContext; read and saved state from UserDataContext.
 * Saving and opening go through the same paths as the rest of the app.
 */
const useLibraryData = (navigation) => {
  const { stories, parentCategories, storiesLoading, errorMsg, refreshStories, contentLang } = useStories();
  const {
    history, readCountsByStory, completedStories, favoriteCollections, toggleReadLater, consumeFreeRead, preferences,
  } = useUserData();
  const saveLocks = useRef(new Set());

  const list = stories || [];
  const storyById = useMemo(() => new Map(list.map((story) => [String(story.story_id), story])), [list]);

  // Finished stories: the reader's read log, read counts and completion marks.
  const readIds = useMemo(() => new Set([
    ...(history || []).map((item) => String(typeof item === 'object' ? item?.story_id ?? item?.id ?? '' : item)),
    ...Object.entries(readCountsByStory || {}).filter(([, count]) => Number(count) > 0).map(([id]) => String(id)),
    ...(completedStories || []).map(String),
  ].filter(Boolean)), [history, readCountsByStory, completedStories]);

  const savedIdList = favoriteCollections?.saved_for_later;
  const savedIds = useMemo(() => new Set((savedIdList || []).map(String)), [savedIdList]);
  const savedStories = useMemo(() => resolveSaved(savedIdList || [], storyById), [savedIdList, storyById]);
  // Books, topics and search follow the collection setting like the story list;
  // stories the reader has read or saved stay reachable.
  const collections = preferences?.storyCollections;
  const listedStories = useMemo(() => {
    const listed = new Set(filterByStoryCollections(list, collections));
    return list.filter((story) => listed.has(story) || readIds.has(String(story.story_id)) || savedIds.has(String(story.story_id)));
  }, [list, collections, readIds, savedIds]);
  const books = useMemo(() => buildBooks(listedStories), [listedStories]);
  const topics = useMemo(() => buildTopics(parentCategories || [], listedStories), [parentCategories, listedStories]);

  const isSaved = useCallback((storyId) => savedIds.has(String(storyId)), [savedIds]);

  // One toggle per story at a time; a quick second tap is ignored.
  const toggleSave = useCallback(async (story) => {
    const id = String(story?.story_id ?? '');
    if (!id || saveLocks.current.has(id)) return;
    saveLocks.current.add(id);
    try {
      await toggleReadLater(id);
    } finally {
      setTimeout(() => saveLocks.current.delete(id), SAVE_LOCK_MS);
    }
  }, [toggleReadLater]);

  // Same free-quota gate as Home and Search.
  const openStory = useCallback(async (story, source = 'library') => {
    if (!story) return;
    const allowed = await consumeFreeRead(story.story_id);
    if (!allowed) {
      showDailyLimit(`${source}_locked`, story.story_id);
      return;
    }
    navigation.navigate('StoryDetail', { story });
  }, [consumeFreeRead, navigation]);

  return {
    stories: list,
    listedStories,
    storyById,
    books,
    topics,
    readIds,
    savedStories,
    isSaved,
    toggleSave,
    openStory,
    contentLang,
    loading: Boolean(storiesLoading) && list.length === 0,
    error: !storiesLoading && list.length === 0 && errorMsg ? errorMsg : null,
    retry: refreshStories,
  };
};

export default useLibraryData;
