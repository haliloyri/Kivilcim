// Runs syncContentFromSupabase against a copy of the bundled SQLite DB
// (node:sqlite behind a minimal expo-sqlite-shaped adapter) and a fake
// Supabase client, to prove the sync SQL matches the real local schema. The
// real db.js queries then read the result back, as the screens do.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(__dirname, '../../..');
let mockDb;
let mockRemote;

const adapter = (db) => ({
  getFirstAsync: async (sql, params = []) => db.prepare(sql).get(...params),
  getAllAsync: async (sql, params = []) => db.prepare(sql).all(...params),
  runAsync: async (sql, params = []) => db.prepare(sql).run(...params),
  execAsync: async (sql) => db.exec(sql),
  prepareAsync: async (sql) => {
    const st = db.prepare(sql);
    return { executeAsync: async (params = []) => st.run(...params), finalizeAsync: async () => {} };
  },
  withTransactionAsync: async (fn) => {
    db.exec('BEGIN');
    try { await fn(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
  },
});

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => new Proxy({}, { get: (_, method) => (...args) => mockDb[method](...args) }),
}));
// initDb fails at its first file-system call; its finally block still marks
// the DB ready, which is all these queries need.
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: '/test/',
  getInfoAsync: async () => { throw new Error('no file system in tests'); },
}));
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({}) } }));
jest.mock('../supabase', () => {
  const query = (table) => {
    let since = '';
    const embedded = {};
    const wanted = {};
    const rows = () => (mockRemote[table] || [])
      .filter((r) => !since || r.updated_at > since)
      .filter((r) => Object.entries(wanted).every(([k, v]) => r[k] === v))
      .map((r) => ({
        ...r,
        ...Object.fromEntries(Object.entries(embedded).map(([k, l]) => [k, (r[k] || []).filter((x) => x.lang_code === l)])),
      }));
    const q = {
      select: (columns) => { mockRemote.selects.push(`${table}: ${columns}`); return q; },
      order: () => q,
      eq: (column, value) => {
        const [child, field] = column.split('.');
        if (field) embedded[child] = value; else wanted[column] = value;
        return q;
      },
      gt: (_, value) => { since = value; return q; },
      maybeSingle: async () => (mockRemote.errors?.[table]
        ? { data: null, error: mockRemote.errors[table] } : { data: rows()[0] ?? null, error: null }),
      range: async (from, to) => (mockRemote.errors?.[table]
        ? { data: null, error: mockRemote.errors[table] }
        : { data: rows().slice(from, to + 1), error: null }),
      in: async (_, keys) => ({ data: mockRemote.content_seed_versions.filter((r) => keys.includes(r.seed_key)), error: null }),
    };
    return q;
  };
  return {
    SUPABASE_LIVE: true,
    supabase: { from: query },
    ensureDeviceSession: async () => mockRemote.session,
  };
});

const { syncContentFromSupabase } = require('../contentSync');
const { loadStoryBody } = require('../storyBody');
const { initDb, getStoriesForLang, getStoryByLang, DB_VERSION } = require('../../db/db');

const uid = (id) => `uid-${id}`;
// Epoch seconds: this app's bundle was uploaded at 1000, the server changed at 2000.
const versions = (catalog, bundleAt = 1000) => [
  { seed_key: 'catalog', version: catalog },
  { seed_key: 'bundle', version: DB_VERSION },
  { seed_key: `bundle:${DB_VERSION}`, version: bundleAt },
];
const at = (seconds) => new Date(seconds * 1000).toISOString();

beforeAll(async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await initDb();
});

