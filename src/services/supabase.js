/**
 * supabase.js
 * Supabase client + auth + push token helpers for Albor.
 *
 * Setup (once):
 *   1. supabase.com → new project → copy URL + anon key
 *   2. Paste into app.json → expo.extra.supabase.url / .anonKey
 *   3. Run the SQL schema in supabase/schema.sql in the SQL Editor
 *   4. npx expo prebuild --clean && eas build
 *
 * Tables used:
 *   profiles    – one row per auth.users entry (id, display_name, is_premium, lang)
 *   push_tokens – Expo push tokens per user (user_id, token, platform)
 */

import 'react-native-url-polyfill/auto';
import '../utils/cryptoPolyfill';
import { localToday } from '../utils/localDate';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import { toStoryUid, toLocalStoryId } from './storyUid';
import { forgetPreviousAccount, mirrorSession, setAsidePreviousAccount } from './recoveryKey';

// ─── Config ──────────────────────────────────────────────────────────────────

const SB_CONFIG = Constants.expoConfig?.extra?.supabase ?? {};
export const SUPABASE_URL  = SB_CONFIG.url     ?? '';
export const SUPABASE_ANON = SB_CONFIG.anonKey ?? '';

const isPlaceholder = (v) => !v || v.startsWith('REPLACE_') || v === '';

// `extra.supabase.enabled: false` keeps the app fully offline (no auth, sync or
// narration lookups) while the real url/key stay in config for a later release.
const HAS_CREDENTIALS = !isPlaceholder(SUPABASE_URL) && !isPlaceholder(SUPABASE_ANON);

export const SUPABASE_LIVE = SB_CONFIG.enabled !== false && HAS_CREDENTIALS;

// Narration is the one exception to offline mode: the `audio-url` Edge Function
// only presigns story audio, needs no session and receives no user data.
export const AUDIO_LOOKUP_LIVE = HAS_CREDENTIALS;

// ─── Client ──────────────────────────────────────────────────────────────────

export const supabase = createClient(
  SUPABASE_LIVE ? SUPABASE_URL  : 'https://placeholder.supabase.co',
  SUPABASE_LIVE ? SUPABASE_ANON : 'placeholder',
  {
    auth: {
      storage: AsyncStorage,
      // A session left over from an earlier online build must not refresh against the placeholder.
      autoRefreshToken: SUPABASE_LIVE,
      persistSession: true,
      detectSessionInUrl: false,
      // The browser sign-in returns a one-time code, never the tokens themselves.
      flowType: 'pkce',
    },
  }
);

if (SUPABASE_LIVE) supabase.auth.onAuthStateChange(mirrorSession);

/**
 * Call the `audio-url` Edge Function. Online it goes through the client (with
 * the user's session); offline it is a plain request authorised by the anon key,
 * so no auth session is created.
 * @returns {Promise<{data: object|null, error: Error|null}>}
 */
export const invokeAudioUrl = async (body) => {
  if (SUPABASE_LIVE) return supabase.functions.invoke('audio-url', { body });
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/audio-url`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON,
        Authorization: `Bearer ${SUPABASE_ANON}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { data: null, error: new Error(`audio-url ${res.status}`) };
    return { data: await res.json(), error: null };
  } catch (error) {
    return { data: null, error };
  }
};

// ─── Auth helpers ─────────────────────────────────────────────────────────────

/**
 * Get the currently signed-in user (from cached session — no network call).
 * Returns null when not signed in.
 */
export const getCurrentUser = async () => {
  if (!SUPABASE_LIVE) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user ?? null;
};

// The persisted session's user, read straight from storage. auth.getSession()
// returns no session once the token expired (~1 h) and can't be refreshed, so
// offline it can't tell "signed in" from "never signed in".
export const getStoredUser = async () => {
  try {
    return JSON.parse(await AsyncStorage.getItem(supabase.auth.storageKey))?.user ?? null;
  } catch {
    return null;
  }
};

/** Id of this device's account; needs no network. Null before the first session. */
export const getStoredUserId = async () => (await getStoredUser())?.id ?? null;

/**
 * Sign up with email and password.
 * Returns { user, error }.
 */
export const signUpWithEmail = async (email, password) => {
  const { data, error } = await supabase.auth.signUp({ email, password });
  return { user: data?.user ?? null, error };
};

/**
 * Sign in with email and password.
 * Returns { user, session, error }.
 */
