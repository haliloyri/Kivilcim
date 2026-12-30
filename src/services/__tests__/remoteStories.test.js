// Serves the bundled SQLite DB through a fake Supabase client and checks that
// reading from the server gives the screens the same data as db.js does.
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const raw = new DatabaseSync(path.resolve(__dirname, '../../../assets/albor.db'), { readOnly: true });
const mockAll = (sql, ...params) => raw.prepare(sql).all(...params).map((r) => ({ ...r }));
const mockUid = (id) => `uid-${id}`;
let mockServer;

jest.mock('../../config/featureFlags', () => ({
  STORIES_SOURCE: 'supabase',
  get ONLINE_FIRST_STORIES() { return mockServer.flag; },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
jest.mock('../connectivity', () => ({ isOnline: async () => mockServer.online, onReconnect: () => () => {} }));
jest.mock('../storyBody', () => ({ loadStoryBody: jest.fn(async () => true), saveStoryBody: jest.fn(async () => {}) }));
jest.mock('../../db/db', () => ({
  DB_VERSION: 1, getDb: () => 'db', waitForDb: async () => {}, getStoryByLang: jest.fn(async () => ({ title: 'phone copy', body: 'x' })),
}));
jest.mock('../supabase', () => {
  const tables = {
    main_categories: () => [], sub_categories: () => [],
    categories: () => mockAll('SELECT * FROM categories'),
    categories_translations: () => mockAll('SELECT * FROM categories_translations'),
    subcategories: () => mockAll('SELECT * FROM subcategories'),
    books: (eq) => {
      const texts = Map.groupBy(mockAll('SELECT * FROM book_translations WHERE lang_code = ?', eq['book_translations.lang_code']), (t) => t.book_id);
      return mockAll('SELECT * FROM books').map((b) => ({ ...b, book_translations: texts.get(b.id) || [] }));
    },
    stories: (eq, columns) => {
      const lang = eq['story_translations.lang_code'];
      const one = eq.local_id == null ? '' : ` AND story_id = ${Number(eq.local_id)}`;
      const texts = Map.groupBy(mockAll(`SELECT * FROM story_translations WHERE lang_code = ?${one}`, lang), (t) => t.story_id);
      const cards = Map.groupBy(mockAll(`SELECT * FROM story_conversation_variants WHERE lang_code = ?${one}`, lang), (t) => t.story_id);
      return mockAll(`SELECT *, id AS local_id FROM stories${one && ` WHERE id = ${Number(eq.local_id)}`}`).map((s) => ({
        ...s,
        id: mockUid(s.id),
        story_translations: (texts.get(s.id) || []).map((t) => (columns.includes('content') ? t : { ...t, content: undefined })),
        story_conversation_variants: cards.get(s.id) || [],
      }));
    },
    agenda_paths: () => [{ id: 'p1', publish_month: '2027-01' }],
    agenda_path_translations: () => [{ path_id: 'p1', lang_code: 'en', title: 'Path', idea: 'Idea' }],
    agenda_path_stories: () => [{ path_id: 'p1', story_id: mockUid(2911), position: 2 }, { path_id: 'p1', story_id: mockUid(2910), position: 1 }],
  };
  const from = (table) => {
    const eq = {};
    let columns = '';
    let since = '';
    const result = () => {
      mockServer.requests.push(table);
      if (mockServer.error) return { data: null, error: { message: mockServer.error } };
      const isFuture = since > new Date().toISOString();
      return { data: isFuture ? [] : tables[table](eq, columns), error: null };
    };
    const q = {
      select: (c) => { columns = c; return q; },
      order: () => q,
      eq: (c, v) => { eq[c] = v; return q; },
      gt: (_, v) => { since = v; return q; },
      range: async (a, b) => { const r = result(); return { ...r, data: r.data?.slice(a, b + 1) ?? null }; },
      maybeSingle: async () => { const r = result(); return { ...r, data: r.data?.[0] ?? null }; },
    };
    return q;
  };
  return { SUPABASE_LIVE: true, supabase: { from }, ensureDeviceSession: async () => ({ id: 'u1' }) };
});

const { fetchRemoteCatalog, loadStory } = require('../remoteStories');
const { loadStoryBody, saveStoryBody } = require('../storyBody');
const { getStoryByLang } = require('../../db/db');

beforeEach(() => {
  mockServer = { flag: true, online: true, error: null, requests: [] };
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

it('gives the lists every story, category and path of one language, without texts', async () => {
  const { stories, categories, parentCategories, agendaPaths } = await fetchRemoteCatalog('en');
  expect(stories).toHaveLength(mockAll(`SELECT 1 FROM stories WHERE version != 'OH'`).length);
  const expected = mockAll(`
    SELECT s.id, t.title, bt.title AS source_book, b.author, sub.subcategory_name AS cat, ct.translation AS parent_cat, v.thirty_sec
    FROM stories s JOIN story_translations t ON t.story_id = s.id AND t.lang_code = 'en'
    JOIN books b ON b.list_no = s.book_no JOIN book_translations bt ON bt.book_id = b.id AND bt.lang_code = 'en'
    JOIN subcategories sub ON sub.id = b.category_id
    JOIN categories_translations ct ON ct.category_id = sub.categori_id AND ct.language = 'en'
    JOIN story_conversation_variants v ON v.story_id = s.id AND v.lang_code = 'en' WHERE s.id = 2911`)[0];
  expect(stories.find((s) => s.id === 2911)).toMatchObject({
    story_id: '2911', title: expected.title, source_book: expected.source_book, author: expected.author,
    conversation_thirty_sec: expected.thirty_sec, body: '', body_pending: true,
  });
  expect(categories.length).toBeGreaterThan(0);
  expect(parentCategories.reduce((n, c) => n + c.count, 0)).toBe(mockAll('SELECT 1 FROM books b JOIN subcategories s ON s.id = b.category_id').length);
  expect(agendaPaths).toEqual([{ id: 'p1', publishMonth: '2027-01', title: 'Path', idea: 'Idea', storyIds: ['2910', '2911'] }]);
});

it('opens a story from the server, not from the phone, and keeps its text for offline use', async () => {
  const [{ content }] = mockAll(`SELECT content FROM story_translations WHERE story_id = 2911 AND lang_code = 'de'`);
  expect(await loadStory('2911', 'de')).toMatchObject({ story_id: '2911', body: content, body_pending: false });
  expect(getStoryByLang).not.toHaveBeenCalled();
  expect(loadStoryBody).not.toHaveBeenCalled();
  expect(saveStoryBody).toHaveBeenCalledWith('db', '2911', 'de', expect.objectContaining({ content }), null);
});

it('does not show the phone copy when the server answers with an error', async () => {
  mockServer.error = 'permission denied';
  expect(await loadStory('2911', 'tr')).toBeNull();
  await expect(fetchRemoteCatalog('tr')).rejects.toThrow('permission denied');
  expect(getStoryByLang).not.toHaveBeenCalled();
});

it.each([
  ['there is no connection', { online: false }, 0],
  ['the connection does not work', { error: 'TypeError: Network request failed' }, 1],
  ['the flag is off', { flag: false }, 0],
])('uses the phone copy when %s', async (_, state, minRequests) => {
  Object.assign(mockServer, state);
  expect(await loadStory('2911', 'tr')).toMatchObject({ title: 'phone copy' });
  if (!minRequests) expect(mockServer.requests).toEqual([]);
});
