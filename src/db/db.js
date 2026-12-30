import * as SQLite from 'expo-sqlite'
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import { storyCaseFields } from '../utils/storyCaseFields';
import { localToday, longestStreakFromDays, shiftDay, streakFromDays } from '../utils/localDate';

const ONE_MINUTE_SUMMARY_SEED = require('../../assets/one-minute-summaries.json');

// Category labels in the bundled database may contain decorative leading
// emoji/symbols. Clean them at the data-access boundary so every screen gets
// a consistent label without changing category ids or lookup keys.
const cleanCategoryLabel = (value) => String(value || '')
  .replace(/^[^\p{L}\p{N}]+/u, '')
  .replace(/[^\p{L}\p{N}]+$/u, '')
  .trim();

const cleanStoryCategoryFields = (row) => ({
  ...row,
  cat: cleanCategoryLabel(row.cat),
  cat_display: cleanCategoryLabel(row.cat_display),
  parent_cat: cleanCategoryLabel(row.parent_cat),
  parent_cat_raw: cleanCategoryLabel(row.parent_cat_raw),
});

let dbInstance = null;
export const getDb = () => {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync('albor.db')
  }
  return dbInstance;
}

// Guard: prevent queries before tables exist
let _dbReady = false;
let _dbReadyResolve;
const _dbReadyPromise = new Promise(r => { _dbReadyResolve = r; });
export const waitForDb = () => _dbReadyPromise;
export const isDbReady = () => _dbReady;

let _dataReady = false;
let _dataReadyResolve;
const _dataReadyPromise = new Promise(r => { _dataReadyResolve = r; });
export const waitForData = () => _dataReadyPromise;

// ──────────────────────────────────────────────────────
//  DB VERSION - Bump this number to force a DB reset
//  on the next app launch. This replaces the old DB with
//  the fresh one from assets/albor.db; the reader's own
//  records (USER_TABLES) are carried over.
// ──────────────────────────────────────────────────────
export const DB_VERSION = 643; // 643: 5 yeni kitap (470-474), 50 hikâye (2911-2960), 4 dil, Opus56
// 642: 10 yeni kitap (460-469), 100 hikâye (2811-2910), 4 dil, Opus56
// 641: 10 yeni kitap (450-459), 100 hikâye (2711-2810), 4 dil, Opus56
// 640: 10 yeni kitap (440-449), 100 hikâye (2611-2710), 4 dil, Opus56
// 639: 10 yeni kitap (430-439), 100 hikâye (2511-2610), 4 dil, Opus56
// 638: 2421 Chrissie'nin yaşı (4 dil) ve Türkçe ders başlığı düzeltildi
// 637: Aşkın Celladı 2420, 2422, 2423, 2425 kitaba uygun yeniden yazıldı, 4 dil
// 636: Helium (2416-2504) EN, DE, ES çevirileri
// 635: The Noonday Demon (429), 6 hikâye (2505-2510), 4 dil, Opus56
// 634: Helium koleksiyonu, 15 kitap (414-428), 89 hikâye (2416-2504), yalnız Türkçe
// 633: 2411-2415 sohbet kartları yansıma sorusu oldu
// 632: 2411-2415 soru ve kart tekrarları düzeltildi
// 631: 2411-2415 kısaltıldı
// 630: Anne Frank'ın Hatıra Defteri (413), 5 hikâye (2411-2415), Opus56
// 629: içerik güncellemesi (albor.db)
// 628: Leicester City (2409), Michael Jordan (2410) vaka hikâyeleri
// 627: 7 vaka hikâyesi (2402-2408): Netflix, Nokia, Apollo 13, Churchill, Beatles, Disney, Toy Story 2
// 626: Kodak (2401) 1 dakikalık özet, 4 dil
// 625: vaka hikâyeleri - stories.is_case, brand_tags, sources (Kodak pilotu)
// 624: viral_score (İngilizce metinden puanlandı, tüm diller) - ana ekran sıralaması
const DB_VERSION_KEY = 'db_version';

const getVersionFilePath = () =>
  FileSystem.documentDirectory + 'SQLite/.db_version';

const readStoredVersion = async () => {
  try {
    const path = getVersionFilePath();
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return 0;
    const raw = await FileSystem.readAsStringAsync(path);
    return parseInt(raw, 10) || 0;
  } catch {
    return 0;
  }
};

const writeStoredVersion = async (v) => {
  await FileSystem.writeAsStringAsync(getVersionFilePath(), String(v));
};

// ──────────────────────────────────────────────────────
//  INIT DB
// ──────────────────────────────────────────────────────
// The reader's records kept next to the content. A new user_* table in this DB
// must be added here, or a DB_VERSION bump erases it.
const USER_TABLES = ['user_selected_categories', 'user_reads', 'user_earlier_reads', 'user_likes', 'user_streak_freezes'];
const OLD_DB_NAME = 'albor_old.db';