export const signInWithEmail = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { user: data?.user ?? null, session: data?.session ?? null, error };
};

/**
 * Sign in with a third-party OAuth provider (e.g. 'apple', 'google').
 * On React Native you need expo-auth-session or a deep-link redirect.
 * Returns { data, error } — data.url is the OAuth URL to open.
 */
export const signInWithOAuth = async (provider) => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: 'albor://auth/callback',
    },
  });
  return { data, error };
};

/**
 * Sign out the current user and clear the session.
 */
export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

/**
 * Subscribe to auth state changes (sign in / sign out / token refresh).
 * Returns an unsubscribe function.
 *
 * @param {(event: string, session: Session|null) => void} callback
 */
export const onAuthStateChange = (callback) => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(callback);
  return () => subscription?.unsubscribe();
};

/**
 * Send a password reset email.
 */
export const sendPasswordReset = async (email) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'albor://auth/reset-password',
  });
  return { error };
};

// ─── Device session (anonymous membership) ───────────────────────────────────
//
// Every install gets a stable device id and a Supabase *anonymous* user.
// The persisted auth session IS the device token: it lives in AsyncStorage,
// auto-refreshes, and gives us a real `auth.uid()` so all per-user RLS tables
// work without forcing the user to sign up. On app open we reuse the session
// if it exists, otherwise we create one and stamp the device id onto the
// profile so server data can always be matched back to this device.

const DEVICE_ID_KEY = 'device_id';

// RFC4122-v4-shaped fallback id (no crypto dependency).
const generateFallbackId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

/**
 * Get a stable, device-specific id. Prefers the OS vendor id
 * (Android ID / iOS idForVendor), persisted in AsyncStorage. Falls back to a
 * generated UUID when the OS id is unavailable. Cached after first call.
 *
 * @returns {Promise<string>}
 */
export const getDeviceId = async () => {
  try {
    const cached = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (cached) return cached;
  } catch {}

  let id = null;
  try {
    if (Platform.OS === 'android') {
      id = Application.getAndroidId?.() ?? null;
    } else if (Platform.OS === 'ios') {
      id = await Application.getIosIdForVendorAsync?.();
    }
  } catch {}
  if (!id) id = generateFallbackId();

  try { await AsyncStorage.setItem(DEVICE_ID_KEY, id); } catch {}
  return id;
};

/**
 * Ensure there is an active membership tied to this device.
 *
 * - If a session already exists (returning user), reuse it — no network sign-in.
 *   If its account no longer exists on the server, drop it and start a new one.
 * - Otherwise create an anonymous Supabase user (the "device token") and write
 *   the device id onto the profile so data is matchable.
 *
 * Call this before reading the catalogue or per-user data. Concurrent calls
 * share one attempt, so a device never opens two accounts.
 * Returns the user, or null when Supabase isn't configured / sign-in failed.
 *
 * Requires "Anonymous sign-ins" to be enabled in the Supabase project
 * (Authentication → Providers → Anonymous).
 *
 * @returns {Promise<import('@supabase/supabase-js').User|null>}
 */
export const ensureDeviceSession = () => {
  if (!SUPABASE_LIVE) return Promise.resolve(null);
  if (!_deviceSessionPromise) {
    _deviceSessionPromise = openDeviceSession().finally(() => { _deviceSessionPromise = null; });
  }
  return _deviceSessionPromise;
};

let _deviceSessionPromise = null;

const openDeviceSession = async () => {
  try {
    // Reuse the persisted session — this is the device token.
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    // Token expired and the server can't be reached: keep the account. Signing
    // in again here would replace it with a new one.
    if (sessionError?.name === 'AuthRetryableFetchError') {
      const storedUser = await getStoredUser();
      _cachedDeviceUserId = storedUser?.id ?? null;
      return storedUser;
    }
    if (session?.user) {
      const { error: userError } = await supabase.auth.getUser();
      if (userError?.code !== 'user_not_found') {
        _cachedDeviceUserId = session.user.id;
        return session.user;
      }
      await supabase.auth.signOut({ scope: 'local' });
    }

    // No session yet → create an anonymous membership for this device.
    await setAsidePreviousAccount();
    const deviceId = await getDeviceId();
    const { data, error } = await supabase.auth.signInAnonymously({
      options: { data: { device_id: deviceId } },
    });
    if (error) {
      console.warn('[supabase] ensureDeviceSession signInAnonymously:', error.message);
      return null;
    }

    const user = data?.user ?? null;
    if (user) {
      _cachedDeviceUserId = user.id;
      // Stamp device id so server data can always be matched to this device.
      await upsertProfile(user.id, { device_id: deviceId });
    }
    return user;
  } catch (e) {
    console.warn('[supabase] ensureDeviceSession exception:', e?.message);
    return null;
  }
};

