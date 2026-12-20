jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyLegacyIds, emptyLedger, migrateLedger, verifyMigration } from '../migration';
import { applyEvaluation, dismissPending, mergePending } from '../celebration';
import { activateLedger, BACKUP_KEY, LEDGER_KEY, loadLedger, saveLedger } from '../store';
import { buildCollection } from '../engine';

const LEGACY = {
  ownerId: 'local',
  seenIds: ['first_read', 'explorer', 'philosopher', 'cat_master_5', 'cat_master_100', 'save_10', 'share_20', 'storyteller', 'mystery_badge'],
  pendingIds: ['sohbet'],
  serverIds: ['ilk-isik', 'kasif'],
  counterIds: ['share_1'],
  yolumIds: ['rota'],
  categoryStats: { Philosophy: 6, History: 2 },
  favorites: ['10', '11'],
  firstReadAt: '2026-11-02T08:00:00.000Z',
  now: '2026-12-20T10:00:00.000Z',
};

describe('legacy mapping', () => {
  const { ledger, missing } = migrateLedger(null, LEGACY);

  test('renamed ids land on their current id and keep every original id', () => {
    expect(ledger.earned.first_read).toEqual(expect.objectContaining({ at: '2026-11-02T08:00:00.000Z' }));
    expect(ledger.earned.first_read.from).toEqual(expect.arrayContaining(['first_read', 'ilk-isik']));
    expect(ledger.earned.cat_variety_5.from).toEqual(['kasif']);
    expect(ledger.earned.icebreaker.from).toEqual(['sohbet']);
    expect(ledger.earned.philosophy_5.from).toEqual(['philosopher', 'cat_master_5']);
    expect(ledger.earned.explorer).toBeTruthy();
    expect(ledger.earned.storyteller).toBeTruthy();
    expect(ledger.earned.rota).toBeTruthy();
    expect(ledger.earned.share_1).toBeTruthy();
  });

  test('retired awards stay as history, unknown ids are reported, nothing goes missing', () => {
    expect(Object.keys(ledger.archive).sort()).toEqual(['cat_master_100', 'save_10', 'share_20']);
    expect(ledger.unmatched).toEqual(['mystery_badge']);
    expect(missing).toEqual([]);
  });

  test('cat_master without provable category is archived, not guessed', () => {
    const next = applyLegacyIds(emptyLedger(), ['cat_master_10'], { categoryStats: { Philosophy: 6 } });
    expect(Object.keys(next.earned)).toEqual([]);
    expect(next.archive.cat_master_10).toBeTruthy();
  });

  test('cat_master with several qualifying categories binds each', () => {
    const next = applyLegacyIds(emptyLedger(), ['cat_master_5'], { categoryStats: { Philosophy: 6, Tarih: 5, Science: 4 } });
    expect(Object.keys(next.earned).sort()).toEqual(['history_5', 'philosophy_5']);
  });

  test('legacy and archived awards never raise collection progress beyond their current slots', () => {
    const collection = buildCollection(Object.keys(ledger.earned));
    expect(collection.earnedSlots).toBe(Object.keys(ledger.earned).length);
  });

  test('a second run changes nothing: ids, dates, route, celebrations', () => {
    const withRoute = { ...ledger, pending: null };
    const again = migrateLedger(withRoute, LEGACY);
    expect(again.migrated).toBe(false);
    expect(again.ledger).toBe(withRoute);
  });

  test('verifyMigration finds a lost id', () => {
    expect(verifyMigration(emptyLedger(), ['first_read'])).toEqual(['first_read']);
  });
});

describe('backfill and celebration', () => {
  const now = '2026-12-20T10:00:00.000Z';

  test('silent backfill grants without dates or celebrations, even for 77 awards', () => {
    const stats = { read: 100, categories: 10, used: 50, days: 100, saved: 100, shared: 10, routes: 5, readByCategory: Object.fromEntries(['finance', 'psychology', 'leadership', 'health', 'growth', 'science', 'philosophy', 'communication', 'productivity', 'history'].map((slot) => [slot, 50])) };
    const { ledger, granted } = applyEvaluation(emptyLedger(), stats, { mode: 'silent', now });
    expect(granted).toHaveLength(77);
    expect(ledger.pending).toBeNull();
    expect(Object.values(ledger.earned).every((entry) => entry.at === null && entry.source === 'backfill')).toBe(true);
  });

  test('a real event stores the award and its celebration in one ledger', () => {
    const { ledger } = applyEvaluation(emptyLedger(), { read: 1, categories: 1, readByCategory: { history: 1 } }, { mode: 'event', now });
    expect(ledger.earned.first_read).toEqual({ at: now, source: 'event' });
    expect(ledger.pending).toEqual(expect.objectContaining({ primary: 'first_read', more: ['history_1'] }));
    // Reopening re-evaluates the same counters: no second award, same celebration.
    const again = applyEvaluation(ledger, { read: 1, categories: 1, readByCategory: { history: 1 } }, { mode: 'event', now });
    expect(again.granted).toEqual([]);
    expect(again.ledger.pending.txId).toBe(ledger.pending.txId);
  });

  test('an award earned before the window opens joins it; a slot keeps its highest level', () => {
    const pending = mergePending(null, ['history_1'], { now });
    const merged = mergePending(pending, ['history_5', 'rota'], { now });
    expect(merged.txId).toBe(pending.txId);
    expect(merged.primary).toBe('rota');
    expect(merged.more).toEqual(['history_5']);
  });

  test('dismiss clears only the celebration that was shown', () => {
    const { ledger } = applyEvaluation(emptyLedger(), { read: 1 }, { mode: 'event', now });
    expect(dismissPending(ledger, 'other').pending).toBeTruthy();
    const closed = dismissPending(ledger, ledger.pending.txId);
    expect(closed.pending).toBeNull();
    expect(closed.earned.first_read).toBeTruthy();
  });
});

describe('store', () => {
  beforeEach(() => AsyncStorage.clear());

  test('activation keeps a backup, switches only after reading the candidate back, and loads it', async () => {
    const { ledger } = migrateLedger(null, LEGACY);
    await expect(activateLedger(ledger, { seen: LEGACY.seenIds })).resolves.toBe(true);
    expect(JSON.parse(await AsyncStorage.getItem(BACKUP_KEY)).seen).toEqual(LEGACY.seenIds);
    expect(await loadLedger()).toEqual(ledger);
    // A second activation never overwrites the first backup.
    await activateLedger(ledger, { seen: ['changed'] });
    expect(JSON.parse(await AsyncStorage.getItem(BACKUP_KEY)).seen).toEqual(LEGACY.seenIds);
  });

  test('a failed write leaves the active ledger untouched', async () => {
    const { ledger } = migrateLedger(null, LEGACY);
    await saveLedger(ledger);
    const spy = jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await expect(activateLedger({ ...ledger, earned: {} }, {})).resolves.toBe(false);
    spy.mockRestore();
    expect(await loadLedger()).toEqual(ledger);
    expect(await AsyncStorage.getItem(LEDGER_KEY)).toBe(JSON.stringify(ledger));
  });
});
