/**
 * restoreFromServer.js — copies an account's server records into this phone.
 *
 * Runs at the start of migrateLocalToServer(), i.e. once per account and phone,
 * so that signing in to an existing account first brings its records here and
 * the upload that follows can't overwrite them with this phone's emptier data.
 *
 * Merge rules: lists are joined; for a story read on both sides the later day
 * wins; name, topics and preferences come from the account when it has them.
 * Throws on any error, so the caller retries the whole run.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, selectAllRows, getCareerSnapshotFromServer } from './supabase';
import { ensureStoryUids, toLocalStoryId } from './storyUid';
import { mergeServerRecords, setSelectedCategories } from '../db/db';
import {
  awardCareerNodes, getCareerState, getLegacyBadgeIds, markCareerNodeSeen,
  recordCareerEvent, replaceLegacyBadgeIds, upsertCareerState,
} from '../db/userDb';
import { getCareerNode } from '../constants/careerPath';
import { mergeCareerState } from '../utils/careerSync';

const USER_ID = 'default';
const listeners = new Set();

/** Calls back after server records were written to this phone's storage. */
export const onUserDataRestored = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const readJson = async (key, fallback) => {
  try {
    return JSON.parse(await AsyncStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value));
const union = (a, b) => [...new Set([...a, ...b].map(String))];

// Replaces the server story id; drops stories this app version doesn't have.
const withLocalIds = async (rows) => (await Promise.all(
  rows.map(async (row) => ({ ...row, storyId: await toLocalStoryId(row.story_id) }))
)).filter((row) => row.storyId);

const usageKey = (u) => [u.storyId, u.variantType, u.variantId, u.variantKey, u.action].join('|');

export const restoreFromServer = async (userId) => {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('display_name, onboarded, preferences, share_count, streak_freeze_credits')
    .eq('id', userId)
    .maybeSingle();
  if (profileError) throw new Error(`profiles: ${profileError.message}`);

  const [reads, likes, freezes, categories, favorites, collections, badges, usage, career] = await Promise.all([
    selectAllRows('user_reads', 'story_id, read_at', userId, ['story_id']),
    selectAllRows('user_likes', 'story_id, liked, liked_at', userId, ['story_id']),
    selectAllRows('user_streak_freezes', 'freeze_date, used_at', userId, ['freeze_date']),
    selectAllRows('user_selected_categories', 'category_id', userId, ['category_id']),
    selectAllRows('user_favorites', 'story_id', userId, ['story_id']),
    selectAllRows('user_collections', 'collection_id, story_id', userId, ['collection_id', 'story_id']),
    selectAllRows('user_badges', 'badge_id', userId, ['badge_id']),
    selectAllRows('user_variant_usage', 'id, story_id, story_title, story_category, variant_type, variant_id, variant_key, action, feedback_rating, used_at', userId, ['id']),
    getCareerSnapshotFromServer(),
  ]);
  if (!career) throw new Error('career records unavailable');

  const hasRecords = [reads, likes, freezes, categories, favorites, collections, badges, usage, career.events, career.nodes]
    .some((rows) => rows.length) || profile?.onboarded;
  if (!hasRecords) return false; // a new account: nothing to bring here

  await ensureStoryUids();

  // ── SQLite ──
  await mergeServerRecords({
    reads: (await withLocalIds(reads)).map((r) => [r.storyId, r.read_at]),
    likes: (await withLocalIds(likes)).map((r) => [r.storyId, r.liked ? 1 : 0, r.liked_at]),
    freezes: freezes.map((r) => [r.freeze_date, r.used_at]),
  }, USER_ID);
  if (categories.length) await setSelectedCategories(USER_ID, categories.map((r) => r.category_id));

  for (const event of career.events) await recordCareerEvent({ ...event, userId: USER_ID });
  const nodes = career.nodes.filter((node) => getCareerNode(node.nodeId));
  await awardCareerNodes(USER_ID, nodes);
  for (const node of nodes) if (node.seenAt) await markCareerNodeSeen(USER_ID, node.nodeId);
  if (career.state) await upsertCareerState(USER_ID, mergeCareerState(await getCareerState(USER_ID), career.state));
  await replaceLegacyBadgeIds(USER_ID, union(await getLegacyBadgeIds(USER_ID), career.legacyBadgeIds));

  // ── AsyncStorage ──
  await writeJson('@albor_favorites', union(
    await readJson('@albor_favorites', []), (await withLocalIds(favorites)).map((r) => r.storyId),
  ));

  const mergedCollections = await readJson('@albor_favorite_collections', {});
  for (const { collection_id: id, storyId } of await withLocalIds(collections)) {
    mergedCollections[id] = union(mergedCollections[id] || [], [storyId]);
  }
  await writeJson('@albor_favorite_collections', mergedCollections);

  await writeJson('@albor_seen_earned_badges', union(
    await readJson('@albor_seen_earned_badges', []), badges.map((r) => r.badge_id),
  ));

  const localUsage = await readJson('@albor_variant_usage', []);
  const known = new Set(localUsage.map(usageKey));
  const restoredUsage = (await withLocalIds(usage)).map((r) => ({
    storyId: r.storyId, storyTitle: r.story_title || '', storyCategory: r.story_category,
    variantType: r.variant_type, variantId: r.variant_id, variantKey: r.variant_key,
    action: r.action, feedbackRating: r.feedback_rating, usedAt: r.used_at,
  })).filter((entry) => !known.has(usageKey(entry)));
  await writeJson('@albor_variant_usage', [...localUsage, ...restoredUsage]
    .sort((a, b) => Date.parse(b.usedAt) - Date.parse(a.usedAt)).slice(0, 2000));

  if (profile) {
    if (profile.display_name) await writeJson('@albor_user_profile', { displayName: profile.display_name });
    if (profile.onboarded) await writeJson('@albor_onboarded', true);
    if (Object.keys(profile.preferences || {}).length) await writeJson('@albor_preferences', profile.preferences);
    for (const [key, value] of [
      ['@albor_share_count', profile.share_count],
      ['@albor_streak_freeze_credits', profile.streak_freeze_credits],
    ]) await writeJson(key, Math.max(Number(await readJson(key, 0)) || 0, Number(value) || 0));
  }

  return true;
};

export const notifyUserDataRestored = () => listeners.forEach((listener) => listener());