// Set by ensureDeviceSession once the device's (anonymous) auth session is
// known. Lets plain utility modules (e.g. share.js) tag a link with the
// current user's id without threading auth state through every call site.
let _cachedDeviceUserId = null;
export const getCachedDeviceUserId = () => _cachedDeviceUserId;
/** After signing in to another account (accountLink.js). */
export const rememberDeviceUser = (user) => { _cachedDeviceUserId = user?.id ?? null; };

/**
 * Claims a referral: the invited (current) user reports the referrer's id
 * from a share link they opened. Server-side (see `claim_referral` RPC)
 * validates the referrer isn't the same user, that this user hasn't already
 * claimed a referral, and grants both accounts a `premium_bonus_until`
 * extension — never trust a client-computed bonus for this.
 *
 * @returns {Promise<{ claimed: boolean, premiumBonusUntil: string|null }>}
 */
export const claimReferral = async ({ referrerId, storyId = null, lang = null }) => {
  if (!SUPABASE_LIVE || !referrerId) return { claimed: false, premiumBonusUntil: null };
  try {
    // Attribution detail only: an unknown story must not cost the user the bonus.
    const storyUid = storyId != null ? await toStoryUid(storyId).catch(() => null) : null;
    const { data, error } = await supabase.rpc('claim_referral', {
      p_referrer_id: referrerId,
      p_story_id: storyUid,
      p_lang: lang,
    });
    if (error) {
      console.warn('[supabase] claimReferral:', error.message);
      return { claimed: false, premiumBonusUntil: null };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      claimed: !!row?.claimed,
      premiumBonusUntil: row?.premium_bonus_until ?? null,
    };
  } catch (e) {
    console.warn('[supabase] claimReferral exception:', e?.message);
    return { claimed: false, premiumBonusUntil: null };
  }
};

/**
 * Upgrade the current anonymous (device) membership to a permanent account by
 * attaching an email + password. The user id — and therefore all synced data —
 * is preserved. Call this when an anonymous user decides to register.
 *
 * @returns {Promise<{ user: object|null, error: any }>}
 */
export const linkEmailToDeviceAccount = async (email, password) => {
  if (!SUPABASE_LIVE) return { user: null, error: new Error('Supabase not configured') };
  const { data, error } = await supabase.auth.updateUser({ email, password });
  return { user: data?.user ?? null, error };
};

// ─── Profiles ────────────────────────────────────────────────────────────────

/**
 * Fetch the profile row for a given user ID.
 * Returns null if not found or not live.
 */
export const getProfile = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) console.error('[supabase] getProfile:', error.message);
  return data ?? null;
};

/**
 * Upsert profile data (display_name, lang, is_premium, etc.).
 * Creates the row if it doesn't exist yet.
 */
export const upsertProfile = async (userId, updates) => {
  if (!SUPABASE_LIVE || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...updates, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) console.error('[supabase] upsertProfile:', error.message);
  return data ?? null;
};

// ─── Push tokens ─────────────────────────────────────────────────────────────

/**
 * Save or update an Expo push token for the current user.
 * Call this after getting the token via registerForPushNotifications().
 *
 * @param {string} userId  — auth user ID (or null for anonymous)
 * @param {string} token   — Expo push token (ExponentPushToken[...])
 * @param {string} platform — 'ios' | 'android'
 */
export const upsertPushToken = async (userId, token, platform) => {
  if (!SUPABASE_LIVE || !token) return;
  const { error } = await supabase
    .from('push_tokens')
    .upsert(
      {
        token,
        user_id:    userId ?? null,
        platform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'token' }   // token is unique — update on collision
    );
  if (error) console.error('[supabase] upsertPushToken:', error.message);
};

/**
 * Remove a push token (e.g. when user logs out and should stop receiving pushes).
 */
export const removePushToken = async (token) => {
  if (!SUPABASE_LIVE || !token) return;
  const { error } = await supabase
    .from('push_tokens')
    .delete()
    .eq('token', token);
  if (error) console.error('[supabase] removePushToken:', error.message);
};

