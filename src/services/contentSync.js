// contentSync — pulls new and changed stories from Supabase into the local
// SQLite DB, so a story added on the server reaches an installed app.
//
// Only what lists need is pulled (title, description, hook, conversation card),
// only for the active language. The story text is fetched when the story is
// opened (storyBody.js); story_translations.body_stale marks the texts that are
// still missing or outdated. Stories bundled with the app work offline as is.
//
// content_seed_versions on the server, written by scripts/supabase/import-content.mjs:
//   catalog     epoch seconds of the last upload; a sync runs only when it is newer
//   bundle      DB_VERSION of the last upload
//   bundle:<N>  epoch seconds at which DB_VERSION N was uploaded: an app with that
//               bundle needs only the stories whose updated_at is later
// Each language remembers the catalog version it was last synced to.
//
// Story ids are UUIDs on the server and integers here (stories.local_id).
import { supabase, SUPABASE_LIVE, ensureDeviceSession } from './supabase';
import { getDb, waitForDb, DB_VERSION } from '../db/db';
import { syncStoryUids, toLocalStoryId } from './storyUid';

const LOCAL_SEED_KEY = 'supabase_catalog';
const listKey = (lang) => `supabase_list_${lang}`;
const PAGE = 1000;
export const STORY_COLUMNS = [
  'local_id', 'book_no', 'version', 'current_read_minutes', 'possible_read_minutes',
  'target_word_count', 'target_word_tolerance', 'sensitive', 'quality',
  'viral_score', 'is_case', 'brand_tags',
];

const ORDER_BY = {
  agenda_path_translations: ['path_id', 'lang_code'],
  agenda_path_stories: ['path_id', 'story_id'],
};

const fetchAll = async (table, columns, filter = (query) => query) => {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let query = filter(supabase.from(table).select(columns));
    // The order must be unique, or rows can be skipped between pages.
    for (const column of ORDER_BY[table] || ['id']) query = query.order(column);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
};

const getRemoteVersions = async () => {
  const { data, error } = await supabase
    .from('content_seed_versions')
    .select('seed_key, version')
    .in('seed_key', ['catalog', 'bundle', `bundle:${DB_VERSION}`]);
  if (error) throw new Error(`content_seed_versions: ${error.message}`);
  const versionOf = (key) => Number(data?.find((row) => row.seed_key === key)?.version || 0);
  return {
    catalog: versionOf('catalog'),
    bundle: versionOf('bundle'),
    ownBundleAt: versionOf(`bundle:${DB_VERSION}`),
  };
};

const getLocalVersion = async (db, key) => {
  const row = await db.getFirstAsync(
    'SELECT version FROM content_seed_versions WHERE seed_key = ?',
    [key]
  );
  return Number(row?.version || 0);
};

const setLocalVersion = (db, key, version) => db.runAsync(
  'INSERT OR REPLACE INTO content_seed_versions (seed_key, version, applied_at) VALUES (?, ?, ?)',
  [key, version, new Date().toISOString()]
);

// Replaces the server's story UUID with the local id; rows of unknown stories are dropped.
const withLocalStoryIds = async (rows) => (await Promise.all(
  rows.map(async (row) => ({ ...row, story_id: await toLocalStoryId(row.story_id) }))
)).filter((row) => row.story_id != null).map((row) => ({ ...row, story_id: Number(row.story_id) }));

// INSERT OR REPLACE for tables whose rows are fully owned by the server.
const replaceRows = async (db, table, columns, rows) => {
  if (!rows.length) return;
  const quoted = columns.map((c) => `"${c}"`).join(', ');
  const statement = await db.prepareAsync(
    `INSERT OR REPLACE INTO ${table} (${quoted}) VALUES (${columns.map(() => '?').join(', ')})`
  );
  try {
    for (const row of rows) await statement.executeAsync(columns.map((c) => row[c] ?? null));
  } finally {
    await statement.finalizeAsync();
  }
};

// Agenda paths are optional: if any of their tables fails to load (e.g. not
// migrated yet), skip them and keep the local copies as they are.
export const fetchAgendaPaths = async () => {
  try {
    const [paths, translations, stories] = await Promise.all([
      fetchAll('agenda_paths', 'id, publish_month'),
      fetchAll('agenda_path_translations', 'path_id, lang_code, title, idea'),
      fetchAll('agenda_path_stories', 'path_id, story_id, position'),
    ]);
    return { paths, translations, stories };
  } catch (error) {
    console.warn('contentSync: agenda paths skipped:', error.message);
    return null;
  }
};

// Everything lists need for the stories changed after `since` (epoch seconds),
// in one language. RLS only exposes active stories.
export const fetchList = async (lang, since) => {
  const [
    mainCategories, subCategories, categories, categoryLabels, subcategories, books, stories,
  ] = await Promise.all([
    fetchAll('main_categories', 'id, name_tr, name_en, name_de, name_es'),
    fetchAll('sub_categories', 'id, main_category_id, name_tr, name_en, name_de, name_es'),
    fetchAll('categories', '*'), // `order` is a reserved word in PostgREST selects
    fetchAll('categories_translations', 'id, category_id, language, translation'),
    fetchAll('subcategories', 'id, categori_id, subcategory_name'),
    fetchAll(
      'books',
      `id, list_no, author, publish_year, category_id, sub_category_id,
       book_translations(id, book_id, lang_code, title, category_name)`,
      (query) => query.eq('book_translations.lang_code', lang)
    ),
    fetchAll(
      'stories',
      `id, ${STORY_COLUMNS.join(', ')},
       story_translations(title, description, hook),
       story_conversation_variants(thirty_sec, question)`,
      (query) => query
        .eq('story_translations.lang_code', lang)
        .eq('story_conversation_variants.lang_code', lang)
        .gt('updated_at', new Date(since * 1000).toISOString())
    ),
  ]);
  return { mainCategories, subCategories, categories, categoryLabels, subcategories, books, stories };
};

