// StoriesContext — renders stories from the local SQLite DB, then (when
// STORIES_SOURCE is 'supabase', the default) pulls new and changed stories in
// the active language from Supabase into SQLite and reloads if anything changed.
// The bundled DB is the offline fallback.
// With ONLINE_FIRST_STORIES (config/featureFlags.js) and a connection, the lists
// come straight from Supabase instead and SQLite is only updated for offline use.
// Refreshes automatically when the language changes.
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useTheme } from './ThemeContext';
import { getStoriesForLang, getCategoriesFromDb, getParentCategories, getAgendaPathsForLang, waitForData } from '../db/db';
import { SUPABASE_LIVE } from '../services/supabase';
import { syncContentFromSupabase } from '../services/contentSync';
import { fetchRemoteCatalog, shouldReadStoriesOnline } from '../services/remoteStories';
import { isNetworkError } from '../services/offlineQueue';
import { isOnline, onConnectivityChange } from '../services/connectivity';
import { clearStoriesCache } from '../services/storiesCache';
import { STORIES_SOURCE } from '../config/featureFlags';
import { cleanCategoryLabel } from '../utils/categoryImages';

const USE_REMOTE_STORIES = STORIES_SOURCE === 'supabase';
// The old AsyncStorage story cache is superseded by the SQLite sync; drop it once.
let staleCacheCleared = false;

const StoriesContext = createContext();

const cleanStoryCategoryLabels = (stories = []) => stories.map((story) => ({
  ...story,
  parent_cat: cleanCategoryLabel(story.parent_cat),
  cat: cleanCategoryLabel(story.cat),
}));

export const StoriesProvider = ({ children }) => {
  const { lang } = useTheme();
  const [stories, setStories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [parentCategories, setParentCategories] = useState([]);
  const [agendaPaths, setAgendaPaths] = useState([]);
  const [contentLang, setContentLang] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [storiesSource, setStoriesSource] = useState('sqlite'); // 'supabase' | 'cache' | 'sqlite'
  const [isOffline, setIsOffline] = useState(false);
  // Set while the catalogue still has to be pulled (offline at launch or a
  // failed sync); the reconnect listener below retries it.
  const remoteSyncPending = useRef(false);
  const syncingRef = useRef(false);
  const loadFromSqliteRef = useRef(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  // Pull the catalogue into SQLite in the background; reload only on change.
  const syncRemote = useCallback(async () => {
    if (!USE_REMOTE_STORIES || !SUPABASE_LIVE || syncingRef.current) return;
    syncingRef.current = true;
    try {
      let syncedLang;
      // The language can change while a sync runs: sync the new one too.
      while (syncedLang !== langRef.current) {
        syncedLang = langRef.current;
        const { changed } = await syncContentFromSupabase(syncedLang);
        if (changed && loadFromSqliteRef.current && (await loadFromSqliteRef.current())) setErrorMsg(null);
      }
      remoteSyncPending.current = false;
      setStoriesSource('supabase');
    } catch (e) {
      remoteSyncPending.current = true;
      throw e;
    } finally {
      syncingRef.current = false;
    }
  }, []);

  // Shows the lists straight from Supabase (ONLINE_FIRST_STORIES). Returns false
  // when the phone's copy must be used: flag off, or no working connection.
  // A server error is thrown, so it is shown instead of being hidden by old data.
  const loadFromServer = useCallback(async () => {
    if (!(await shouldReadStoriesOnline())) return false;
    let catalog;
    try {
      catalog = await fetchRemoteCatalog(lang);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      console.warn('[StoriesContext] server not reachable, using the phone copy:', e.message);
      return false;
    }
    if (langRef.current !== lang) return true; // the refresh of the new language takes over
    loadFromSqliteRef.current = null; // the background sync must not replace these lists
    setStories(catalog.stories);
    setCategories(catalog.categories);
    setParentCategories(catalog.parentCategories);
    setAgendaPaths(catalog.agendaPaths);
    setContentLang(lang);
    setStoriesSource('supabase');
    setIsOffline(false);
    setErrorMsg(null);
    return true;
  }, [lang]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    if (!staleCacheCleared) {
      staleCacheCleared = true;
      clearStoriesCache().catch(() => {});
    }

    try {
      if (await loadFromServer()) {
        setLoading(false);
        // Keep the offline copy up to date.
        syncRemote().catch((e) => console.warn('[StoriesContext] Supabase sync failed:', e.message));
        return;
      }
    } catch (e) {
      console.error('[StoriesContext] server load error:', e);
      remoteSyncPending.current = true;
      setErrorMsg(e.message || String(e));
      setLoading(false);
      return;
    }

    const loadFromSqlite = async () => {
      await waitForData();
      const [storiesList, catsList, parents, paths] = await Promise.all([
        getStoriesForLang(lang),
        getCategoriesFromDb(lang),
        getParentCategories(lang),
        USE_REMOTE_STORIES ? getAgendaPathsForLang(lang) : [],
      ]);
      setStories(cleanStoryCategoryLabels(storiesList));
      setCategories(catsList.map((category) => cleanCategoryLabel(category)));
      setParentCategories(parents.map((category) => ({
        ...category,
        name: cleanCategoryLabel(category.name),
      })));
      setAgendaPaths(paths);
      setContentLang(lang);
      return storiesList.length > 0;
    };

    loadFromSqliteRef.current = loadFromSqlite;

    // Render local content first so readers can browse offline / on weak signal.
    let hasLocalStories = false;
    try {
      hasLocalStories = await loadFromSqlite();
      setStoriesSource('sqlite');
    } catch (e) {
      console.error('[StoriesContext] SQLite load error:', e);
    }
    setLoading(false);

    if (!USE_REMOTE_STORIES || !SUPABASE_LIVE) {
      if (!hasLocalStories) setErrorMsg('No local stories available.');
      return;
    }

    const online = await isOnline();
    setIsOffline(!online);
    if (!online) {
      remoteSyncPending.current = true;
      if (!hasLocalStories) setErrorMsg('No local stories available.');
      return;
    }

    try {
      await syncRemote();
    } catch (e) {
      console.warn('[StoriesContext] Supabase sync failed:', e.message);
      if (!hasLocalStories) setErrorMsg(e.message || String(e));
    }
  }, [lang, syncRemote, loadFromServer]);

  // Reload when language changes
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Keep isOffline current and pull the catalogue as soon as we reconnect.
  useEffect(() => onConnectivityChange((online) => {
    setIsOffline(!online);
    if (online && remoteSyncPending.current) {
      loadFromServer()
        .then(syncRemote)
        .catch((e) => console.warn('[StoriesContext] Supabase sync failed:', e.message));
    }
  }), [syncRemote, loadFromServer]);

  const value = useMemo(() => ({
    stories,
    categories,
    parentCategories,
    agendaPaths,
    contentLang,
    storiesLoading: loading,
    errorMsg,
    refreshStories: refresh,
    storiesSource,
    isOffline,
  }), [stories, categories, parentCategories, agendaPaths, contentLang, loading, errorMsg, refresh, storiesSource, isOffline]);

  return (
    <StoriesContext.Provider value={value}>
      {children}
    </StoriesContext.Provider>
  );
};

export const useStories = () => {
  const context = useContext(StoriesContext);
  if (!context) {
    throw new Error('useStories must be used within a StoriesProvider');
  }
  return context;
};
