const mockStorage = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key) => Promise.resolve(mockStorage[key] ?? null)),
  setItem: jest.fn((key, value) => {
    mockStorage[key] = value;
    return Promise.resolve();
  }),
}));

jest.mock('../supabase', () => ({
  SUPABASE_LIVE: true,
  supabase: { rpc: jest.fn(), from: jest.fn() },
  getStoredUserId: jest.fn(),
}));

jest.mock('../storyUid', () => ({
  toStoryUid: jest.fn((id) => Promise.resolve(Number(id) < 9000 ? `uid-${id}` : null)),
}));

jest.mock('../connectivity', () => ({
  isOnline: jest.fn(),
  onReconnect: jest.fn(() => () => {}),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, getStoredUserId } from '../supabase';
import { isOnline } from '../connectivity';
import { toStoryUid } from '../storyUid';
import {
  enqueueAndSync, flushOfflineQueue, hasPendingSync, getPendingSyncCount,
} from '../offlineQueue';

const QUEUE_KEY = '@albor_offline_queue_v1';

describe('offline career queue', () => {
  let warnSpy;

  beforeEach(() => {
    Object.keys(mockStorage).forEach((key) => delete mockStorage[key]);
    jest.clearAllMocks();
    getStoredUserId.mockResolvedValue('current-user');
    mockStorage['@albor_local_migrated_v1'] = JSON.stringify({ userId: 'current-user' });
    isOnline.mockResolvedValue(true);
    supabase.rpc.mockResolvedValue({ error: null });
    supabase.from.mockImplementation(() => ({
      delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
      upsert: () => Promise.resolve({ error: null }),
    }));
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => warnSpy.mockRestore());

  it('stamps queued operations with the authenticated owner after a network failure', async () => {
    supabase.rpc.mockResolvedValueOnce({ error: new TypeError('Network request failed') });

    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['first_read'] });

    expect(JSON.parse(mockStorage[QUEUE_KEY])).toEqual([
      expect.objectContaining({
        type: 'upsert_legacy_badges',
        payload: { badgeIds: ['first_read'] },
        ownerUserId: 'current-user',
        queuedAt: expect.any(String),
      }),
    ]);
  });

  it('reports pending sync until the local data was backfilled for this account', async () => {
    expect(await hasPendingSync()).toBe(false);
    mockStorage['@albor_local_migrated_v1'] = JSON.stringify({ userId: 'former-user' });
    expect(await hasPendingSync()).toBe(true);
  });

  it('sends story writes with the server UUID', async () => {
    const upsert = jest.fn(() => Promise.resolve({ error: null }));
    supabase.from.mockImplementation(() => ({ upsert }));

    await enqueueAndSync('add_favorite', { storyId: '9001' }); // not on the server yet
    await enqueueAndSync('add_favorite', { storyId: '7' });

    expect(upsert.mock.calls.map(([row]) => row)).toEqual([{ user_id: 'current-user', story_id: 'uid-7' }]);
    expect(await getPendingSyncCount()).toBe(1); // 9001 waits for the catalogue sync, without blocking 7
  });

  it.each([
    ['conversation_used', 'insight_saved', { source: 'x', clientSubtype: 'conversation_used' }],
    ['voice_recording', 'insight_saved', { source: 'x', clientSubtype: 'voice_recording' }],
    ['story_saved', 'insight_saved', { source: 'x', clientSubtype: 'story_saved' }],
    ['takeaway_saved', 'takeaway_saved', { source: 'x' }],
  ])('sends the career subtype %s under a name the server accepts', async (eventSubtype, sent, metadata) => {
    await enqueueAndSync('record_career_event', { event: { storyId: '7', creditType: 'D', eventSubtype, metadata: { source: 'x' } } });
    expect(supabase.rpc).toHaveBeenCalledWith('record_career_event', expect.objectContaining({
      p_event_subtype: sent, p_metadata_json: metadata,
    }));
  });

  it.each([401, 429, 503])('keeps a write queued on a temporary server failure (%i)', async (status) => {
    supabase.rpc.mockResolvedValueOnce({ error: { message: 'unavailable' }, status });
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
    expect(await getPendingSyncCount()).toBe(1);

    await flushOfflineQueue();
    expect(await getPendingSyncCount()).toBe(0);
  });

  it('retries by itself after a temporary failure', async () => {
    jest.useFakeTimers();
    try {
      supabase.rpc.mockResolvedValueOnce({ error: { message: 'unavailable' }, status: 503 });
      await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
      await jest.advanceTimersByTimeAsync(65 * 1000);
      expect(await getPendingSyncCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('drops a write the server rejects for good', async () => {
    supabase.rpc.mockResolvedValueOnce({ error: { message: 'invalid_credit_type', code: 'P0001' }, status: 400 });
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
    expect(await getPendingSyncCount()).toBe(0);
  });

  it('stores the write before sending it', async () => {
    let storedDuringRequest;
    supabase.rpc.mockImplementationOnce(async () => {
      storedDuringRequest = await getPendingSyncCount();
      return { error: null };
    });
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
    expect(storedDuringRequest).toBe(1);
    expect(await getPendingSyncCount()).toBe(0);
  });

  it('keeps a story write queued when the id map cannot be downloaded', async () => {
    toStoryUid.mockRejectedValueOnce(new Error('stories: TypeError: Network request failed'));

    await enqueueAndSync('record_read', { storyId: '7', readAt: '2026-12-27' });

    expect(await getPendingSyncCount()).toBe(1);
  });

  it('never replays another session’s queued career write', async () => {
    mockStorage[QUEUE_KEY] = JSON.stringify([
      { type: 'upsert_legacy_badges', payload: { badgeIds: ['first_read'] }, ownerUserId: 'former-user', queuedAt: '2026-07-25T09:00:00.000Z' },
    ]);

    await flushOfflineQueue();

    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(JSON.parse(mockStorage[QUEUE_KEY])).toEqual([
      expect.objectContaining({ ownerUserId: 'former-user', type: 'upsert_legacy_badges' }),
    ]);
    expect(AsyncStorage.setItem).toHaveBeenCalled();
  });

  it('includes every career replica in the durable reset operation', async () => {
    await enqueueAndSync('reset_user_data');

    const clearedTables = supabase.from.mock.calls.map(([table]) => table);
    expect(clearedTables).toEqual(expect.arrayContaining([
      'user_career_events',
      'user_career_state',
      'user_career_nodes',
      'user_legacy_badges',
    ]));
  });

  it('marks writes pending without touching the network while offline', async () => {
    isOnline.mockResolvedValue(false);

    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['b'] });

    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(JSON.parse(mockStorage[QUEUE_KEY]).map((i) => i.payload.badgeIds[0])).toEqual(['a', 'b']);
    expect(await hasPendingSync()).toBe(true);
    expect(await getPendingSyncCount()).toBe(2);
  });

  it('does not lose writes fired back to back', async () => {
    isOnline.mockResolvedValue(false);

    await Promise.all(['a', 'b', 'c'].map((id) => enqueueAndSync('upsert_legacy_badges', { badgeIds: [id] })));

    expect(JSON.parse(mockStorage[QUEUE_KEY])).toHaveLength(3);
  });

  it('queues behind pending writes when back online, then sends them in order', async () => {
    isOnline.mockResolvedValue(false);
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['first'] });

    isOnline.mockResolvedValue(true);
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['second'] });
    await flushOfflineQueue();

    expect(supabase.rpc.mock.calls.map(([, args]) => args.p_badge_ids[0])).toEqual(['first', 'second']);
    expect(JSON.parse(mockStorage[QUEUE_KEY])).toEqual([]);
    expect(await hasPendingSync()).toBe(false);
  });

  it('keeps items pending when the reconnect turns out to be offline', async () => {
    isOnline.mockResolvedValue(false);
    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });
    supabase.rpc.mockResolvedValueOnce({ error: new TypeError('Network request failed') });

    await flushOfflineQueue();

    expect(JSON.parse(mockStorage[QUEUE_KEY])).toHaveLength(1);
  });

  it('skips queueing when the device has no session yet', async () => {
    getStoredUserId.mockResolvedValue(null);
    isOnline.mockResolvedValue(false);

    await enqueueAndSync('upsert_legacy_badges', { badgeIds: ['a'] });

    expect(mockStorage[QUEUE_KEY]).toBeUndefined();
  });
});