// Copies USER_TABLES as they are; the migrations in initDb then apply as usual.
// Safe to repeat. An unreadable old file is given up on, so the app still starts.
const carryOverUserTables = async (db) => {
  let oldDb;
  try {
    oldDb = SQLite.openDatabaseSync(OLD_DB_NAME);
    for (const table of USER_TABLES) {
      const definition = await oldDb.getFirstAsync(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
        [table]
      );
      if (!definition) continue;
      const rows = await oldDb.getAllAsync(`SELECT * FROM ${table}`);
      await db.execAsync(`DROP TABLE IF EXISTS ${table};`);
      await db.execAsync(definition.sql);
      if (!rows.length) continue;
      const columns = Object.keys(rows[0]);
      await db.withTransactionAsync(async () => {
        for (const row of rows) {
          await db.runAsync(
            `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
            columns.map((column) => row[column])
          );
        }
      });
    }
  } catch (error) {
    console.error('User records could not be carried over:', error);
  } finally {
    try { oldDb?.closeSync(); } catch (_) { /* ignore */ }
  }
};

const populateCategoryMappings = async (db) => {
  // Legacy category_mappings discarded. New schema uses categories, subcategories directly via the DB file.
};

const normalizeCategoryId = (value) => {
  if (value == null) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.trunc(num);
};

const resolveCategoryId = async (db, input) => {
  const normalized = normalizeCategoryId(input);
  if (normalized) return normalized;

  const key = String(input || '').trim();
  if (!key) return null;

  const row = await db.getFirstAsync(
    `SELECT c.id
     FROM categories c
     LEFT JOIN categories_translations ct ON ct.category_id = c.id
     WHERE c.category_name = ? OR ct.translation = ?
     ORDER BY CASE WHEN c.category_name = ? THEN 0 ELSE 1 END
     LIMIT 1`,
    [key, key, key]
  );

  return normalizeCategoryId(row?.id);
};

const resolveCategoryIds = async (db, list = []) => {
  if (!Array.isArray(list) || list.length === 0) return [];
  const resolved = [];
  for (const item of list) {
    const categoryId = await resolveCategoryId(db, item);
    if (categoryId) resolved.push(categoryId);
  }
  return [...new Set(resolved)];
};

const migrateSortOrder = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  const hasSortOrder = columns.some((c) => c.name === 'sort_order');
  if (hasSortOrder) return;

  await db.execAsync(`ALTER TABLE stories ADD COLUMN sort_order INTEGER;`);

  await db.runAsync(`
    WITH ranked AS (
      SELECT id, ROW_NUMBER() OVER (ORDER BY RANDOM()) AS rn
      FROM stories
    )
    UPDATE stories
    SET sort_order = (SELECT rn FROM ranked WHERE ranked.id = stories.id);
  `);

  await db.execAsync(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_stories_sort_order ON stories(sort_order);
  `);

  console.log('migrateSortOrder: sort_order column added and populated.');
};

const migrateThirtySecColumn = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  const hasThirtySec = columns.some((c) => c.name === 'thirty_sec');
  if (hasThirtySec) return;

  await db.execAsync(`ALTER TABLE stories ADD COLUMN thirty_sec TEXT;`);

  console.log('migrateThirtySecColumn: thirty_sec column added.');
};

const migrateOneMinuteSummaryContent = async (db) => {
  try {
    const columns = await db.getAllAsync(`PRAGMA table_info(story_translations)`);
    const hasSummary = columns.some((column) => column.name === 'one_minute_summary');
    if (!hasSummary) {
      await db.execAsync(`ALTER TABLE story_translations ADD COLUMN one_minute_summary TEXT;`);
    }

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS content_seed_versions (
        seed_key TEXT PRIMARY KEY,
        version INTEGER NOT NULL,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS agenda_paths (
        id TEXT PRIMARY KEY,
        publish_month TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS agenda_path_translations (
        path_id TEXT NOT NULL,
        lang_code TEXT NOT NULL,
        title TEXT,
        idea TEXT,
        PRIMARY KEY (path_id, lang_code)
      );
      CREATE TABLE IF NOT EXISTS agenda_path_stories (
        path_id TEXT NOT NULL,
        story_id INTEGER NOT NULL,
        position INTEGER NOT NULL,
        PRIMARY KEY (path_id, story_id)
      );
    `);

    const applied = await db.getFirstAsync(
      `SELECT version FROM content_seed_versions WHERE seed_key = 'one_minute_summaries'`
    );
    const seedVersion = Number(ONE_MINUTE_SUMMARY_SEED?.version || 0);
    if (Number(applied?.version || 0) >= seedVersion) return;

    await db.withTransactionAsync(async () => {
      const statement = await db.prepareAsync(`
        UPDATE story_translations
           SET one_minute_summary = ?
         WHERE story_id = ? AND lang_code = ?
      `);
      try {
        for (const [storyId, localized] of Object.entries(ONE_MINUTE_SUMMARY_SEED?.summaries || {})) {
          for (const [langCode, summary] of Object.entries(localized || {})) {
            await statement.executeAsync([summary, Number(storyId), langCode]);
          }
        }
      } finally {
        await statement.finalizeAsync();
      }

      await db.runAsync(`
        INSERT OR REPLACE INTO content_seed_versions (seed_key, version, applied_at)
        VALUES ('one_minute_summaries', ?, ?)
      `, [seedVersion, new Date().toISOString()]);
    });
  } catch (error) {
    console.error('migrateOneMinuteSummaryContent failed:', error);
    throw error;
  }
};

const migrateStoryVersion = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  const hasVersion = columns.some((c) => c.name === 'version');

  if (!hasVersion) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN version INTEGER DEFAULT 1;`);
  }

  await db.execAsync(`UPDATE stories SET version = 1 WHERE version IS NULL;`);
};

// Case stories: background-only flag and brand tags, plus the sources shown on
// the detail screen. Queries select these columns, so they must exist even on
// a bundled DB built before the case pipeline.
const migrateStoryCaseFields = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  const names = new Set(columns.map((column) => column.name));
  if (!names.has('is_case')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN is_case INTEGER NOT NULL DEFAULT 0;`);
  }
  if (!names.has('brand_tags')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN brand_tags TEXT;`);
  }
  if (!names.has('sources')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN sources TEXT;`);
  }
};

// is_active: all stories are active; the profile collection selection filters.
const migrateStoryActive = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  if (!columns.some((c) => c.name === 'is_active')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN is_active INTEGER DEFAULT 1;`);
  }
  await db.execAsync(`UPDATE stories SET is_active = 1 WHERE is_active IS NOT 1;`);
};

// uid: the story's UUID on Supabase, filled in by services/storyUid.js.
const migrateStoryUid = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  if (!columns.some((c) => c.name === 'uid')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN uid TEXT;`);
  }
};

// body_stale: the text on the phone is missing or older than the server's
// (services/contentSync.js); it is fetched when the story is opened.
const migrateBodyStale = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(story_translations)`);
  if (!columns.some((c) => c.name === 'body_stale')) {
    await db.execAsync(`ALTER TABLE story_translations ADD COLUMN body_stale INTEGER NOT NULL DEFAULT 0;`);
  }
};

const migrateStoryDuration = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(stories)`);
  const names = new Set(columns.map((column) => column.name));

  if (!names.has('current_read_minutes')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN current_read_minutes INTEGER DEFAULT 1;`);
  }
  if (!names.has('possible_read_minutes')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN possible_read_minutes INTEGER DEFAULT 1;`);
  }
  if (!names.has('target_word_count')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN target_word_count INTEGER DEFAULT 160;`);
  }
  if (!names.has('target_word_tolerance')) {
    await db.execAsync(`ALTER TABLE stories ADD COLUMN target_word_tolerance INTEGER DEFAULT 40;`);
  }

  await db.execAsync(`
    UPDATE stories
    SET current_read_minutes = COALESCE(current_read_minutes, 1),
        possible_read_minutes = COALESCE(possible_read_minutes, 1),
        target_word_count = COALESCE(target_word_count, 160),
        target_word_tolerance = COALESCE(target_word_tolerance, 40);
  `);
};