// ─── User data (reads / likes / categories / streaks / favorites / etc.) ─────
//
// Server-side mirror of src/db/db.js + UserDataContext.js's AsyncStorage
// state — see ToServerTasks.md. All of these are per-user, RLS-protected
// tables (auth.uid() = user_id), so every call here is scoped to `userId`
// and will simply return nothing / fail silently if `userId` doesn't match
// the caller's session. Story ids are integers in the app and UUIDs on the
// server; the helpers below convert them (see storyUid.js).

/**
 * Every row of a per-user table; the API returns at most 1000 per request.
 * Unlike the best-effort helpers below it throws on error.
 */
export const selectAllRows = async (table, columns, userId, orderBy) => {
  const PAGE = 1000;
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select(columns).eq('user_id', userId);
    for (const column of orderBy) query = query.order(column, { ascending: true });
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
};

// Best-effort like the helpers themselves: null means "skip this write".
const storyUidOrNull = async (storyId) => {
  try {
    return await toStoryUid(storyId);
  } catch (e) {
    console.warn('[supabase] story id map unavailable:', e?.message);
    return null;
  }
};

const localStoryIds = async (rows) => {
  const ids = await Promise.all((rows ?? []).map((r) => toLocalStoryId(r.story_id)));
  return ids.filter(Boolean);
};

// ── Reads / stats ──

/**
 * Upsert today's (or a given date's) read for a story — mirrors db.js's
 * `INSERT OR REPLACE` semantics (one row per user+story, last read date wins).
 */
export const recordReadOnServer = async (userId, storyId, dateStr = null) => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const read_at = dateStr || localToday();
  const { error } = await supabase
    .from('user_reads')
    .upsert({ user_id: userId, story_id, read_at }, { onConflict: 'user_id,story_id' });
  if (error) console.error('[supabase] recordReadOnServer:', error.message);
};

/**
 * Single round-trip stats snapshot (total reads, today's reads, streak,
 * longest streak, reads-per-category, read-counts-by-story) computed by the
 * `get_user_stats` RPC — the server is the single source of truth, matching
 * db.js's getTotalReads/getStreak/getLongestStreak/getReadsPerCategory/
 * getReadCountsByStory/getTodayReadsCount combined.
 *
 * Returns null on failure/offline so callers fall back to local SQLite stats.
 */
export const getUserStatsFromServer = async () => {
  if (!SUPABASE_LIVE) return null;
  try {
    const { data, error } = await supabase.rpc('get_user_stats');
    if (error) {
      console.warn('[supabase] getUserStatsFromServer:', error.message);
      return null;
    }
    if (!data) return null;
    const counts = {};
    for (const [uid, count] of Object.entries(data.read_counts_by_story ?? {})) {
      const storyId = await toLocalStoryId(uid);
      if (storyId) counts[storyId] = count;
    }
    return { ...data, read_counts_by_story: counts };
  } catch (e) {
    console.warn('[supabase] getUserStatsFromServer exception:', e.message);
    return null;
  }
};

/** Wipes all reads + likes for a user (mirrors db.js#clearUserReads). */
export const clearUserReadsOnServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return;
  const [{ error: readsError }, { error: likesError }] = await Promise.all([
    supabase.from('user_reads').delete().eq('user_id', userId),
    supabase.from('user_likes').delete().eq('user_id', userId),
  ]);
  if (readsError) console.error('[supabase] clearUserReadsOnServer (reads):', readsError.message);
  if (likesError) console.error('[supabase] clearUserReadsOnServer (likes):', likesError.message);
};

// ── Likes ──

export const setLikeOnServer = async (userId, storyId, liked = true) => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const { error } = await supabase
    .from('user_likes')
    .upsert(
      { user_id: userId, story_id, liked, liked_at: new Date().toISOString() },
      { onConflict: 'user_id,story_id' }
    );
  if (error) console.error('[supabase] setLikeOnServer:', error.message);
};

export const getLikedStoryIdsFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_likes')
    .select('story_id')
    .eq('user_id', userId)
    .eq('liked', true);
  if (error) {
    console.error('[supabase] getLikedStoryIdsFromServer:', error.message);
    return [];
  }
  return localStoryIds(data);
};

// ── Selected categories (onboarding) ──

