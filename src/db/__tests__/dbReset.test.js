// Runs initDb against real SQLite files (node:sqlite) to prove that a
// DB_VERSION bump replaces the content and keeps the reader's records.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const mockFs = fs;
const mockState = { dir: '', failCopy: false };
const ASSET = path.resolve(__dirname, '../../../assets/albor.db');

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name) => {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(`${mockState.dir}SQLite/${name}`);
    return {
      getFirstSync: (sql) => db.prepare(sql).get(),
      getFirstAsync: async (sql, params = []) => db.prepare(sql).get(...params),
      getAllAsync: async (sql, params = []) => db.prepare(sql).all(...params),
      runAsync: async (sql, params = []) => db.prepare(sql).run(...params),
      execAsync: async (sql) => db.exec(sql),
      prepareAsync: async (sql) => {
        const st = db.prepare(sql);
        return { executeAsync: async (params = []) => st.run(...params), finalizeAsync: async () => {} };
      },
      withTransactionAsync: async (fn) => { db.exec('BEGIN'); await fn(); db.exec('COMMIT'); },
      closeSync: () => db.close(),
    };
  },
}));
jest.mock('expo-file-system/legacy', () => ({
  get documentDirectory() { return mockState.dir; },
  getInfoAsync: async (p) => ({ exists: mockFs.existsSync(p) }),
  makeDirectoryAsync: async (p) => mockFs.mkdirSync(p, { recursive: true }),
  readAsStringAsync: async (p) => mockFs.readFileSync(p, 'utf8'),
  writeAsStringAsync: async (p, text) => mockFs.writeFileSync(p, text),
  deleteAsync: async (p) => mockFs.rmSync(p, { force: true }),
  moveAsync: async ({ from, to }) => mockFs.renameSync(from, to),
  copyAsync: async ({ from, to }) => {
    if (mockState.failCopy) throw new Error('disk full');
    mockFs.copyFileSync(from, to);
  },
}));
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ downloadAsync: async () => {}, localUri: mockState.asset }) } }));

// Each launch is a fresh module, as after an app restart.
const launch = async () => {
  jest.resetModules();
  const db = require('../db');
  await db.initDb();
  return db;
};
const file = (name) => `${mockState.dir}SQLite/${name}`;
const oldVersion = () => fs.writeFileSync(file('.db_version'), '1');

const addRecords = async (db) => {
  await db.mergeServerRecords({
    reads: [['1749', '2026-12-20'], ['2609', '2026-12-21']],
    likes: [['1749', 1, '2026-12-20']],
    freezes: [['2026-12-19', '2026-12-20']],
  });
  await db.setSelectedCategories('default', [1, 2]);
  await db.getDb().runAsync("UPDATE story_translations SET title = 'eski içerik' WHERE story_id = 1749");
};
const expectRecordsKept = async (db) => {
  expect(await db.getTotalReads()).toBe(2);
  expect(await db.getAllUserLikes()).toHaveLength(1);
  expect(await db.getStreakFreezes()).toHaveLength(1);
  expect(await db.getSelectedCategories()).toEqual([1, 2]);
  expect((await db.getStoryByLang(1749, 'tr')).title).not.toBe('eski içerik');
  expect(fs.readFileSync(file('.db_version'), 'utf8')).toBe(String(db.DB_VERSION));
  expect(fs.existsSync(file('albor_old.db'))).toBe(false);
};

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockState.dir = `${fs.mkdtempSync(path.join(os.tmpdir(), 'dbReset-'))}/`;
  mockState.asset = ASSET;
  mockState.failCopy = false;
});
afterEach(() => fs.rmSync(mockState.dir, { recursive: true, force: true }));

it('installs the bundled DB on the first launch', async () => {
  const db = await launch();
  expect(await db.getTotalReads()).toBe(0);
  expect((await db.getStoryByLang(1749, 'tr')).title).toBeTruthy();
  expect(fs.existsSync(file('albor_old.db'))).toBe(false);
});

it('keeps the reader\'s records when the content version goes up', async () => {
  await addRecords(await launch());
  oldVersion();
  await expectRecordsKept(await launch());
  await expectRecordsKept(await launch()); // and on a normal start after it
});

it('finishes on the next launch when the update was interrupted', async () => {
  await addRecords(await launch());
  oldVersion();
  mockState.failCopy = true;
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await launch();
  expect(error).toHaveBeenCalled();
  mockState.failCopy = false;
  await expectRecordsKept(await launch());
});

it('still starts when the old file is unreadable', async () => {
  await launch();
  fs.writeFileSync(file('albor.db'), 'not a database');
  oldVersion();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const db = await launch();
  expect((await db.getStoryByLang(1749, 'tr')).title).toBeTruthy();
  expect(await db.getTotalReads()).toBe(0);
});

describe('reading a story again', () => {
  const { localToday, shiftDay } = require('../../utils/localDate');
  const day = (offset) => shiftDay(localToday(), offset);

  it('keeps the earlier day in the streak, one row per story, also after a content update', async () => {
    let db = await launch();
    await db.mergeServerRecords({ reads: [['1749', day(-1)], ['2609', day(-2)]], likes: [], freezes: [] });
    await db.recordRead('1749');
    await db.recordRead('1749');
    const expectKept = async () => {
      expect(await db.getStreak()).toBe(3);
      expect(await db.getLongestStreak()).toBe(3);
      expect(await db.getTotalReads()).toBe(2);
      expect(await db.getTodayReadsCount()).toBe(1);
      expect((await db.getReadHistory(2)).map((item) => item.count)).toEqual([1, 1, 1]);
    };
    await expectKept();
    oldVersion();
    db = await launch();
    await expectKept();
    await db.clearUserReads();
    expect(await db.getStreak()).toBe(0);
  });

  it('keeps both days when the account and the phone differ', async () => {
    const db = await launch();
    await db.recordRead('1749');
    await db.mergeServerRecords({ reads: [['1749', day(-1)]], likes: [], freezes: [] });
    expect(await db.getStreak()).toBe(2);
    expect(await db.getAllUserReads()).toEqual([{ storyId: '1749', readAt: day(0) }]);
  });
});