// Must run inside a transaction.
const applyList = async (db, lang, {
  mainCategories, subCategories, categories, categoryLabels, subcategories, books, stories,
}) => {
  await replaceRows(db, 'main_categories', ['id', 'name_tr', 'name_en', 'name_de', 'name_es'], mainCategories);
  await replaceRows(db, 'sub_categories', ['id', 'main_category_id', 'name_tr', 'name_en', 'name_de', 'name_es'], subCategories);
  await replaceRows(db, 'categories', ['id', 'category_name', 'order'], categories);
  await replaceRows(db, 'categories_translations', ['id', 'category_id', 'language', 'translation'], categoryLabels);
  await replaceRows(db, 'subcategories', ['id', 'categori_id', 'subcategory_name'], subcategories);
  await replaceRows(db, 'books', ['id', 'list_no', 'author', 'publish_year', 'category_id', 'sub_category_id'], books);
  await replaceRows(db, 'book_translations', ['id', 'book_id', 'lang_code', 'title', 'category_name'],
    books.flatMap((book) => book.book_translations));

  // Stories: keep device-only columns (sort_order, thirty_sec) on existing
  // rows; new rows get the next free sort_order (it has a UNIQUE index).
  const updates = STORY_COLUMNS.filter((c) => c !== 'local_id').map((c) => `${c} = excluded.${c}`);
  const upsertStory = await db.prepareAsync(`
    INSERT INTO stories (id, ${STORY_COLUMNS.slice(1).join(', ')}, uid, is_active, sort_order)
    VALUES (${STORY_COLUMNS.map(() => '?').join(', ')}, ?, 1, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM stories))
    ON CONFLICT(id) DO UPDATE SET ${updates.join(', ')}, uid = excluded.uid, is_active = 1
  `);
  // A text already on the phone stays readable until the new one is fetched.
  const updateTranslation = await db.prepareAsync(`
    UPDATE story_translations SET title = ?, description = ?, hook = ?, body_stale = 1
    WHERE story_id = ? AND lang_code = ?
  `);
  const insertTranslation = await db.prepareAsync(`
    INSERT INTO story_translations (title, description, hook, story_id, lang_code, body_stale)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  try {
    for (const s of stories) {
      await upsertStory.executeAsync([...STORY_COLUMNS.map((c) => s[c] ?? null), s.id]);
      for (const t of s.story_translations) {
        const values = [t.title, t.description, t.hook, s.local_id, lang];
        const { changes } = await updateTranslation.executeAsync(values);
        if (!changes) await insertTranslation.executeAsync(values);
      }
    }
  } finally {
    await upsertStory.finalizeAsync();
    await updateTranslation.finalizeAsync();
    await insertTranslation.finalizeAsync();
  }

  await replaceRows(db, 'story_conversation_variants',
    ['story_id', 'lang_code', 'thirty_sec', 'question'],
    stories.flatMap((s) => s.story_conversation_variants
      .map((variant) => ({ ...variant, story_id: s.local_id, lang_code: lang }))));
};

/**
 * @param {string} lang the active language
 * @returns {Promise<{ changed: boolean, stories?: number }>}
 */
export const syncContentFromSupabase = async (lang) => {
  if (!SUPABASE_LIVE) return { changed: false };
  await waitForDb();
  const db = getDb();
  if (!(await ensureDeviceSession())) throw new Error('no session');

  const remote = await getRemoteVersions();
  const isNewCatalog = remote.catalog > (await getLocalVersion(db, LOCAL_SEED_KEY));
  const listVersion = await getLocalVersion(db, listKey(lang));
  // An app newer than the last upload already has everything the server has.
  const isAheadOfServer = !listVersion && !remote.ownBundleAt && DB_VERSION > remote.bundle;
  const since = listVersion || remote.ownBundleAt;
  const list = remote.catalog > since && !isAheadOfServer ? await fetchList(lang, since) : null;
  if (!isNewCatalog && !list) return { changed: false };

  let agenda = null;
  let agendaStories = [];
  if (isNewCatalog) {
    // Throws on an empty catalogue: that almost certainly means a broken upload.
    await syncStoryUids();
    agenda = await fetchAgendaPaths();
    agendaStories = agenda ? await withLocalStoryIds(agenda.stories) : [];
  }

  await db.withTransactionAsync(async () => {
    if (list) await applyList(db, lang, list);

    // Agenda paths are fully owned by the server: a path deleted there goes here too.
    if (agenda) {
      await db.runAsync('DELETE FROM agenda_path_stories');
      await db.runAsync('DELETE FROM agenda_path_translations');
      await db.runAsync('DELETE FROM agenda_paths');
      await replaceRows(db, 'agenda_paths', ['id', 'publish_month'], agenda.paths);
      await replaceRows(db, 'agenda_path_translations', ['path_id', 'lang_code', 'title', 'idea'], agenda.translations);
      await replaceRows(db, 'agenda_path_stories', ['path_id', 'story_id', 'position'], agendaStories);
    }

    // Every story is visible: collection selection (profile) filters, not is_active.
    await db.runAsync('UPDATE stories SET is_active = 1');

    if (list) await setLocalVersion(db, listKey(lang), remote.catalog);
    await setLocalVersion(db, LOCAL_SEED_KEY, remote.catalog);
  });

  return { changed: true, stories: list ? list.stories.length : 0 };
};