export const getSelectedCategoriesFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_selected_categories')
    .select('category_id')
    .eq('user_id', userId)
    .order('category_id', { ascending: true });
  if (error) {
    console.error('[supabase] getSelectedCategoriesFromServer:', error.message);
    return [];
  }
  return (data ?? []).map((r) => r.category_id);
};

/** Replaces the full selected-categories set (delete + re-insert, like db.js#setSelectedCategories). */
export const setSelectedCategoriesOnServer = async (userId, categoryIds = []) => {
  if (!SUPABASE_LIVE || !userId) return;
  const { error: deleteError } = await supabase
    .from('user_selected_categories')
    .delete()
    .eq('user_id', userId);
  if (deleteError) {
    console.error('[supabase] setSelectedCategoriesOnServer (delete):', deleteError.message);
    return;
  }
  const rows = [...new Set(categoryIds)].map((category_id) => ({ user_id: userId, category_id }));
  if (rows.length === 0) return;
  const { error: insertError } = await supabase.from('user_selected_categories').insert(rows);
  if (insertError) console.error('[supabase] setSelectedCategoriesOnServer (insert):', insertError.message);
};

// ── Streak freezes ──

export const recordStreakFreezeOnServer = async (userId, dateStr = null) => {
  if (!SUPABASE_LIVE || !userId) return;
  const freeze_date = dateStr || localToday();
  const { error } = await supabase
    .from('user_streak_freezes')
    .upsert({ user_id: userId, freeze_date }, { onConflict: 'user_id,freeze_date', ignoreDuplicates: true });
  if (error) console.error('[supabase] recordStreakFreezeOnServer:', error.message);
};

export const getStreakFreezesFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_streak_freezes')
    .select('freeze_date, used_at')
    .eq('user_id', userId)
    .order('freeze_date', { ascending: false });
  if (error) {
    console.error('[supabase] getStreakFreezesFromServer:', error.message);
    return [];
  }
  return (data ?? []).map((r) => ({ day: r.freeze_date, usedAt: r.used_at }));
};

export const clearStreakFreezesOnServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return;
  const { error } = await supabase.from('user_streak_freezes').delete().eq('user_id', userId);
  if (error) console.error('[supabase] clearStreakFreezesOnServer:', error.message);
};

// ── Favorites ──

export const getFavoritesFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_favorites')
    .select('story_id')
    .eq('user_id', userId);
  if (error) {
    console.error('[supabase] getFavoritesFromServer:', error.message);
    return [];
  }
  return localStoryIds(data);
};

export const addFavoriteOnServer = async (userId, storyId) => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const { error } = await supabase
    .from('user_favorites')
    .upsert({ user_id: userId, story_id }, { onConflict: 'user_id,story_id', ignoreDuplicates: true });
  if (error) console.error('[supabase] addFavoriteOnServer:', error.message);
};

export const removeFavoriteOnServer = async (userId, storyId) => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const { error } = await supabase
    .from('user_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('story_id', story_id);
  if (error) console.error('[supabase] removeFavoriteOnServer:', error.message);
};

// ── Favorite collections (e.g. "saved_for_later") ──

export const getCollectionsFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return {};
  const { data, error } = await supabase
    .from('user_collections')
    .select('collection_id, story_id')
    .eq('user_id', userId);
  if (error) {
    console.error('[supabase] getCollectionsFromServer:', error.message);
    return {};
  }
  const map = {};
  for (const row of data ?? []) {
    const storyId = await toLocalStoryId(row.story_id);
    if (!storyId) continue;
    const key = row.collection_id;
    if (!map[key]) map[key] = [];
    map[key].push(storyId);
  }
  return map;
};

export const addToCollectionOnServer = async (userId, storyId, collectionId = 'saved_for_later') => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const { error } = await supabase
    .from('user_collections')
    .upsert(
      { user_id: userId, collection_id: collectionId, story_id },
      { onConflict: 'user_id,collection_id,story_id', ignoreDuplicates: true }
    );
  if (error) console.error('[supabase] addToCollectionOnServer:', error.message);
};

export const removeFromCollectionOnServer = async (userId, storyId, collectionId = 'saved_for_later') => {
  if (!SUPABASE_LIVE || !userId || storyId == null) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  const { error } = await supabase
    .from('user_collections')
    .delete()
    .eq('user_id', userId)
    .eq('collection_id', collectionId)
    .eq('story_id', story_id);
  if (error) console.error('[supabase] removeFromCollectionOnServer:', error.message);
};

