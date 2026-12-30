// storyUid — maps between the integer story ids used inside the app (SQLite,
// AsyncStorage, audio file names) and the UUID story ids used by Supabase.
//
// The map comes from the server (stories.id ↔ stories.local_id), is stored in
// the local stories.uid column, and is loaded once per app run. Only code that
// talks to Supabase needs it; screens keep using the integer id.
//
// db and supabase are required lazily: supabase.js imports this module.
const PAGE = 1000;

let uidById = null;
let idByUid = null;
let loading = null;
let syncing = null;

const setMaps = (rows) => {
  uidById = new Map(rows.map((r) => [String(r.id), r.uid]));
  idByUid = new Map(rows.map((r) => [r.uid, String(r.id)]));
};

/**
 * Downloads the id map, stores it on the local stories and refreshes the maps.
 * Throws on error. Concurrent calls share one run (one SQLite transaction).
 */
export const syncStoryUids = () => {
  if (!syncing) syncing = runSync().finally(() => { syncing = null; });
  return syncing;
};

const runSync = async () => {
  const { supabase } = require('./supabase');
  const { getDb, waitForDb } = require('../db/db');
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('stories')
      .select('id, local_id')
      .order('local_id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`stories: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  if (!rows.length) throw new Error('stories: empty catalogue');

  await waitForDb();
  const db = getDb();
  await db.withTransactionAsync(async () => {
    const statement = await db.prepareAsync('UPDATE stories SET uid = ? WHERE id = ?');
    try {
      for (const row of rows) await statement.executeAsync([row.id, row.local_id]);
    } finally {
      await statement.finalizeAsync();
    }
  });
  setMaps(rows.map((r) => ({ id: r.local_id, uid: r.id })));
};

/** Loads the map from SQLite, or from the server the first time. Throws when neither has it. */
export const ensureStoryUids = async () => {
  if (uidById) return;
  if (!loading) {
    loading = (async () => {
      const { getDb, waitForDb } = require('../db/db');
      await waitForDb();
      const rows = await getDb().getAllAsync('SELECT id, uid FROM stories WHERE uid IS NOT NULL');
      if (rows.length) setMaps(rows);
      else await syncStoryUids();
    })().finally(() => { loading = null; });
  }
  await loading;
};

/** Server UUID for a local story id, or null when the server doesn't have that story. */
export const toStoryUid = async (storyId) => {
  await ensureStoryUids();
  return uidById.get(String(storyId)) ?? null;
};

/** Local story id (string) for a server UUID, or null when unknown. */
export const toLocalStoryId = async (uid) => {
  await ensureStoryUids();
  return idByUid.get(uid) ?? null;
};
