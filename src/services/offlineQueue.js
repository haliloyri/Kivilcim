/**
 * offlineQueue.js
 *
 * ToServerTasks.md §9 — "Ağ yokken kuyruğa al, bağlanınca flush et."
 *
 * Why this exists: every `*OnServer` helper in supabase.js is intentionally
 * "best-effort" — on any error (including a dead network) it just
 * `console.error`s and returns, because postgrest-js resolves network
 * failures as `{ data: null, error }` rather than rejecting the promise
 * (see @supabase/postgrest-js PostgrestBuilder — a failed `fetch()` is
 * caught internally and turned into a normal, non-throwing error response
 * unless you opt into `.throwOnError()`). That's the right default for
 * UserDataContext's fire-and-forget double-writes — one failed sync
 * shouldn't crash the UI — but it also means a write made while offline is
 * silently dropped forever, never retried once connectivity returns.
 *
 * This module is a thin, *throwing* layer purpose-built for the queue: each
 * handler below re-does the same simple Supabase call as its `*OnServer`
 * counterpart in supabase.js, but throws on error instead of swallowing it,
 * so `enqueueAndSync` can tell "didn't happen, try again later" apart from
 * "happened" or "failed for a real (non-network) reason, don't retry."
 *
 * Persistence: operations are stored as plain serializable
 * `{ id, type, payload, ownerUserId, queuedAt }` descriptors in AsyncStorage
 * (not closures), so the queue survives an app kill/restart while offline —
 * the common real-world case for a mobile app, not just a flaky-request retry.
 * A queued item IS the "pending sync" mark: it stays until the server accepts
 * it (see getPendingSyncCount / hasPendingSync).
 *
 * Every write goes to the queue first and is sent from there, so the server
 * sees operations in the order they happened. The queue flushes after each
 * write when online, on startup, on foreground and on every reconnect.
 *
 * Writes made before this device has any Supabase session (first launch
 * offline) are not queued: migrateLocalToServer backfills the local data once
 * the first session is created.
 *
 * Deliberately NOT queued: variant usage ("Sohbette kullan" copy/share/
 * mark-used). It goes through the quota-enforcing `record_variant_usage`
 * RPC which stamps `used_at = now()` server-side — replaying a queued item
 * later would misdate it and skew the daily quota window. It's a usage log,
 * not user-owned state, so best-effort (see UserDataContext's `serverSync`)
 * is an acceptable trade-off there.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPABASE_LIVE, supabase, getStoredUserId } from './supabase';
import { isOnline, onReconnect } from './connectivity';
import { toStoryUid } from './storyUid';
import { localToday } from '../utils/localDate';

// record_career_event accepts a fixed list of subtypes and rejects the rest, so
// newer ones travel under the accepted name of the same credit type. The original
// name goes along in the metadata. The credit itself depends only on the type.
const SERVER_CAREER_SUBTYPE = {
  conversation_used: 'insight_saved',
  voice_recording: 'insight_saved',
  story_saved: 'insight_saved',
};

const QUEUE_KEY = '@albor_offline_queue_v1';

// Set by migrateLocalToServer once this device's older local data reached the
// server: { migratedAt, userId }.
export const LOCAL_BACKFILL_KEY = '@albor_local_migrated_v1';

export const isBackfillDone = async (userId) => {
  try {
    return JSON.parse(await AsyncStorage.getItem(LOCAL_BACKFILL_KEY))?.userId === userId;
  } catch {
    return false;
  }
};

// A network error while loading the id map propagates, so the item stays queued.
// So does an unknown story: the catalogue sync may bring its id later.
const requireStoryUid = async (storyId) => {
  const uid = await toStoryUid(storyId);
  if (!uid) throw Object.assign(new Error(`story ${storyId} is not on the server`), { unknownStory: true });
  return uid;
};

// Runs a query and throws on error, with the HTTP status (postgrest-js returns
// it next to the error) so a temporary server failure can be told apart.
const send = async (query) => {
  const { error, status } = await query;
  if (error) throw Object.assign(error, { status });
};

// type -> (userId, payload) => Promise<void>. Must throw on failure.
const HANDLERS = {
  add_favorite: async (uid, { storyId }) => {
    const story_id = await requireStoryUid(storyId);
    await send(supabase
      .from('user_favorites')
      .upsert({ user_id: uid, story_id }, { onConflict: 'user_id,story_id', ignoreDuplicates: true }));
  },

  remove_favorite: async (uid, { storyId }) => {
    const story_id = await requireStoryUid(storyId);
    await send(supabase
      .from('user_favorites')
      .delete()
      .eq('user_id', uid)
      .eq('story_id', story_id));
  },

  add_to_collection: async (uid, { storyId, collectionId }) => {
    const story_id = await requireStoryUid(storyId);
    await send(supabase
      .from('user_collections')
      .upsert(
        { user_id: uid, collection_id: collectionId, story_id },
        { onConflict: 'user_id,collection_id,story_id', ignoreDuplicates: true }
      ));
  },

  remove_from_collection: async (uid, { storyId, collectionId }) => {
    const story_id = await requireStoryUid(storyId);
    await send(supabase
      .from('user_collections')
      .delete()
      .eq('user_id', uid)
      .eq('collection_id', collectionId)
      .eq('story_id', story_id));
  },

  record_read: async (uid, { storyId, readAt }) => {
    const story_id = await requireStoryUid(storyId);
    await send(supabase
      .from('user_reads')
      .upsert(
        { user_id: uid, story_id, read_at: readAt || localToday() },
        { onConflict: 'user_id,story_id' }
      ));
  },

  record_career_event: async (uid, { event }) => {
    if (!event) return;
    const story_id = await requireStoryUid(event.storyId);
    const serverSubtype = SERVER_CAREER_SUBTYPE[event.eventSubtype] ?? event.eventSubtype;
    await send(supabase.rpc('record_career_event', {
      p_event_id: event.eventId,
      p_credit_key: event.creditKey,
      p_credit_type: event.creditType,
      p_event_subtype: serverSubtype,
      p_story_id: story_id,
      p_category_id: event.categoryId ?? null,
      p_completion_method: event.completionMethod ?? null,
      p_occurred_at: event.occurredAt,
      p_local_day: event.localDay,
      p_timezone_offset_minutes: event.timezoneOffsetMinutes,
      p_rule_version: event.ruleVersion,
      p_metadata_json: serverSubtype === event.eventSubtype
        ? event.metadata ?? null
        : { ...event.metadata, clientSubtype: event.eventSubtype },
    }));
  },

  upsert_career_state: async (uid, { patch }) => {
    await send(supabase.rpc('upsert_career_state', {
      p_active_path: patch?.activePath ?? null,
      p_rule_version: patch?.ruleVersion ?? 1,
      p_selected_at: patch?.selectedAt ?? null,
      p_selection_source: patch?.selectionSource ?? null,
    }));
  },

  upsert_career_migration_state: async (uid, { migrationVersion, migrationSummarySeenAt }) => {
    await send(supabase.rpc('upsert_career_migration_state', {
      p_migration_version: migrationVersion ?? null,
      p_migration_summary_seen_at: migrationSummarySeenAt ?? null,
    }));
  },

  award_career_nodes: async (uid, { nodes }) => {
    await send(supabase.rpc('award_career_nodes', { p_nodes: nodes || [] }));
  },

  mark_career_node_seen: async (uid, { nodeId }) => {
    await send(supabase.rpc('mark_career_node_seen', { p_node_id: nodeId }));
  },

  upsert_legacy_badges: async (uid, { badgeIds }) => {
    await send(supabase.rpc('upsert_legacy_badges', { p_badge_ids: badgeIds || [] }));
  },

  set_selected_categories: async (uid, { categoryIds }) => {
    await send(supabase.from('user_selected_categories').delete().eq('user_id', uid));
    const rows = [...new Set(categoryIds || [])].map((category_id) => ({ user_id: uid, category_id }));
    if (rows.length === 0) return;
    await send(supabase.from('user_selected_categories').insert(rows));
  },

  upsert_profile: async (uid, { patch }) => {
    await send(supabase
      .from('profiles')
      .upsert({ id: uid, ...patch, updated_at: new Date().toISOString() }));
  },

  record_streak_freeze: async (uid, { dateStr }) => {
    await send(supabase
      .from('user_streak_freezes')
      .upsert({ user_id: uid, freeze_date: dateStr }, { onConflict: 'user_id,freeze_date', ignoreDuplicates: true }));
  },

  reset_user_data: async (uid) => {
    const tables = [
      'user_reads', 'user_likes', 'user_selected_categories', 'user_streak_freezes',
      'user_favorites', 'user_collections', 'user_variant_usage', 'user_badges',
      'user_career_events', 'user_career_state', 'user_career_nodes', 'user_legacy_badges',
    ];
    for (const table of tables) {
      await send(supabase.from(table).delete().eq('user_id', uid));
    }
    await send(supabase
      .from('profiles')
      .upsert({
        id: uid,
        onboarded: false,
        preferences: {},
        streak_freeze_credits: 0,
        share_count: 0,
        updated_at: new Date().toISOString(),
      }));
  },
};

// React Native's fetch throws a bare `TypeError: Network request failed` (iOS/
// Android) with no connection; postgrest-js also surfaces aborts/timeouts and
// DNS-ish failures with these keywords in the message. Anything else (RLS
// violation, bad input, constraint violation, quota_exceeded, ...) is a real
// failure that retrying verbatim won't fix.
export const isNetworkError = (error) => {
  const msg = String(error?.message || error || '').toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('fetch failed') ||
    msg.includes('network error') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    error?.name === 'AbortError'
  );
};

// The server is unreachable for now: no connection, an expired session that
// could not be refreshed (401), rate limit, or the server itself is down (5xx).
export const isTemporaryError = (error) => (
  isNetworkError(error) || error?.status === 401 || error?.status === 408
  || error?.status === 429 || error?.status >= 500
);

const readQueue = async () => {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeQueue = async (queue) => {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.warn('[offlineQueue] failed to persist queue:', e?.message);
  }
};

// Serializes every read-modify-write of the stored queue, so two writes fired
// back to back (or a write landing mid-flush) can't overwrite each other.
let queueLock = Promise.resolve();
const withQueue = (fn) => {
  const run = queueLock.then(fn, fn);
  queueLock = run.catch(() => {});
  return run;
};

let itemSeq = 0;
const newItemId = () => `${Date.now().toString(36)}-${(itemSeq++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const queueItem = (type, payload, ownerUserId) => withQueue(async () => {
  const queue = await readQueue();
  queue.push({ id: newItemId(), type, payload, ownerUserId, queuedAt: new Date().toISOString() });
  await writeQueue(queue);
});

/** Queues several writes for an account in one go; the next flush sends them. */
export const queueItems = (items, ownerUserId) => withQueue(async () => {
  const queue = await readQueue();
  const queuedAt = new Date().toISOString();
  items.forEach(({ type, payload }) => queue.push({ id: newItemId(), type, payload, ownerUserId, queuedAt }));
  await writeQueue(queue);
});