// ── Variant usage ("Sohbette kullan" copy/share/mark-used) ──
//
// Writes go through the `record_variant_usage` RPC (not a direct table
// insert) — it's a SECURITY DEFINER function that enforces the free-tier
// daily quota for 'mark_used' server-side, so a modified client can't bypass
// the AsyncStorage-only limit that used to be the only gate. See
// supabase/schema.sql "Variant usage quota enforcement" for the quota logic.
//
// Throws with `error.message === 'quota_exceeded'` when the free daily limit
// is hit — callers should catch that specifically and show the paywall.

export const recordVariantUsageOnServer = async ({
  storyId,
  storyTitle,
  storyCategory,
  variantType,
  variantId,
  variantKey,
  action,
  feedbackRating = null,
}) => {
  if (!SUPABASE_LIVE) return { error: null, skipped: true };
  const storyUid = storyId != null ? await storyUidOrNull(storyId) : null;
  const { data, error, status } = await supabase.rpc('record_variant_usage', {
    p_story_id: storyUid,
    p_story_title: storyTitle ?? null,
    p_story_category: storyCategory ?? null,
    p_variant_type: variantType ?? null,
    p_variant_id: variantId ?? null,
    p_variant_key: variantKey ?? null,
    p_action: action,
    p_feedback_rating: feedbackRating,
  });
  if (error) {
    if (error.message !== 'quota_exceeded') {
      console.warn('[supabase] recordVariantUsageOnServer:', error.message);
    }
    return { error: Object.assign(error, { status }), id: null };
  }
  return { error: null, id: data };
};

/**
 * Deletes a specific variant-usage log row (used when a "mark used" is
 * undone client-side). Unlike inserts, deletes still go through normal
 * table RLS (auth.uid() = user_id) — no RPC needed since there's no quota
 * concern on delete.
 */
export const removeVariantUsageOnServer = async (userId, { storyId, variantId, variantKey = null }) => {
  if (!SUPABASE_LIVE || !userId) return;
  const story_id = await storyUidOrNull(storyId);
  if (!story_id) return;
  let query = supabase
    .from('user_variant_usage')
    .delete()
    .eq('user_id', userId)
    .eq('story_id', story_id)
    .eq('action', 'mark_used');
  query = variantKey ? query.eq('variant_key', variantKey) : query.eq('variant_id', variantId);
  const { error } = await query;
  if (error) console.error('[supabase] removeVariantUsageOnServer:', error.message);
};

export const getVariantUsageFromServer = async (userId, limit = 2000) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_variant_usage')
    .select('story_id, story_title, story_category, variant_type, variant_id, variant_key, action, feedback_rating, used_at')
    .eq('user_id', userId)
    .order('used_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('[supabase] getVariantUsageFromServer:', error.message);
    return [];
  }
  return Promise.all((data ?? []).map(async (r) => ({
    storyId: await toLocalStoryId(r.story_id),
    storyTitle: r.story_title,
    storyCategory: r.story_category,
    variantType: r.variant_type,
    variantId: r.variant_id,
    variantKey: r.variant_key,
    action: r.action,
    feedbackRating: r.feedback_rating,
    usedAt: r.used_at,
  })));
};

// ── Badges (seen state) ──

export const getSeenBadgeIdsFromServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return [];
  const { data, error } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId);
  if (error) {
    console.error('[supabase] getSeenBadgeIdsFromServer:', error.message);
    return [];
  }
  return (data ?? []).map((r) => r.badge_id);
};

export const markBadgesSeenOnServer = async (userId, badgeIds = []) => {
  if (!SUPABASE_LIVE || !userId || !badgeIds.length) return;
  const rows = [...new Set(badgeIds)].map((badge_id) => ({ user_id: userId, badge_id }));
  const { error } = await supabase
    .from('user_badges')
    .upsert(rows, { onConflict: 'user_id,badge_id', ignoreDuplicates: true });
  if (error) console.error('[supabase] markBadgesSeenOnServer:', error.message);
};

/**
 * Permanently deletes the device's (anonymous) account and all server data via
 * the `delete_my_account` RPC, then drops the local session.
 * @returns {Promise<boolean>} true when nothing is left on the server.
 */
