/**
 * storyBody.js — fetches a story's text when the story is opened.
 *
 * Stories added or edited on the server reach the phone without their text
 * (contentSync.js). One story is fetched here, in one language, and kept in
 * SQLite, so it opens offline from then on.
 */
import { supabase, SUPABASE_LIVE, ensureDeviceSession } from './supabase';
import { getDb, waitForDb } from '../db/db';
import { toStoryUid } from './storyUid';

const TIMEOUT_MS = 12000;
// An older text is on the phone: don't keep the reader waiting for the new one.
const REFRESH_TIMEOUT_MS = 4000;

const fetchBody = async (db, storyId, lang) => {
  if (!(await ensureDeviceSession())) throw new Error('no session');
  const uid = await toStoryUid(storyId);
  if (!uid) throw new Error('story is not on the server');
  const { data, error } = await supabase
    .from('story_translations')
    .select('title, description, hook, content, one_minute_summary, stories(sources)')
    .eq('story_id', uid)
    .eq('lang_code', lang)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.content) throw new Error('no text on the server');

  await saveStoryBody(db, storyId, lang, data, data.stories?.sources);
};

/** Keeps a story's text on the phone, so it opens offline from then on. */
export const saveStoryBody = async (db, storyId, lang, data, sources) => {
  const values = [data.title, data.description, data.hook, data.content, data.one_minute_summary, storyId, lang];
  const { changes } = await db.runAsync(
    `UPDATE story_translations
     SET title = ?, description = ?, hook = ?, content = ?, one_minute_summary = ?, body_stale = 0
     WHERE story_id = ? AND lang_code = ?`,
    values
  );
  if (!changes) {
    await db.runAsync(
      `INSERT INTO story_translations (title, description, hook, content, one_minute_summary, story_id, lang_code)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      values
    );
  }
  await db.runAsync('UPDATE stories SET sources = ? WHERE id = ?', [sources ?? null, storyId]);
};

/**
 * Makes sure the text of a story is on the phone. Never throws.
 * @returns {Promise<boolean>} false when there is no text to show yet
 */
export const loadStoryBody = async (storyId, lang) => {
  let hasText = false;
  let timer;
  try {
    await waitForDb();
    const db = getDb();
    const row = await db.getFirstAsync(
      `SELECT COALESCE(content, '') != '' AS has_text, body_stale
       FROM story_translations WHERE story_id = ? AND lang_code = ?`,
      [storyId, lang]
    );
    hasText = Boolean(row?.has_text);
    if ((hasText && !row.body_stale) || !SUPABASE_LIVE) return hasText;

    await Promise.race([
      fetchBody(db, storyId, lang),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timed out')), hasText ? REFRESH_TIMEOUT_MS : TIMEOUT_MS);
      }),
    ]);
    return true;
  } catch (error) {
    console.warn(`[storyBody] story ${storyId} (${lang}) not fetched:`, error?.message);
    return hasText;
  } finally {
    clearTimeout(timer);
  }
};