const ensureStoryConversationVariants = async (db) => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS story_conversation_variants (
      story_id INTEGER NOT NULL,
      lang_code TEXT NOT NULL,
      punchline TEXT,
      thirty_sec TEXT,
      question TEXT,
      key_contrast TEXT,
      PRIMARY KEY (story_id, lang_code),
      FOREIGN KEY (story_id) REFERENCES stories(id)
    );

    CREATE INDEX IF NOT EXISTS idx_story_conversation_variants_lang
      ON story_conversation_variants(lang_code);
  `);
};

const migrateUserSelectedCategoriesToIds = async (db) => {
  const columns = await db.getAllAsync(`PRAGMA table_info(user_selected_categories)`);
  const hasCategoryId = columns.some((c) => c.name === 'category_id');
  const hasLegacyCategory = columns.some((c) => c.name === 'category');

  if (hasCategoryId && !hasLegacyCategory) return;

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS user_selected_categories_new (
      user_id TEXT,
      category_id INTEGER,
      PRIMARY KEY(user_id, category_id),
      FOREIGN KEY(category_id) REFERENCES categories(id)
    );
  `);

  if (hasCategoryId) {
    await db.execAsync(`
      INSERT OR IGNORE INTO user_selected_categories_new (user_id, category_id)
      SELECT user_id, category_id
      FROM user_selected_categories
      WHERE category_id IS NOT NULL;
    `);
  }

  if (hasLegacyCategory) {
    await db.execAsync(`
      INSERT OR IGNORE INTO user_selected_categories_new (user_id, category_id)
      SELECT usc.user_id, c.id
      FROM user_selected_categories usc
      JOIN categories c ON c.category_name = usc.category
      WHERE usc.category IS NOT NULL;

      INSERT OR IGNORE INTO user_selected_categories_new (user_id, category_id)
      SELECT usc.user_id, ct.category_id
      FROM user_selected_categories usc
      JOIN categories_translations ct ON ct.translation = usc.category
      WHERE usc.category IS NOT NULL;
    `);
  }

  await db.execAsync(`
    DROP TABLE IF EXISTS user_selected_categories;
    ALTER TABLE user_selected_categories_new RENAME TO user_selected_categories;
  `);
};

