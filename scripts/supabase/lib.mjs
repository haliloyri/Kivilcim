// Shared helpers for the Supabase content/backup scripts.
// Needs SUPABASE_SERVICE_ROLE_KEY in .env.local (never commit it). The URL is
// read from app.json → expo.extra.supabase.url.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SQLITE_DB = path.join(ROOT, 'assets/albor.db');

// Server-side story id: UUIDv5 of the local integer id. Deterministic, so a
// rebuilt or re-imported catalogue keeps the same ids and user rows stay valid.
// Never change the namespace.
const STORY_NAMESPACE = 'b0f6a5de-7c1e-4b0e-9a3c-5d2f8e41c790';
export const storyUuid = (localId) => {
  const hash = crypto.createHash('sha1')
    .update(Buffer.from(STORY_NAMESPACE.replace(/-/g, ''), 'hex'))
    .update(`story:${localId}`)
    .digest().subarray(0, 16);
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.toString('hex');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
};

// DB_VERSION of the bundled database; stored next to the content so a device
// that ships the same (or a newer) bundle does not download it again.
export const readBundleVersion = () => {
  const match = fs.readFileSync(path.join(ROOT, 'src/db/db.js'), 'utf8').match(/^export const DB_VERSION = (\d+);/m);
  if (!match) throw new Error('DB_VERSION not found in src/db/db.js');
  return Number(match[1]);
};

// FK-safe insert order. Every row of every content table is exported.
export const CONTENT_TABLES = [
  { name: 'main_categories', blankToNull: true, sql: 'SELECT id, name_tr, name_en, name_de, name_es FROM main_categories' },
  { name: 'sub_categories', blankToNull: true, sql: 'SELECT id, main_category_id, name_tr, name_en, name_de, name_es FROM sub_categories' },
  { name: 'categories', sql: 'SELECT id, category_name, "order" FROM categories' },
  { name: 'categories_translations', sql: 'SELECT id, category_id, language, translation FROM categories_translations' },
  { name: 'subcategories', sql: 'SELECT id, categori_id, subcategory_name FROM subcategories' },
  { name: 'books', sql: 'SELECT id, list_no, author, publish_year, category_id, sub_category_id FROM books' },
  { name: 'book_translations', sql: 'SELECT id, book_id, lang_code, title, category_name FROM book_translations' },
  {
    name: 'stories',
    sql: `SELECT id, book_no, CAST(version AS TEXT) AS version, current_read_minutes, possible_read_minutes,
                 target_word_count, target_word_tolerance, sensitive, quality, flag_note,
                 viral_score, viral_note, is_case, brand_tags, sources
            FROM stories`,
    map: ({ id, ...r }) => ({ id: storyUuid(id), local_id: id, ...r, is_active: true }),
  },
  {
    name: 'story_translations',
    sql: `SELECT id, story_id, lang_code, title, description, content, hook, one_minute_summary
            FROM story_translations`,
    map: (r) => ({ ...r, story_id: storyUuid(r.story_id) }),
  },
  {
    name: 'story_conversation_variants',
    sql: `SELECT story_id, lang_code, punchline, thirty_sec, question, key_contrast
            FROM story_conversation_variants`,
    map: (r) => ({ ...r, story_id: storyUuid(r.story_id) }),
    onConflict: 'story_id,lang_code',
  },
  { name: 'content_seed_versions', sql: 'SELECT seed_key, version, applied_at FROM content_seed_versions', onConflict: 'seed_key' },
];

// Category name_tr is UNIQUE in Postgres; empty strings would collide.
const nullIfBlank = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v === '' ? null : v]));

// A few texts are stored as BLOBs in SQLite; as JSON they would become {"0":91,...}.
const utf8 = new TextDecoder('utf-8', { fatal: true });
const blobsToText = (row) => Object.fromEntries(Object.entries(row)
  .map(([k, v]) => [k, v instanceof Uint8Array ? utf8.decode(v) : v]));

export const readContentRows = () => {
  const db = new DatabaseSync(SQLITE_DB, { readOnly: true });
  try {
    return CONTENT_TABLES.map((t) => {
      const rows = db.prepare(t.sql).all().map(blobsToText).map((r) => (t.blankToNull ? nullIfBlank(r) : r));
      return { ...t, rows: t.map ? rows.map(t.map) : rows };
    });
  } finally {
    db.close();
  }
};

const PAGE = 1000;
const fetchRows = async (sb, table, columns, orderBy) => {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    let query = sb.from(table).select(columns.join(', '));
    for (const column of orderBy) query = query.order(column);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
};

// Story UUIDs whose row, translations or conversation variants are new or differ
// on the server. Devices fetch exactly these again, so unchanged stories must
// keep their updated_at.
export const findChangedStories = async (sb, tables) => {
  const changed = new Set();
  await Promise.all([
    ['stories', ['id'], 'id'],
    ['story_translations', ['id'], 'story_id'],
    ['story_conversation_variants', ['story_id', 'lang_code'], 'story_id'],
  ].map(async ([name, key, storyColumn]) => {
    const { rows } = tables.find((t) => t.name === name);
    const columns = Object.keys(rows[0]);
    const keyOf = (row) => key.map((c) => row[c]).join('|');
    const valueOf = (row) => JSON.stringify(columns.map((c) => row[c] ?? null));
    const remote = new Map((await fetchRows(sb, name, columns, key)).map((r) => [keyOf(r), valueOf(r)]));
    for (const row of rows) if (remote.get(keyOf(row)) !== valueOf(row)) changed.add(row[storyColumn]);
  }));
  return changed;
};

const readEnvLocal = () => {
  const file = path.join(ROOT, '.env.local');
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split('\n')
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)).filter(Boolean)
    .map(([, k, v]) => [k, v.replace(/^['"]|['"]$/g, '')]));
};

export const createServiceClient = async () => {
  const env = { ...readEnvLocal(), ...process.env };
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY missing (add it to .env.local).');
  const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
  const url = env.SUPABASE_URL || app.expo.extra.supabase.url;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};
