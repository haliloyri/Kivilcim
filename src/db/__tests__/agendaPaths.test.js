// Runs getAgendaPathsForLang against an in-memory SQLite DB (node:sqlite
// behind a minimal expo-sqlite-shaped adapter), so ordering and language
// filtering come from the real SQL.
import { DatabaseSync } from 'node:sqlite';

let mockDb;

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => ({
    getFirstAsync: async (sql, params = []) => mockDb.prepare(sql).get(...params),
    getAllAsync: async (sql, params = []) => mockDb.prepare(sql).all(...params),
    runAsync: async (sql, params = []) => mockDb.prepare(sql).run(...params),
    execAsync: async (sql) => mockDb.exec(sql),
  }),
}));
// initDb fails at its first file-system call; its finally block still marks
// the DB ready, which is all these queries need.
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: '/test/',
  getInfoAsync: async () => { throw new Error('no file system in tests'); },
}));
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({}) } }));

const { initDb, getAgendaPathsForLang } = require('../db');

const createTables = () => mockDb.exec(`
  CREATE TABLE agenda_paths (id TEXT PRIMARY KEY, publish_month TEXT NOT NULL);
  CREATE TABLE agenda_path_translations (
    path_id TEXT NOT NULL, lang_code TEXT NOT NULL, title TEXT, idea TEXT,
    PRIMARY KEY (path_id, lang_code));
  CREATE TABLE agenda_path_stories (
    path_id TEXT NOT NULL, story_id INTEGER NOT NULL, position INTEGER NOT NULL,
    PRIMARY KEY (path_id, story_id));
`);

beforeAll(async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await initDb();
});

beforeEach(() => {
  mockDb = new DatabaseSync(':memory:');
});
afterEach(() => mockDb.close());

const seed = () => {
  createTables();
  mockDb.exec(`
    INSERT INTO agenda_paths VALUES ('feb', '2027-02'), ('jan', '2027-01');
    INSERT INTO agenda_path_translations VALUES
      ('feb', 'tr', 'Şubat', 'Şubat fikri'),
      ('feb', 'de', 'Februar', 'Februar-Idee'),
      ('jan', 'tr', 'Ocak', 'Ocak fikri');
    INSERT INTO agenda_path_stories VALUES
      ('jan', 30, 3), ('jan', 10, 1), ('jan', 20, 2),
      ('feb', 50, 2), ('feb', 40, 1);
  `);
};

it('returns paths by month with stories in position order, as strings', async () => {
  seed();
  await expect(getAgendaPathsForLang('tr')).resolves.toEqual([
    { id: 'jan', publishMonth: '2027-01', title: 'Ocak', idea: 'Ocak fikri', storyIds: ['10', '20', '30'] },
    { id: 'feb', publishMonth: '2027-02', title: 'Şubat', idea: 'Şubat fikri', storyIds: ['40', '50'] },
  ]);
});

it('omits a path with no translation in the requested language', async () => {
  seed();
  await expect(getAgendaPathsForLang('de')).resolves.toEqual([
    { id: 'feb', publishMonth: '2027-02', title: 'Februar', idea: 'Februar-Idee', storyIds: ['40', '50'] },
  ]);
});

it('returns [] when the tables are missing', async () => {
  await expect(getAgendaPathsForLang('tr')).resolves.toEqual([]);
});