export const initDb = async () => {
  try {
    const dbDir = FileSystem.documentDirectory + 'SQLite';
    const dbPath = dbDir + '/albor.db';
    const oldDbPath = dbDir + '/' + OLD_DB_NAME;

    // Ensure directory exists
    const dirInfo = await FileSystem.getInfoAsync(dbDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(dbDir, { intermediates: true });
    }

    // -- Force Reset Logic --
    // Compare stored version with current DB_VERSION.
    // If they differ the old DB file is set aside so the fresh copy from
    // assets takes its place. The version is written only after the reader's
    // records are in the new file, so an interrupted run starts over.
    const storedVersion = await readStoredVersion();
    const isReset = storedVersion < DB_VERSION;
    if (isReset) {
      console.log(
        'DB version mismatch (stored=' + storedVersion + ', current=' + DB_VERSION + '). ' +
        'Replacing the old DB...'
      );
      // Reading first lets SQLite finish a write that was cut off.
      try { getDb().getFirstSync('SELECT COUNT(*) FROM sqlite_master'); } catch (_) { /* ignore */ }
      try { dbInstance?.closeSync(); } catch (_) { /* ignore */ }
      dbInstance = null;
      // A file already set aside comes from an interrupted run: it holds the records.
      if ((await FileSystem.getInfoAsync(oldDbPath)).exists) {
        await FileSystem.deleteAsync(dbPath, { idempotent: true });
      } else if ((await FileSystem.getInfoAsync(dbPath)).exists) {
        await FileSystem.moveAsync({ from: dbPath, to: oldDbPath });
      }
    }

    // -- Copy from assets if DB does not exist --
    const copyAssetDb = async () => {
      console.log('Copying Admin DB from assets...');
      const asset = Asset.fromModule(require('../../assets/albor.db'));
      await asset.downloadAsync();
      console.log('Asset localUri:', asset.localUri, 'uri:', asset.uri);
      await FileSystem.copyAsync({
        from: asset.localUri || asset.uri,
        to: dbPath,
      });
      const copied = await FileSystem.getInfoAsync(dbPath);
      console.log('Admin DB copy complete. Size:', copied.size, 'bytes');
    };

    const dbInfo = await FileSystem.getInfoAsync(dbPath);
    if (!dbInfo.exists) {
      await copyAssetDb();
    }

    let db = getDb();

    // Verify the DB has the expected tables.
    // If stories table is missing, the DB file is corrupt/empty — re-copy.
    try {
      const check = await db.getFirstAsync(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='stories'"
      );
      if (!check) {
        console.warn('stories table NOT found — forcing re-copy of Admin DB...');
        try { db.closeSync(); } catch (_) {}
        dbInstance = null;
        await FileSystem.deleteAsync(dbPath, { idempotent: true });
        await copyAssetDb();
        db = getDb();
      } else {
        console.log('DB verification OK: stories table exists.');
      }
    } catch (verifyErr) {
      console.warn('DB verification query failed:', verifyErr, '— forcing re-copy...');
      try { db.closeSync(); } catch (_) {}
      dbInstance = null;
      await FileSystem.deleteAsync(dbPath, { idempotent: true });
      await copyAssetDb();
      db = getDb();
    }

    if (isReset) {
      await carryOverUserTables(db);
      await FileSystem.deleteAsync(oldDbPath, { idempotent: true });
      await writeStoredVersion(DB_VERSION);
    }

    // Ensure essential user-state tables exist (these are NOT in the Admin DB)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS user_selected_categories (
        user_id TEXT,
        category_id INTEGER,
        PRIMARY KEY(user_id, category_id),
        FOREIGN KEY(category_id) REFERENCES categories(id)
      );
      CREATE TABLE IF NOT EXISTS user_reads (
        user_id TEXT,
        story_id TEXT,
        read_at TEXT,
        PRIMARY KEY(user_id, story_id)
      );
      CREATE TABLE IF NOT EXISTS user_earlier_reads (
        user_id TEXT,
        story_id TEXT,
        read_at TEXT,
        PRIMARY KEY(user_id, story_id, read_at)
      );
      CREATE TABLE IF NOT EXISTS user_likes (
        user_id TEXT,
        story_id TEXT,
        liked INTEGER,
        liked_at TEXT,
        PRIMARY KEY(user_id, story_id)
      );
      CREATE TABLE IF NOT EXISTS user_streak_freezes (
        user_id TEXT,
        freeze_date TEXT,
        used_at TEXT,
        PRIMARY KEY(user_id, freeze_date)
      );
    `);

    await migrateUserSelectedCategoriesToIds(db);

    await migrateSortOrder(db);

    await migrateThirtySecColumn(db);

    await migrateOneMinuteSummaryContent(db);

    await migrateStoryVersion(db);

    await migrateStoryDuration(db);

    await migrateStoryActive(db);

    await migrateStoryCaseFields(db);

    await migrateStoryUid(db);

    await migrateBodyStale(db);

    await ensureStoryConversationVariants(db);

    await populateCategoryMappings(db);

  } catch (error) {
    console.error('Database initialization error:', error);
  } finally {
    _dbReady = true;
    if (_dbReadyResolve) _dbReadyResolve();
    // Since we use a pre-populated Admin DB (no JSON seeding),
    // data is ready as soon as the DB is initialised.
    _dataReady = true;
    if (_dataReadyResolve) _dataReadyResolve();
  }
}

// ──────────────────────────────────────────────────────
//  SEED DATA  (reads JSON files once -> populates DB)
// ──────────────────────────────────────────────────────

export const seedData = async () => {
  // Data is now marked ready inside initDb() itself,
  // but we still wait here so callers behave correctly.
  await waitForDb();
  console.log('Admin DB mode enabled. Skipping JSON seeding.');
}

// ──────────────────────────────────────────────────────
//  QUERY FUNCTIONS (language-aware)
// ──────────────────────────────────────────────────────

/**
 * Returns all stories with translations for the given language.
 * Joins with the books table using book_no vs list_no.
 * Falls back to Turkish ('tr') if target translation is missing.
 */
export const getStoriesForLang = async (lang = 'tr') => {
  await waitForData();
  const db = getDb();

  const rows = await db.getAllAsync(`
    SELECT
      s.id,
      COALESCE(s.version, 1) AS version,
      b.id AS source_book_id,
      s.book_no,
      b.author,
      COALESCE(s.is_case, 0) AS is_case,
      s.brand_tags,
      s.sources,
      b.publish_year AS publishDate,
      COALESCE(s.current_read_minutes, 1) AS min,
      s.viral_score,
      COALESCE(s.possible_read_minutes, 1) AS possible_read_minutes,
      COALESCE(s.target_word_count, 160) AS target_word_count,
      COALESCE(s.target_word_tolerance, 40) AS target_word_tolerance,
      sub.subcategory_name AS cat,
      sub.subcategory_name AS cat_display,
      c.id AS parent_cat_id,
      COALESCE(NULLIF(bt.title, ''),         bt_tr.title,         '') AS source_book,
      COALESCE(NULLIF(st.title, ''),         st_tr.title,         '') AS title,
      COALESCE(NULLIF(st.description, ''),   st_tr.description,   '') AS description,
      -- A text that has not been fetched yet stays empty instead of showing the Turkish one.
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.content ELSE st.content END, '') AS body,
      CASE WHEN st.id IS NOT NULL AND (st.body_stale = 1 OR COALESCE(st.content, '') = '') THEN 1 ELSE 0 END AS body_pending,
      COALESCE(NULLIF(st.hook, ''),          st_tr.hook,          '') AS hook,
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.one_minute_summary ELSE st.one_minute_summary END, '') AS one_minute_summary,
      COALESCE(NULLIF(s.thirty_sec, ''),     '')                  AS thirty_sec,
      COALESCE(NULLIF(scv.thirty_sec, ''),   scv_tr.thirty_sec,   '') AS conversation_thirty_sec,
      COALESCE(NULLIF(scv.question, ''),     scv_tr.question,     '') AS conversation_question,
      CASE WHEN NULLIF(scv.question, '') IS NOT NULL THEN 1 ELSE 0 END AS conversation_question_localized,
      COALESCE(ct.translation, ct_tr.translation, c.category_name, 'Tümü') AS parent_cat,
      c.category_name AS parent_cat_raw
    FROM stories s
    LEFT JOIN books b ON b.list_no = s.book_no
    -- Category Hierarchy
    LEFT JOIN subcategories sub ON sub.id = b.category_id
    LEFT JOIN categories c ON c.id = sub.categori_id
    LEFT JOIN categories_translations ct ON ct.category_id = c.id AND ct.language = ?
    LEFT JOIN categories_translations ct_tr ON ct_tr.category_id = c.id AND ct_tr.language = 'tr'
    -- Story Translations
    LEFT JOIN story_translations st    ON st.story_id = s.id AND st.lang_code = ?
    LEFT JOIN story_translations st_tr ON st_tr.story_id = s.id AND st_tr.lang_code = 'tr'
    LEFT JOIN story_conversation_variants scv    ON scv.story_id = s.id AND scv.lang_code = ?
    LEFT JOIN story_conversation_variants scv_tr ON scv_tr.story_id = s.id AND scv_tr.lang_code = 'tr'
    -- Book Translations
    LEFT JOIN book_translations bt    ON bt.book_id = b.id AND bt.lang_code = ?
    LEFT JOIN book_translations bt_tr ON bt_tr.book_id = b.id AND bt_tr.lang_code = 'tr'
    WHERE COALESCE(s.is_active, 1) = 1 AND (s.version != 'OH' OR ? = 'tr')
      -- A story pulled from the server exists only in the languages synced so far.
      AND COALESCE(st.title, '') != ''
    ORDER BY COALESCE(s.current_read_minutes, 1) DESC, s.id DESC
  `, [lang, lang, lang, lang, lang]);

  return rows.map(r => ({
    ...cleanStoryCategoryFields(r),
    ...storyCaseFields(r),
    story_id: String(r.id),
    title: r.title || '',
    body: r.body || '',
    body_pending: r.body_pending === 1,
    hook: r.hook || '',
    one_minute_summary: r.one_minute_summary || '',
    thirty_sec: r.thirty_sec || '',
  }));
};

export const getStoryByLang = async (storyId, lang = 'tr') => {
  await waitForData();
  const db = getDb();
  const r = await db.getFirstAsync(`
    SELECT
      s.id,
      COALESCE(s.version, 1) AS version,
      b.id AS source_book_id,
      s.book_no,
      b.author,
      COALESCE(s.is_case, 0) AS is_case,
      s.brand_tags,
      s.sources,
      b.publish_year AS publishDate,
      COALESCE(s.current_read_minutes, 1) AS min,
      COALESCE(s.possible_read_minutes, 1) AS possible_read_minutes,
      COALESCE(s.target_word_count, 160) AS target_word_count,
      COALESCE(s.target_word_tolerance, 40) AS target_word_tolerance,
      sub.subcategory_name AS cat,
      sub.subcategory_name AS cat_display,
      c.id AS parent_cat_id,
      COALESCE(NULLIF(bt.title, ''),         bt_tr.title,         '') AS source_book,
      COALESCE(NULLIF(st.title, ''),         st_tr.title,         '') AS title,
      COALESCE(NULLIF(st.description, ''),   st_tr.description,   '') AS description,
      -- A text that has not been fetched yet stays empty instead of showing the Turkish one.
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.content ELSE st.content END, '') AS body,
      CASE WHEN st.id IS NOT NULL AND (st.body_stale = 1 OR COALESCE(st.content, '') = '') THEN 1 ELSE 0 END AS body_pending,
      COALESCE(NULLIF(st.hook, ''),          st_tr.hook,          '') AS hook,
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.one_minute_summary ELSE st.one_minute_summary END, '') AS one_minute_summary,
      COALESCE(NULLIF(s.thirty_sec, ''),     '')                  AS thirty_sec,
      CASE WHEN NULLIF(st.title, '') IS NOT NULL THEN 1 ELSE 0 END AS title_localized,
      CASE WHEN NULLIF(st.description, '') IS NOT NULL THEN 1 ELSE 0 END AS description_localized,
      CASE WHEN NULLIF(st.hook, '') IS NOT NULL THEN 1 ELSE 0 END AS hook_localized,
      CASE WHEN NULLIF(st.content, '') IS NOT NULL THEN 1 ELSE 0 END AS body_localized,
      COALESCE(NULLIF(scv.thirty_sec, ''),   scv_tr.thirty_sec,   '') AS conversation_thirty_sec,
      COALESCE(NULLIF(scv.question, ''),     scv_tr.question,     '') AS conversation_question,
      CASE WHEN NULLIF(scv.question, '') IS NOT NULL THEN 1 ELSE 0 END AS conversation_question_localized,
      COALESCE(ct.translation, ct_tr.translation, c.category_name, 'Tümü') AS parent_cat,
      c.category_name AS parent_cat_raw
    FROM stories s
    LEFT JOIN books b ON b.list_no = s.book_no
    -- Category Hierarchy
    LEFT JOIN subcategories sub ON sub.id = b.category_id
    LEFT JOIN categories c ON c.id = sub.categori_id
    LEFT JOIN categories_translations ct ON ct.category_id = c.id AND ct.language = ?
    LEFT JOIN categories_translations ct_tr ON ct_tr.category_id = c.id AND ct_tr.language = 'tr'
    -- Story Translations
    LEFT JOIN story_translations st    ON st.story_id = s.id AND st.lang_code = ?
    LEFT JOIN story_translations st_tr ON st_tr.story_id = s.id AND st_tr.lang_code = 'tr'
    LEFT JOIN story_conversation_variants scv    ON scv.story_id = s.id AND scv.lang_code = ?
    LEFT JOIN story_conversation_variants scv_tr ON scv_tr.story_id = s.id AND scv_tr.lang_code = 'tr'
    -- Book Translations
    LEFT JOIN book_translations bt    ON bt.book_id = b.id AND bt.lang_code = ?
    LEFT JOIN book_translations bt_tr ON bt_tr.book_id = b.id AND bt_tr.lang_code = 'tr'
    WHERE s.id = ? AND (s.version != 'OH' OR ? = 'tr')
  `, [lang, lang, lang, lang, storyId, lang]);

  if (!r) return null;
  return {
    ...cleanStoryCategoryFields(r),
    ...storyCaseFields(r),
    story_id: String(r.id),
    title_localized: r.title_localized === 1,
    description_localized: r.description_localized === 1,
    hook_localized: r.hook_localized === 1,
    body_localized: r.body_localized === 1,
    title: r.title || '',
    body: r.body || '',
    body_pending: r.body_pending === 1,
    hook: r.hook || '',
    one_minute_summary: r.one_minute_summary || '',
    thirty_sec: r.thirty_sec || '',
  }
};

export const searchStoriesForLang = async (query, lang = 'tr', limit = 40) => {
  await waitForData();
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return [];

  const db = getDb();
  const likeQuery = `%${normalized}%`;
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(100, Number(limit))) : 40;

  const rows = await db.getAllAsync(`
    SELECT
      s.id,
      COALESCE(s.version, 1) AS version,
      b.id AS source_book_id,
      s.book_no,
      b.author,
      COALESCE(s.is_case, 0) AS is_case,
      s.brand_tags,
      s.sources,
      b.publish_year AS publishDate,
      COALESCE(s.current_read_minutes, 1) AS min,
      COALESCE(s.possible_read_minutes, 1) AS possible_read_minutes,
      COALESCE(s.target_word_count, 160) AS target_word_count,
      COALESCE(s.target_word_tolerance, 40) AS target_word_tolerance,
      sub.subcategory_name AS cat,
      sub.subcategory_name AS cat_display,
      c.id AS parent_cat_id,
      COALESCE(NULLIF(bt.title, ''),         bt_tr.title,         '') AS source_book,
      COALESCE(NULLIF(st.title, ''),         st_tr.title,         '') AS title,
      COALESCE(NULLIF(st.description, ''),   st_tr.description,   '') AS description,
      -- A text that has not been fetched yet stays empty instead of showing the Turkish one.
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.content ELSE st.content END, '') AS body,
      CASE WHEN st.id IS NOT NULL AND (st.body_stale = 1 OR COALESCE(st.content, '') = '') THEN 1 ELSE 0 END AS body_pending,
      COALESCE(NULLIF(st.hook, ''),          st_tr.hook,          '') AS hook,
      COALESCE(CASE WHEN st.id IS NULL THEN st_tr.one_minute_summary ELSE st.one_minute_summary END, '') AS one_minute_summary,
      COALESCE(NULLIF(s.thirty_sec, ''),     '')                  AS thirty_sec,
      COALESCE(NULLIF(scv.thirty_sec, ''),   scv_tr.thirty_sec,   '') AS conversation_thirty_sec,
      COALESCE(NULLIF(scv.question, ''),     scv_tr.question,     '') AS conversation_question,
      CASE WHEN NULLIF(scv.question, '') IS NOT NULL THEN 1 ELSE 0 END AS conversation_question_localized,
      COALESCE(ct.translation, ct_tr.translation, c.category_name, 'Tümü') AS parent_cat,
      c.category_name AS parent_cat_raw,
      CASE WHEN LOWER(COALESCE(NULLIF(st.title, ''), st_tr.title, '')) LIKE ? THEN 0 ELSE 1 END AS rank_title,
      CASE WHEN LOWER(COALESCE(NULLIF(st.content, ''), st_tr.content, '')) LIKE ? THEN 0 ELSE 1 END AS rank_body,
      CASE WHEN LOWER(COALESCE(NULLIF(bt.title, ''), bt_tr.title, '')) LIKE ? THEN 0 ELSE 1 END AS rank_source
    FROM stories s
    LEFT JOIN books b ON b.list_no = s.book_no
    LEFT JOIN subcategories sub ON sub.id = b.category_id
    LEFT JOIN categories c ON c.id = sub.categori_id
    LEFT JOIN categories_translations ct ON ct.category_id = c.id AND ct.language = ?
    LEFT JOIN categories_translations ct_tr ON ct_tr.category_id = c.id AND ct_tr.language = 'tr'
    LEFT JOIN story_translations st    ON st.story_id = s.id AND st.lang_code = ?
    LEFT JOIN story_translations st_tr ON st_tr.story_id = s.id AND st_tr.lang_code = 'tr'
    LEFT JOIN story_conversation_variants scv    ON scv.story_id = s.id AND scv.lang_code = ?
    LEFT JOIN story_conversation_variants scv_tr ON scv_tr.story_id = s.id AND scv_tr.lang_code = 'tr'
    LEFT JOIN book_translations bt    ON bt.book_id = b.id AND bt.lang_code = ?
    LEFT JOIN book_translations bt_tr ON bt_tr.book_id = b.id AND bt_tr.lang_code = 'tr'
    WHERE (
      LOWER(COALESCE(NULLIF(st.title, ''), st_tr.title, '')) LIKE ?
      OR LOWER(COALESCE(NULLIF(st.content, ''), st_tr.content, '')) LIKE ?
      OR LOWER(COALESCE(NULLIF(st.description, ''), st_tr.description, '')) LIKE ?
      OR LOWER(COALESCE(NULLIF(st.hook, ''), st_tr.hook, '')) LIKE ?
      OR LOWER(COALESCE(NULLIF(bt.title, ''), bt_tr.title, '')) LIKE ?
      OR LOWER(COALESCE(ct.translation, ct_tr.translation, c.category_name, '')) LIKE ?
      OR LOWER(COALESCE(sub.subcategory_name, '')) LIKE ?
    ) AND COALESCE(s.is_active, 1) = 1 AND (s.version != 'OH' OR ? = 'tr') AND COALESCE(st.title, '') != ''
    ORDER BY rank_title ASC, rank_body ASC, rank_source ASC,
             COALESCE(s.current_read_minutes, 1) DESC, s.id DESC
    LIMIT ${safeLimit}
  `, [
    likeQuery,
    likeQuery,
    likeQuery,
    lang,
    lang,
    lang,
    lang,
    likeQuery,
    likeQuery,
    likeQuery,
    likeQuery,
    likeQuery,
    likeQuery,
    likeQuery,
    lang,
  ]);

  return rows.map((r) => ({
    ...cleanStoryCategoryFields(r),
    ...storyCaseFields(r),
    story_id: String(r.id),
    title: r.title || '',
    body: r.body || '',
    body_pending: r.body_pending === 1,
    hook: r.hook || '',
    one_minute_summary: r.one_minute_summary || '',
    thirty_sec: r.thirty_sec || '',
  }));
};

/**
 * Returns all unique categories from the book_translations table.
 */
export const getCategoriesFromDb = async (lang = 'tr') => {
  await waitForData();
  const db = getDb();
  const rows = await db.getAllAsync(`
    SELECT DISTINCT
      sub.subcategory_name AS cat
    FROM subcategories sub
    INNER JOIN books b ON b.category_id = sub.id
    ORDER BY cat
  `);
  return rows.map(r => cleanCategoryLabel(r.cat));
};

/**
 * Returns parent categories with their details.
 */
export const getParentCategories = async (lang = 'tr') => {
  await waitForData();
  const db = getDb();
  const rows = await db.getAllAsync(`
    SELECT 
      c.id,
      COALESCE(ct.translation, ct_tr.translation, c.category_name) AS name,
      c.category_name AS raw_name,
      COUNT(DISTINCT b.id) as count
    FROM categories c
    LEFT JOIN categories_translations ct ON ct.category_id = c.id AND ct.language = ?
    LEFT JOIN categories_translations ct_tr ON ct_tr.category_id = c.id AND ct_tr.language = 'tr'
    LEFT JOIN subcategories sub ON sub.categori_id = c.id
    LEFT JOIN books b ON b.category_id = sub.id
    GROUP BY c.id
    ORDER BY c.[order] ASC
  `, [lang]);
  return rows.map((row) => ({
    ...row,
    name: cleanCategoryLabel(row.name),
    raw_name: cleanCategoryLabel(row.raw_name),
  }));
};

/**
 * Returns the monthly agenda paths that have a translation in `lang`, oldest
 * month first, each with its story ids in position order. [] when the tables
 * are missing or the query fails.
 */
export const getAgendaPathsForLang = async (lang = 'tr') => {
  await waitForData();
  const db = getDb();
  try {
    const paths = await db.getAllAsync(`
      SELECT p.id, p.publish_month, t.title, t.idea
      FROM agenda_paths p
      JOIN agenda_path_translations t ON t.path_id = p.id AND t.lang_code = ?
      ORDER BY p.publish_month ASC, p.id ASC
    `, [lang]);
    const stories = await db.getAllAsync(
      'SELECT path_id, story_id FROM agenda_path_stories ORDER BY path_id, position ASC'
    );
    return paths.map((p) => ({
      id: p.id,
      publishMonth: p.publish_month,
      title: p.title || '',
      idea: p.idea || '',
      storyIds: stories.filter((s) => s.path_id === p.id).map((s) => String(s.story_id)),
    }));
  } catch (error) {
    console.warn('getAgendaPathsForLang failed:', error);
    return [];
  }
};

/**
 * Returns all sub-categories belonging to a parent category.
 */
export const getSubCategoriesByParent = async (parentCatId) => {
  await waitForData();
  const db = getDb();
  const rows = await db.getAllAsync(
    'SELECT subcategory_name FROM subcategories WHERE categori_id = ?',
    [parentCatId]
  );
  return rows.map(r => r.subcategory_name);
};

/**
 * Returns the parent category for a given sub-category.
 */
export const getParentForSubCategory = async (subName) => {
  await waitForData();
  const db = getDb();
  const row = await db.getFirstAsync(`
    SELECT c.category_name AS parent_category
    FROM subcategories sub
    JOIN categories c ON c.id = sub.categori_id
    WHERE sub.subcategory_name = ?
  `, [subName]);
  return row ? row.parent_category : null;
};

/**
 * Returns book info for a given book id in the requested language.
 */
export const getBookForLang = async (bookId, lang = 'tr') => {
  await waitForData();
  if (!bookId) return null;
  const db = getDb();

  const bt = await db.getFirstAsync(`
    SELECT
      b.id, b.publish_year,
      COALESCE(NULLIF(bt.title, ''),         bt_tr.title,  '')  AS title,
      COALESCE(NULLIF(b.author, ''),         '')               AS author,
      COALESCE(NULLIF(st_desc.description, ''), '')            AS summary,
      sub.subcategory_name AS category
    FROM books b
    LEFT JOIN subcategories sub ON sub.id = b.category_id
    LEFT JOIN book_translations bt    ON bt.book_id = b.id AND bt.lang_code = ?
    LEFT JOIN book_translations bt_tr ON bt_tr.book_id = b.id AND bt_tr.lang_code = 'tr'
    LEFT JOIN story_translations st_desc ON st_desc.story_id = (SELECT id FROM stories WHERE book_no = b.list_no LIMIT 1) AND st_desc.lang_code = ?
    WHERE b.id = ?
  `, [lang, lang, bookId]);

  if (!bt) return null;

  let links = await db.getAllAsync(
    'SELECT platform, url FROM book_links WHERE book_id = ?',
    [bookId]
  );

  const linksMap = {};
  (links || []).forEach(l => { linksMap[l.platform] = l.url; });

  return { ...bt, links: linksMap };
};

// ──────────────────────────────────────────────────────
//  USER CATEGORY HELPERS (unchanged interface)
// ──────────────────────────────────────────────────────
export const getSelectedCategories = async (userId = 'default') => {
  await waitForData();
  try {
    const db = getDb();
    const result = await db.getAllAsync(
      'SELECT category_id FROM user_selected_categories WHERE user_id = ? ORDER BY category_id ASC',
      [userId]
    );
    return result
      .map((row) => normalizeCategoryId(row.category_id))
      .filter(Boolean);
  } catch (error) {
    return [];
  }
}

export const setSelectedCategories = async (userId = 'default', list) => {
  await waitForDb();
  try {
    const db = getDb();
    const categoryIds = await resolveCategoryIds(db, list);
    await db.runAsync('DELETE FROM user_selected_categories WHERE user_id = ?', [userId]);
    if (categoryIds.length > 0) {
      for (const categoryId of categoryIds) {
        await db.runAsync(
          'INSERT OR REPLACE INTO user_selected_categories (user_id, category_id) VALUES (?, ?)',
          [userId, categoryId]
        );
      }
    }
  } catch (error) {
    // ignore
  }
}

export const toggleSelectedCategory = async (userId = 'default', category) => {
  await waitForDb();
  const db = getDb();
  const categoryId = await resolveCategoryId(db, category);
  if (!categoryId) return await getSelectedCategories(userId);
  const current = await getSelectedCategories(userId)
  let next
  if (current.includes(categoryId)) next = current.filter(c => c !== categoryId)
  else next = [...current, categoryId]
  await setSelectedCategories(userId, next)
  return next
}

// ─────────────────────────────────────────────
//  Reading stats — powered by user_reads table
// ─────────────────────────────────────────────

// user_reads holds one row per story, dated its latest read. Before that date
// changes, the older day goes to user_earlier_reads: reading a story again must
// not take an earlier day out of the streak.
const keepEarlierRead = (db, userId, storyId, readAt) => db.runAsync(
  `INSERT OR IGNORE INTO user_earlier_reads (user_id, story_id, read_at)
   SELECT user_id, story_id, MIN(read_at, ?) FROM user_reads
   WHERE user_id = ? AND story_id = ? AND read_at <> ?`,
  [readAt, userId, storyId, readAt]
);

// Every day a story was read, repeats included.
const ALL_READS = `(SELECT user_id, story_id, read_at FROM user_reads
  UNION SELECT user_id, story_id, read_at FROM user_earlier_reads)`;

export const recordRead = async (storyId, userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const now = localToday(); // YYYY-MM-DD
  await keepEarlierRead(db, userId, String(storyId), now);
  await db.runAsync(
    `INSERT OR REPLACE INTO user_reads (user_id, story_id, read_at) VALUES (?, ?, ?)`,
    [userId, String(storyId), now]
  );
};

export const getTotalReads = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const row = await db.getFirstAsync(
    `SELECT COUNT(*) as cnt FROM user_reads WHERE user_id = ?`,
    [userId]
  );
  return row?.cnt || 0;
};

export const getTodayReadsCount = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const today = localToday();
  const row = await db.getFirstAsync(
    `SELECT COUNT(*) as cnt FROM user_reads WHERE user_id = ? AND read_at = ?`,
    [userId, today]
  );
  return row?.cnt || 0;
};

export const getReadHistory = async (days = 90, userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const today = localToday();
  const sinceStr = shiftDay(today, -days);
  const rows = await db.getAllAsync(
    `SELECT read_at AS day, COUNT(*) AS cnt
     FROM ${ALL_READS}
     WHERE user_id = ? AND read_at >= ?
     GROUP BY read_at
     ORDER BY read_at`,
    [userId, sinceStr]
  );
  // Build a map: date → count
  const map = {};
  for (const r of rows) map[r.day] = r.cnt;
  // Fill all days in range
  const result = [];
  for (let d = sinceStr; d <= today; d = shiftDay(d, 1)) {
    result.push({ day: d, count: map[d] || 0 });
  }
  return result;
};

const getStreakProtectedDays = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT freeze_date AS day FROM user_streak_freezes WHERE user_id = ? ORDER BY freeze_date`,
    [userId]
  );
  return rows.map((row) => row.day).filter(Boolean);
};

