import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUserData } from '../../context/UserDataContext';
import { useStories } from '../../context/StoriesContext';
import { useCareerPath } from '../../context/CareerPathContext';
import { YOLUM_ROUTES } from '../../constants/yolumRoutes';
import { buildRoute } from '../../utils/yolumData';
import { checkBadges } from '../../utils/badges';
import { getCurrentUser, getSeenBadgeIdsFromServer, markBadgesSeenOnServer } from '../../services/supabase';
import { ACHIEVEMENT_BY_ID } from './catalog';
import { buildCollection } from './engine';
import { buildMetrics, firstCompletions } from './metrics';
import { applyLegacyIds, emptyLedger, migrateLedger } from './migration';
import { applyEvaluation, dismissPending } from './celebration';
import {
  activateLedger, clearLedger, loadLedger, saveLedger,
} from './store';
import { subscribeAchievementSignals } from './events';

// Owns the reader's achievements: loads and migrates the ledger, turns the
// app's records into counters, evaluates them once for every screen and keeps
// the pending celebration. Screens only read from here.

const AchievementsContext = createContext(null);

// A change is announced only when it follows a user action this recently.
const EVENT_WINDOW_MS = 2 * 60 * 1000;

const LEGACY_KEYS = {
  seen: '@albor_seen_earned_badges',
  pending: '@albor_pending_badges',
};

const readJsonArray = async (key) => {
  try {
    const value = JSON.parse((await AsyncStorage.getItem(key)) || '[]');
    return Array.isArray(value) ? value.map(String) : [];
  } catch (_) {
    return [];
  }
};

const storyId = (value) => String(typeof value === 'object' ? value?.story_id ?? value?.id ?? '' : value ?? '').trim();

/**
 * Stories the reader finished. Only records written when a story is
 * completed: the dated completion event, the read table and the read history.
 * Opening a story or its conversation page is not a read.
 */
export const achievementReadIds = ({ history = [], readCountsByStory = {}, careerEvents = [] } = {}) => new Set([
  ...Object.keys(firstCompletions(careerEvents)),
  ...Object.entries(readCountsByStory || {}).filter(([, count]) => Number(count) > 0).map(([id]) => String(id)),
  ...(history || []).map(storyId),
].filter(Boolean));

const ownerIdOf = async () => {
  try {
    return (await getCurrentUser())?.id || 'local';
  } catch (_) {
    return 'local';
  }
};