/** Number of writes still waiting to reach Supabase (all owners). */
export const getPendingSyncCount = async () => (await readQueue()).length;

/**
 * True while the current session has writes that haven't reached Supabase,
 * including the one-time backfill of data from before this account existed.
 */
export const hasPendingSync = async () => {
  if (!SUPABASE_LIVE) return false;
  try {
    const uid = await getStoredUserId();
    if (!uid) return false;
    if (!(await isBackfillDone(uid))) return true;
    return (await readQueue()).some((item) => item.ownerUserId === uid);
  } catch {
    return false;
  }
};

/**
 * Stores a write in the durable queue, then sends it when online. Queued first,
 * so closing the app while the request is running can't lose it; writes reach
 * the server in the order they happened. Safe to call without awaiting — never
 * throws.
 */
export const enqueueAndSync = async (type, payload = {}) => {
  if (!SUPABASE_LIVE) return;
  if (!HANDLERS[type]) {
    console.warn('[offlineQueue] unknown operation type:', type);
    return;
  }
  try {
    const uid = await getStoredUserId();
    if (!uid) return; // no session yet — migrateLocalToServer backfills later
    await queueItem(type, payload, uid);
    if (await isOnline()) await flushOfflineQueue();
  } catch (error) {
    console.warn('[offlineQueue] failed:', type, error?.message);
  }
};