export const recordStreakFreeze = async (dateStr, userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const freezeDate = dateStr || localToday();
  const usedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT OR IGNORE INTO user_streak_freezes (user_id, freeze_date, used_at) VALUES (?, ?, ?)`,
    [userId, freezeDate, usedAt]
  );
};

export const getStreakFreezes = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT freeze_date AS day, used_at AS usedAt FROM user_streak_freezes WHERE user_id = ? ORDER BY freeze_date DESC`,
    [userId]
  );
  return rows;
};

export const clearStreakFreezes = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  await db.runAsync(`DELETE FROM user_streak_freezes WHERE user_id = ?`, [userId]);
};

// Wipes all reading records for a user. The progress stats (total reads,
// streak, longest streak, category breakdown, today's reads) are all derived
// from the user_reads table, so this must be called on a full data reset —
// otherwise progress survives the reset.
export const clearUserReads = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  await db.runAsync(`DELETE FROM user_reads WHERE user_id = ?`, [userId]);
  await db.runAsync(`DELETE FROM user_earlier_reads WHERE user_id = ?`, [userId]);
  await db.runAsync(`DELETE FROM user_likes WHERE user_id = ?`, [userId]);
};

export const getStreak = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const readRows = await db.getAllAsync(
    `SELECT DISTINCT read_at AS day FROM ${ALL_READS} WHERE user_id = ? ORDER BY read_at DESC`,
    [userId]
  );
  const protectedDays = await getStreakProtectedDays(userId);
  return streakFromDays([...readRows.map((row) => row.day), ...protectedDays]);
};