export const AchievementsProvider = ({ children }) => {
  const {
    isLoadingUserData, history, readCountsByStory, variantUsage, favorites, favoriteCollections,
    totalReads, streak, longestStreak, categoryStats, shareCount, badgePresentationBlockers,
  } = useUserData();
  const { stories } = useStories();
  const { careerEvents } = useCareerPath();
  // Bookmarks (the library's saved list) and hearts both count as saved.
  const savedForLater = favoriteCollections?.saved_for_later;
  const savedStoryIds = useMemo(
    () => [...new Set([...(savedForLater || []), ...(favorites || [])].map(String))],
    [savedForLater, favorites],
  );

  const [ledger, setLedgerState] = useState(null);
  const [status, setStatus] = useState('idle');
  const ledgerRef = useRef(null);
  const ownerRef = useRef('local');
  const lastEventAt = useRef(0);
  const holds = useRef(new Set());
  const holdStartedAt = useRef(0);
  const [holdCount, setHoldCount] = useState(0);
  // Set by a data reset until the cleared records reach this provider. The
  // career events reload asynchronously, so until then the counters still show
  // the old reads and would grant every award back.
  const awaitingReset = useRef(false);

  const commit = useCallback((next) => {
    if (next === ledgerRef.current) return;
    const previous = ledgerRef.current;
    ledgerRef.current = next;
    setLedgerState(next);
    saveLedger(next).catch((error) => console.warn('[achievements] ledger not saved:', error?.message));
    const added = Object.keys(next.earned).filter((id) => !previous?.earned?.[id]);
    if (added.length && ownerRef.current !== 'local') {
      markBadgesSeenOnServer(ownerRef.current, added).catch(() => {});
    }
  }, []);

  const readIds = useMemo(
    () => achievementReadIds({ history, readCountsByStory, careerEvents }),
    [history, readCountsByStory, careerEvents],
  );
  const completedRouteIds = useMemo(() => YOLUM_ROUTES
    .filter((route) => buildRoute({ route, stories: stories || [], readIds })?.complete)
    .map((route) => route.id), [stories, readIds]);

  // ── First load: read or migrate the ledger, then merge the server copy. ──
  useEffect(() => {
    if (isLoadingUserData || status !== 'idle') return;
    // No cancel flag in a cleanup here: setStatus re-runs this effect, so its
    // cleanup would cancel the very load it just started.
    setStatus('loading');
    (async () => {
      const ownerId = await ownerIdOf();
      ownerRef.current = ownerId;
      let current = null;
      try {
        current = await loadLedger();
      } catch (error) {
        console.warn('[achievements] ledger unreadable, keeping legacy data:', error?.message);
        setStatus('error');
        return;
      }
      // Another account on this device: never merge two people's awards.
      if (current && current.ownerId !== ownerId && current.ownerId !== 'local' && ownerId !== 'local') current = null;
      if (!current) {
        const [seenIds, pendingIds] = await Promise.all([readJsonArray(LEGACY_KEYS.seen), readJsonArray(LEGACY_KEYS.pending)]);
        const counterIds = checkBadges({
          totalReads, streak, longestStreak, categoryStats, favoritesCount: savedStoryIds.length, shareCount, variantUsage,
        }).filter((badge) => badge.earned).map((badge) => badge.id);
        const firstAt = Object.values(firstCompletions(careerEvents)).map((entry) => entry.at).filter(Boolean).sort()[0] || null;
        const legacy = {
          ownerId, seenIds, pendingIds, counterIds, categoryStats, favorites: savedStoryIds, firstReadAt: firstAt,
        };
        const { ledger: migrated, missing } = migrateLedger(null, legacy);
        if (missing.length) {
          console.warn('[achievements] migration check failed, legacy data kept:', missing);
          setStatus('error');
          return;
        }
        const activated = await activateLedger(migrated, {
          ...legacy, shareCount, totalReads, longestStreak, favoritesCount: savedStoryIds.length,
        });
        if (!activated) {
          setStatus('error');
          return;
        }
        if (migrated.unmatched.length) console.warn('[achievements] unmatched legacy ids kept:', migrated.unmatched);
        current = migrated;
      }
      ledgerRef.current = { ...current, ownerId };
      setLedgerState(ledgerRef.current);
      setStatus('ready');

      if (ownerId !== 'local') {
        try {
          const serverIds = await getSeenBadgeIdsFromServer(ownerId);
          const merged = applyLegacyIds(ledgerRef.current, serverIds, { source: 'sync', categoryStats });
          if (JSON.stringify(merged) !== JSON.stringify(ledgerRef.current)) commit(merged);
          // Re-send every award once per session: covers writes made offline.
          const ids = Object.keys(ledgerRef.current.earned);
          if (ids.length) markBadgesSeenOnServer(ownerId, ids).catch(() => {});
        } catch (error) {
          console.warn('[achievements] server merge skipped:', error?.message);
        }
      }
    })();
    // Legacy counters are read once, at the moment of migration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoadingUserData, status]);

  // ── Signals from the rest of the app. ──
  useEffect(() => subscribeAchievementSignals((signal) => {
    if (signal.type === 'event') {
      lastEventAt.current = Date.now();
    } else if (signal.type === 'hold') {
      if (signal.held) {
        if (!holds.current.size) holdStartedAt.current = Date.now();
        holds.current.add(signal.key);
      } else {
        holds.current.delete(signal.key);
        // An action confirmed during the undo window is announced when the window closes.
        if (!holds.current.size && lastEventAt.current >= holdStartedAt.current) lastEventAt.current = Date.now();
      }
      setHoldCount(holds.current.size);
    } else if (signal.type === 'share') {
      lastEventAt.current = Date.now();
      const current = ledgerRef.current;
      if (current && !current.evidence.shared.includes(signal.storyId)) {
        commit({ ...current, evidence: { ...current.evidence, shared: [...current.evidence.shared, signal.storyId] } });
      }
    } else if (signal.type === 'reset') {
      // A reset is not an achievement: nothing earned right after it is announced.
      lastEventAt.current = 0;
      awaitingReset.current = true;
      ledgerRef.current = emptyLedger(ownerRef.current);
      setLedgerState(ledgerRef.current);
      clearLedger().catch(() => {});
      // Deleting the account drops the session: later awards belong to the next owner.
      ownerIdOf().then((ownerId) => {
        ownerRef.current = ownerId;
        if (ledgerRef.current && ledgerRef.current.ownerId !== ownerId) commit({ ...ledgerRef.current, ownerId });
      });
    }
  }), [commit]);

  // The reset is complete once no finished story is left in the records.
  if (awaitingReset.current && readIds.size === 0) awaitingReset.current = false;

  // Saves and completed routes are kept as evidence: unsaving or a content
  // update never takes an award or its count back.
  useEffect(() => {
    const current = ledgerRef.current;
    if (status !== 'ready' || !current || awaitingReset.current) return;
    const saved = [...new Set([...current.evidence.saved, ...savedStoryIds])];
    const routes = [...new Set([...current.evidence.routes, ...completedRouteIds])];
    if (saved.length !== current.evidence.saved.length || routes.length !== current.evidence.routes.length) {
      commit({ ...current, evidence: { ...current.evidence, saved, routes } });
    }
  }, [status, savedStoryIds, completedRouteIds, ledger, commit]);

  const stats = useMemo(() => buildMetrics({
    readIds,
    stories,
    careerEvents,
    variantUsage,
    savedIds: new Set(ledger?.evidence.saved || []),
    sharedIds: new Set(ledger?.evidence.shared || []),
    routeIds: new Set(ledger?.evidence.routes || []),
  }), [readIds, stories, careerEvents, variantUsage, ledger?.evidence]);

  // ── The one evaluation. Deferred while an undo window is open. ──
  useEffect(() => {
    const current = ledgerRef.current;
    if (status !== 'ready' || !current || holdCount > 0 || awaitingReset.current) return;
    const mode = Date.now() - lastEventAt.current <= EVENT_WINDOW_MS ? 'event' : 'silent';
    const { ledger: next, granted } = applyEvaluation(current, stats, { mode });
    if (granted.length) commit(next);
  }, [status, stats, holdCount, commit]);

  const dismissCelebration = useCallback((txId) => {
    const current = ledgerRef.current;
    if (current) commit(dismissPending(current, txId));
  }, [commit]);

  const earnedIds = useMemo(() => Object.keys(ledger?.earned || {}).filter((id) => ACHIEVEMENT_BY_ID[id]), [ledger]);
  const collection = useMemo(() => buildCollection(earnedIds, stats), [earnedIds, stats]);
  const blocked = Object.keys(badgePresentationBlockers || {}).length > 0;

  const value = useMemo(() => ({
    status,
    ready: status === 'ready',
    stats,
    earned: ledger?.earned || {},
    archive: ledger?.archive || {},
    collection,
    pending: ledger?.pending || null,
    presentationBlocked: blocked || holdCount > 0,
    dismissCelebration,
  }), [status, stats, ledger, collection, blocked, holdCount, dismissCelebration]);

  return <AchievementsContext.Provider value={value}>{children}</AchievementsContext.Provider>;
};

const EMPTY = {
  status: 'idle', ready: false, stats: {}, earned: {}, archive: {}, collection: buildCollection([], {}), pending: null, presentationBlocked: true, dismissCelebration: () => {},
};

/** Achievement state for screens. Outside the provider (tests, previews) it is empty. */
export const useAchievements = () => useContext(AchievementsContext) || EMPTY;
