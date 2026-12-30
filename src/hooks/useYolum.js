import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStories } from '../context/StoriesContext';
import { useUserData } from '../context/UserDataContext';
import { useCareerPath } from '../context/CareerPathContext';
import { showDailyLimit } from '../components/DailyLimitHost';
import { YOLUM_ROUTES, getYolumRoute } from '../constants/yolumRoutes';
import { loadActiveRoute, saveActiveRoute } from '../services/yolumRouteStore';
import {
  buildBadges, buildRoute, buildStats, collectReadIds,
} from '../utils/yolumData';
import { useAchievements } from '../features/achievements/AchievementsContext';

// The active route is shared by every mounted Yolum screen.
const store = { status: 'idle', routeId: null, listeners: new Set() };
const publish = (patch) => {
  Object.assign(store, patch);
  store.listeners.forEach((listener) => listener());
};
const loadRoute = async () => {
  publish({ status: store.status === 'ready' ? 'ready' : 'loading' });
  try {
    publish({ status: 'ready', routeId: await loadActiveRoute() });
  } catch (error) {
    console.warn('[useYolum] active route could not be read:', error?.message);
    if (store.status !== 'ready') publish({ status: 'error' });
  }
};
/** Test helper: forget the cached route. */
export const resetYolumStore = () => { store.status = 'idle'; store.routeId = null; };

/**
 * Yolum data from the app's single sources: stories from StoriesContext, reads
 * and conversation use from UserDataContext, dated completions from CareerPathContext.
 */
const useYolum = (navigation) => {
  const { stories, storiesLoading, errorMsg, refreshStories } = useStories();
  const {
    history, readCountsByStory, completedStories, inProgressStories, consumeFreeRead,
  } = useUserData();
  const achievements = useAchievements();
  const { careerEvents } = useCareerPath();
  const [, rerender] = useState(0);
  const saving = useRef(false);

  useEffect(() => {
    const listener = () => rerender((count) => count + 1);
    store.listeners.add(listener);
    if (store.status === 'idle') loadRoute();
    return () => { store.listeners.delete(listener); };
  }, []);

  const list = stories || [];
  const readIds = useMemo(
    () => collectReadIds({ history, readCountsByStory, completedStories, careerEvents }),
    [history, readCountsByStory, completedStories, careerEvents],
  );
  const inProgressIds = useMemo(() => new Set((inProgressStories || []).map((entry) => String(entry.id))), [inProgressStories]);
  const stats = useMemo(() => buildStats({ stories: list, readIds }), [list, readIds]);
  const routes = useMemo(
    () => YOLUM_ROUTES.map((route) => buildRoute({ route, stories: list, readIds, inProgressIds })),
    [list, readIds, inProgressIds],
  );
  const route = routes.find((item) => item.id === store.routeId) || null;
  // Achievements are evaluated once, in features/achievements.
  const badges = useMemo(() => buildBadges({ collection: achievements.collection }), [achievements.collection]);

  // Saving keeps the old route on failure; a second tap while saving is ignored.
  const changeRoute = useCallback(async (id) => {
    if (saving.current || !getYolumRoute(id)) return false;
    saving.current = true;
    try {
      await saveActiveRoute(id);
      publish({ routeId: id });
      return true;
    } catch (error) {
      console.warn('[useYolum] route could not be saved:', error?.message);
      return false;
    } finally {
      saving.current = false;
    }
  }, []);

  // Same free-quota gate as Home and the Library. The reader resumes a
  // half-read story from its saved position by itself.
  const openStory = useCallback(async (story, source = 'path') => {
    if (!story) return;
    const allowed = await consumeFreeRead(story.story_id);
    if (!allowed) {
      showDailyLimit(`${source}_locked`, story.story_id);
      return;
    }
    navigation.navigate('StoryDetail', { story });
  }, [consumeFreeRead, navigation]);

  const retry = useCallback(() => {
    if (store.status !== 'ready') loadRoute();
    if (list.length === 0) refreshStories?.();
  }, [list.length, refreshStories]);

  const hasStories = list.length > 0;
  return {
    stories: list,
    readIds,
    careerEvents,
    stats,
    routes,
    route,
    routeId: store.routeId,
    badges,
    achievements,
    changeRoute,
    openStory,
    retry,
    loading: !hasStories ? Boolean(storiesLoading) : store.status === 'idle' || store.status === 'loading',
    // Shown only when nothing can be displayed; a failed refresh keeps cached content.
    error: (!hasStories && !storiesLoading && Boolean(errorMsg)) || store.status === 'error',
  };
};

export default useYolum;