export const getLongestStreak = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  const readRows = await db.getAllAsync(
    `SELECT DISTINCT read_at AS day FROM ${ALL_READS} WHERE user_id = ? ORDER BY read_at ASC`,
    [userId]
  );
  const protectedDays = await getStreakProtectedDays(userId);
  return longestStreakFromDays([...readRows.map((row) => row.day), ...protectedDays]);
};

export const getReadsPerCategory = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  try {
    const rows = await db.getAllAsync(
      `SELECT c.category_name AS cat, COUNT(*) AS cnt
       FROM user_reads ur
       JOIN stories s ON s.id = ur.story_id
       JOIN books b ON b.list_no = s.book_no
       JOIN subcategories sub ON sub.id = b.category_id
       JOIN categories c ON c.id = sub.categori_id
       WHERE ur.user_id = ?
       GROUP BY c.category_name`,
      [userId]
    );
    const map = {};
    for (const r of rows) map[r.cat] = r.cnt;
    return map;
  } catch (e) {
    console.error('getReadsPerCategory error:', e);
    return {};
  }
};

export const getReadCountsByStory = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  try {
    const rows = await db.getAllAsync(
      `SELECT story_id, COUNT(*) AS cnt
       FROM user_reads
       WHERE user_id = ?
       GROUP BY story_id`,
      [userId]
    );
    const map = {};
    for (const row of rows) {
      map[String(row.story_id)] = row.cnt || 0;
    }
    return map;
  } catch (error) {
    console.error('getReadCountsByStory error:', error);
    return {};
  }
};