let file;
let raw;
beforeEach(() => {
  file = path.join(os.tmpdir(), `contentSync-${process.pid}-${Date.now()}.db`);
  fs.copyFileSync(path.join(ROOT, 'assets/albor.db'), file);
  raw = new DatabaseSync(file);
  // Columns initDb adds at runtime.
  raw.exec(`ALTER TABLE stories ADD COLUMN sort_order INTEGER;
            UPDATE stories SET sort_order = id;
            CREATE UNIQUE INDEX idx_stories_sort_order ON stories(sort_order);
            ALTER TABLE stories ADD COLUMN thirty_sec TEXT;
            ALTER TABLE stories ADD COLUMN uid TEXT;
            ALTER TABLE story_translations ADD COLUMN body_stale INTEGER NOT NULL DEFAULT 0;
            ALTER TABLE stories ADD COLUMN is_active INTEGER DEFAULT 0;
            UPDATE stories SET is_active = CASE WHEN version = 'Opus55' THEN 1 ELSE 0 END;
            CREATE TABLE IF NOT EXISTS agenda_paths (id TEXT PRIMARY KEY, publish_month TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS agenda_path_translations (
              path_id TEXT NOT NULL, lang_code TEXT NOT NULL, title TEXT, idea TEXT,
              PRIMARY KEY (path_id, lang_code));
            CREATE TABLE IF NOT EXISTS agenda_path_stories (
              path_id TEXT NOT NULL, story_id INTEGER NOT NULL, position INTEGER NOT NULL,
              PRIMARY KEY (path_id, story_id));`);
  mockDb = adapter(raw);
  const ids = raw.prepare(`SELECT id FROM stories WHERE version = 'Opus55' ORDER BY id LIMIT 3`).all().map((r) => r.id);
  const pick = (sql, ...p) => raw.prepare(sql).all(...p).map((r) => ({ ...r }));
  const story = (id, updatedAt, title) => ({
    id: uid(id), local_id: id, book_no: 1, version: 'Opus55', viral_score: 88, is_case: 0, updated_at: at(updatedAt),
    story_translations: ['tr', 'en'].map((lang_code) => ({ lang_code, title: `${title} ${lang_code}`, description: '', hook: '' })),
    story_conversation_variants: ['tr', 'en'].map((lang_code) => ({ lang_code, thirty_sec: `s ${lang_code}`, question: 'q' })),
  });
  mockRemote = {
    session: { id: 'u1' },
    selects: [],
    content_seed_versions: versions(2000),
    categories: pick('SELECT * FROM categories'),
    books: pick('SELECT * FROM books').map((b) => ({ ...b, book_translations: [] })),
    // ids[0] was edited, 999001 is new, the others are as bundled.
    stories: [story(ids[0], 2000, 'Güncel başlık'), story(ids[1], 1000, 'x'), story(ids[2], 1000, 'x'), story(999001, 2000, 'Yeni hikâye')],
    story_translations: ['tr', 'en'].map((lang_code) => ({
      story_id: uid(999001), lang_code, title: `Yeni hikâye ${lang_code}`, description: '', hook: '',
      content: `Metin ${lang_code}`, one_minute_summary: 'Özet', stories: { sources: null },
    })),
  };
  mockRemote.ids = ids;
});
afterEach(() => { raw.close(); fs.rmSync(file, { force: true }); });

const inList = async (lang, id) => (await getStoriesForLang(lang)).find((s) => s.id === id);

it('pulls only new and changed stories, without their text', async () => {
  const untouched = await inList('tr', mockRemote.ids[1]);
  const oldText = (await inList('tr', mockRemote.ids[0])).body;
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: true, stories: 2 });

  expect(mockRemote.selects.join()).not.toMatch(/ content|one_minute_summary/);
  expect(await inList('tr', 999001)).toMatchObject({
    title: 'Yeni hikâye tr', conversation_thirty_sec: 's tr', viral_score: 88, body: '', body_pending: true,
  });
  // The old text of an edited story stays readable until the new one arrives.
  expect(await inList('tr', mockRemote.ids[0])).toMatchObject({ title: 'Güncel başlık tr', body: oldText, body_pending: true });
  expect(await inList('tr', mockRemote.ids[1])).toEqual(untouched);
  expect(raw.prepare('SELECT COUNT(*) AS n FROM stories WHERE is_active = 0').get().n).toBe(0);
  // Same version again → no work.
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: false });
});

it('pulls the list again for another language only when that language is used', async () => {
  await syncContentFromSupabase('tr');
  expect(await inList('en', 999001)).toBeUndefined();
  await expect(syncContentFromSupabase('en')).resolves.toEqual({ changed: true, stories: 2 });
  expect(await inList('en', 999001)).toMatchObject({ title: 'Yeni hikâye en', body: '' });
  await expect(syncContentFromSupabase('en')).resolves.toEqual({ changed: false });
});

it('downloads no story when the app is newer than the last upload', async () => {
  mockRemote.content_seed_versions = [{ seed_key: 'catalog', version: 2000 }, { seed_key: 'bundle', version: DB_VERSION - 1 }];
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: true, stories: 0 });
  expect(await inList('tr', 999001)).toBeUndefined();
  expect(raw.prepare('SELECT uid FROM stories WHERE id = ?').get(mockRemote.ids[0]).uid).toBe(uid(mockRemote.ids[0]));
});