export const deleteAccountOnServer = async () => {
  if (!SUPABASE_LIVE) return true;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return true; // no server account to delete
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      console.error('[supabase] deleteAccountOnServer:', error.message);
      return false;
    }
    _cachedDeviceUserId = null;
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    await forgetPreviousAccount();
    return true;
  } catch (e) {
    console.error('[supabase] deleteAccountOnServer exception:', e?.message);
    return false;
  }
};

/**
 * Full reset — mirrors UserDataContext#clearUserData (debug / logout / data
 * reset). Wipes every per-user table plus the profile fields that used to
 * live only in AsyncStorage. Best-effort: logs but doesn't throw, since this
 * runs alongside a local reset that must succeed regardless of server state.
 */
export const resetUserDataOnServer = async (userId) => {
  if (!SUPABASE_LIVE || !userId) return;
  const deletes = [
    supabase.from('user_reads').delete().eq('user_id', userId),
    supabase.from('user_likes').delete().eq('user_id', userId),
    supabase.from('user_selected_categories').delete().eq('user_id', userId),
    supabase.from('user_streak_freezes').delete().eq('user_id', userId),
    supabase.from('user_favorites').delete().eq('user_id', userId),
    supabase.from('user_collections').delete().eq('user_id', userId),
    supabase.from('user_variant_usage').delete().eq('user_id', userId),
    supabase.from('user_badges').delete().eq('user_id', userId),
    supabase.from('user_career_events').delete().eq('user_id', userId),
    supabase.from('user_career_state').delete().eq('user_id', userId),
    supabase.from('user_career_nodes').delete().eq('user_id', userId),
  ];
  const results = await Promise.allSettled(deletes);
  results.forEach((r) => {
    if (r.status === 'rejected') console.error('[supabase] resetUserDataOnServer:', r.reason);
    else if (r.value?.error) console.error('[supabase] resetUserDataOnServer:', r.value.error.message);
  });
  await upsertProfile(userId, {
    onboarded: false,
    preferences: {},
    streak_freeze_credits: 0,
    share_count: 0,
  });
};

// ── Career Path (server snapshot) ──────────────────────────────────────────
// Returns null on an unavailable network/configuration so callers can retain
// their local SQLite projection without treating an offline session as empty.
export const getCareerSnapshotFromServer = async () => {
  if (!SUPABASE_LIVE) return null;
  try {
    const user = await ensureDeviceSession();
    if (!user) return null;
    const [eventRows, stateResult, nodesResult, legacyBadgesResult] = await Promise.all([
      selectAllRows('user_career_events', '*', user.id, ['occurred_at', 'event_id']),
      supabase.from('user_career_state').select('*').maybeSingle(),
      supabase.from('user_career_nodes').select('*').order('earned_at', { ascending: true }),
      supabase.from('user_legacy_badges').select('badge_id').order('badge_id', { ascending: true }),
    ]);
    const error = stateResult.error || nodesResult.error || legacyBadgesResult.error;
    if (error) {
      console.warn('[supabase] getCareerSnapshotFromServer:', error.message);
      return null;
    }
    const events = (await Promise.all(eventRows.map(async (row) => ({
      eventId: row.event_id, creditKey: row.credit_key, creditType: row.credit_type,
      eventSubtype: row.event_subtype, storyId: await toLocalStoryId(row.story_id), categoryId: row.category_id,
      completionMethod: row.completion_method, occurredAt: row.occurred_at,
      localDay: row.local_day, timezoneOffsetMinutes: row.timezone_offset_minutes,
      ruleVersion: row.rule_version, metadata: row.metadata_json,
    })))).filter((event) => event.storyId);
    const nodes = (nodesResult.data || []).map((row) => ({
      nodeId: row.node_id, pathId: row.path_id, ruleVersion: row.rule_version,
      earnedAt: row.earned_at, seenAt: row.seen_at, awardSource: row.award_source,
      requirementsSnapshot: row.requirements_snapshot_json,
    }));
    return { events, state: stateResult.data || null, nodes, legacyBadgeIds: (legacyBadgesResult.data || []).map((row) => String(row.badge_id)).filter(Boolean) };
  } catch (error) {
    console.warn('[supabase] getCareerSnapshotFromServer exception:', error?.message);
    return null;
  }
};

// ─── Content catalogue ───────────────────────────────────────────────────────
// Stories, books and categories are synced from Supabase into the local SQLite
// DB by src/services/contentSync.js; screens keep reading SQLite.