// ─────────────────────────────────────────────
//  Raw per-row dumps — used by migrateLocalToServer() (ToServerTasks.md §8)
//  to push existing local data to Supabase. Unlike the aggregate helpers
//  above, these return one row per story so the server-side read_at / liked
//  state can be reproduced exactly instead of just a count.
// ─────────────────────────────────────────────

export const getAllUserReads = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  try {
    const rows = await db.getAllAsync(
      `SELECT story_id, read_at FROM user_reads WHERE user_id = ?`,
      [userId]
    );
    return rows.map((r) => ({ storyId: r.story_id, readAt: r.read_at }));
  } catch (error) {
    console.error('getAllUserReads error:', error);
    return [];
  }
};

/**
 * Adds an account's server records to the local ones (restoreFromServer.js).
 * A story read on both sides keeps the later day; local likes stay as they are.
 */
export const mergeServerRecords = async ({ reads, likes, freezes }, userId = 'default') => {
  await waitForDb();
  const db = getDb();
  await db.withTransactionAsync(async () => {
    for (const [storyId, readAt] of reads) {
      await keepEarlierRead(db, userId, storyId, readAt);
      await db.runAsync(
        `INSERT INTO user_reads (user_id, story_id, read_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id, story_id) DO UPDATE SET read_at = MAX(read_at, excluded.read_at)`,
        [userId, storyId, readAt]
      );
    }
    for (const [storyId, liked, likedAt] of likes) {
      await db.runAsync(
        `INSERT OR IGNORE INTO user_likes (user_id, story_id, liked, liked_at) VALUES (?, ?, ?, ?)`,
        [userId, storyId, liked, likedAt]
      );
    }
    for (const [day, usedAt] of freezes) {
      await db.runAsync(
        `INSERT OR IGNORE INTO user_streak_freezes (user_id, freeze_date, used_at) VALUES (?, ?, ?)`,
        [userId, day, usedAt]
      );
    }
  });
};

export const getAllUserLikes = async (userId = 'default') => {
  await waitForDb();
  const db = getDb();
  try {
    const rows = await db.getAllAsync(
      `SELECT story_id, liked FROM user_likes WHERE user_id = ?`,
      [userId]
    );
    return rows.map((r) => ({ storyId: r.story_id, liked: !!r.liked }));
  } catch (error) {
    console.error('getAllUserLikes error:', error);
    return [];
  }
};