it('fetches one text in one language when the story is opened, then keeps it', async () => {
  await syncContentFromSupabase('tr');
  await syncContentFromSupabase('en');
  await expect(loadStoryBody(999001, 'en')).resolves.toBe(true);
  expect(await getStoryByLang(999001, 'en')).toMatchObject({ body: 'Metin en', one_minute_summary: 'Özet', body_pending: false });
  expect((await getStoryByLang(999001, 'tr')).body).toBe('');

  const requests = mockRemote.selects.length;
  await expect(loadStoryBody(999001, 'en')).resolves.toBe(true);
  await expect(loadStoryBody(mockRemote.ids[1], 'tr')).resolves.toBe(true); // bundled
  expect(mockRemote.selects.length).toBe(requests);
});

it('says there is no text, and keeps an old one, when the server cannot be reached', async () => {
  await syncContentFromSupabase('tr');
  mockRemote.errors = { story_translations: { message: 'offline' } };
  await expect(loadStoryBody(999001, 'tr')).resolves.toBe(false);
  await expect(loadStoryBody(mockRemote.ids[0], 'tr')).resolves.toBe(true);
  expect((await getStoryByLang(mockRemote.ids[0], 'tr')).body_pending).toBe(true); // tried again next time
});

it('does not touch the server without a session', async () => {
  mockRemote.session = null;
  await expect(syncContentFromSupabase('tr')).rejects.toThrow('no session');
});

it('never hides every story when the server returns an empty catalogue', async () => {
  mockRemote.stories = [];
  const activeCount = () => raw.prepare('SELECT COUNT(*) AS n FROM stories WHERE is_active = 1').get().n;
  const before = activeCount();
  expect(before).toBeGreaterThan(0);
  await expect(syncContentFromSupabase('tr')).rejects.toThrow('empty catalogue');
  expect(activeCount()).toBe(before);
});

const agendaRows = () => ({
  paths: raw.prepare('SELECT id, publish_month FROM agenda_paths').all().map((r) => ({ ...r })),
  translations: raw.prepare('SELECT path_id, lang_code, title, idea FROM agenda_path_translations').all().map((r) => ({ ...r })),
  stories: raw.prepare('SELECT path_id, story_id, position FROM agenda_path_stories ORDER BY position').all().map((r) => ({ ...r })),
});

it('gündem tabloları yerel tablolara yazılır ve sunucuda silinen yol yerelde de silinir', async () => {
  mockRemote.agenda_paths = [{ id: 'p1', publish_month: '2027-01' }];
  mockRemote.agenda_path_translations = [{ path_id: 'p1', lang_code: 'tr', title: 'Yol', idea: 'Fikir' }];
  mockRemote.agenda_path_stories = [
    { path_id: 'p1', story_id: uid(mockRemote.ids[0]), position: 1 },
    { path_id: 'p1', story_id: uid(999001), position: 2 },
  ];
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: true, stories: 2 });
  expect(agendaRows()).toEqual({
    paths: [{ id: 'p1', publish_month: '2027-01' }],
    translations: [{ path_id: 'p1', lang_code: 'tr', title: 'Yol', idea: 'Fikir' }],
    stories: [
      { path_id: 'p1', story_id: mockRemote.ids[0], position: 1 },
      { path_id: 'p1', story_id: 999001, position: 2 },
    ],
  });

  mockRemote.agenda_paths = [];
  mockRemote.agenda_path_translations = [];
  mockRemote.agenda_path_stories = [];
  mockRemote.content_seed_versions = versions(3000);
  // Same bundle: only the agenda is refreshed, the content is not downloaded again.
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: true, stories: 0 });
  expect(agendaRows()).toEqual({ paths: [], translations: [], stories: [] });
});

it('gündem tablosu sorgusu hata verirse katalog yine eşitlenir', async () => {
  raw.exec(`INSERT INTO agenda_paths VALUES ('eski', '2026-12');
            INSERT INTO agenda_path_translations VALUES ('eski', 'tr', 'Eski yol', 'Eski fikir');
            INSERT INTO agenda_path_stories VALUES ('eski', 1, 1);`);
  const before = agendaRows();
  mockRemote.agenda_path_translations = [{ path_id: 'p1', lang_code: 'tr', title: 'Yol', idea: 'Fikir' }];
  mockRemote.errors = { agenda_paths: { message: 'relation does not exist' } };
  await expect(syncContentFromSupabase('tr')).resolves.toEqual({ changed: true, stories: 2 });
  const tr = raw.prepare(`SELECT title FROM story_translations WHERE story_id = 999001 AND lang_code = 'tr'`).all();
  expect(tr).toEqual([{ title: 'Yeni hikâye tr' }]);
  expect(agendaRows()).toEqual(before);
});