let flushPromise = null;
let flushAgain = false;

// A server that comes back sends no reconnect event, and supabase-js reuses a
// failed token refresh for 60 s, so retry a bit later than that.
const RETRY_MS = 65 * 1000;
let retryTimer = null;
const scheduleRetry = () => {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(flushOfflineQueue, RETRY_MS);
  retryTimer?.unref?.(); // Node only: don't keep a test run alive
};

/**
 * Replays queued operations in order (oldest first). Stops at the first
 * item that still fails with a temporary error — keeps it and
 * everything after it queued, since we're probably still offline — but
 * drops individual items that fail for a different reason so one bad item
 * can't block the rest forever. A call made while a flush is running waits
 * for it and schedules one more pass for items queued in the meantime.
 */
export const flushOfflineQueue = () => {
  if (!SUPABASE_LIVE) return Promise.resolve();
  if (flushPromise) {
    flushAgain = true;
    return flushPromise;
  }
  flushPromise = runFlush().then((stillOffline) => {
    flushPromise = null;
    if (stillOffline) scheduleRetry();
    if (flushAgain) {
      flushAgain = false;
      if (!stillOffline) return flushOfflineQueue();
    }
    return undefined;
  });
  return flushPromise;
};

// Returns true when it stopped because the network is still down.
const runFlush = async () => {
  let stillOffline = false;
  try {
    const uid = await getStoredUserId();
    if (!uid) return;

    // Snapshot (giving ids to items queued by older app versions).
    const queue = await withQueue(async () => {
      const stored = await readQueue();
      let changed = false;
      stored.forEach((item) => {
        if (!item.id) { item.id = newItemId(); changed = true; }
      });
      if (changed) await writeQueue(stored);
      return stored;
    });
    if (!queue.length) return;

    const done = new Set();
    for (const item of queue) {
      const handler = HANDLERS[item.type];
      if (!handler) { done.add(item.id); continue; } // leftover from an older app version
      // Never replay an operation captured under another authenticated user.
      // Older queue rows without an owner are also retained for manual/session
      // recovery instead of guessing who should receive them.
      if (!item.ownerUserId || item.ownerUserId !== uid) continue;
      try {
        await handler(uid, item.payload);
        done.add(item.id);
      } catch (error) {
        if (isTemporaryError(error)) {
          stillOffline = true;
          break;
        }
        if (error?.unknownStory) continue;
        console.warn('[offlineQueue] dropping failed item:', item.type, error?.message);
        done.add(item.id);
      }
    }

    // Remove only what was handled; keep anything queued during the flush.
    await withQueue(async () => {
      const stored = await readQueue();
      await writeQueue(stored.filter((item) => !done.has(item.id)));
    });
    if (done.size > 0) console.log('[offlineQueue] synced', done.size, 'pending write(s)');
  } catch (error) {
    console.warn('[offlineQueue] flush failed:', error?.message);
  }
  return stillOffline;
};

let appStateSubscription = null;
let reconnectUnsubscribe = null;

/**
 * Call once at app startup (after a session exists). Flushes immediately,
 * then again every time the app comes back to the foreground or the device
 * reconnects.
 */
export const initOfflineQueueFlush = () => {
  flushOfflineQueue();
  if (!reconnectUnsubscribe) reconnectUnsubscribe = onReconnect(() => flushOfflineQueue());
  if (appStateSubscription) return; // already listening
  // AppState is only needed when startup wiring is enabled. Deferring this
  // require keeps the durable queue usable by non-UI consumers and tests.
  const { AppState } = require('react-native');
  appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') flushOfflineQueue();
  });
};
