const mockStorage = {};
let mockTables;
let mockProfile;
const mockDb = { mergeServerRecords: jest.fn(), setSelectedCategories: jest.fn() };
const mockUserDb = {
  recordCareerEvent: jest.fn(), awardCareerNodes: jest.fn(), markCareerNodeSeen: jest.fn(), upsertCareerState: jest.fn(),
  replaceLegacyBadgeIds: jest.fn(), getCareerState: async () => ({}), getLegacyBadgeIds: async () => ['b1'],
};
let mockCareer;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key) => mockStorage[key] ?? null,
  setItem: async (key, value) => { mockStorage[key] = value; },
}));
jest.mock('../supabase', () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: mockProfile, error: null }) }) }) }) },
  selectAllRows: async (table) => {
    if (mockTables[table] instanceof Error) throw mockTables[table];
    return mockTables[table] ?? [];
  },
  getCareerSnapshotFromServer: async () => mockCareer,
}));
jest.mock('../storyUid', () => ({
  ensureStoryUids: async () => {},
  toLocalStoryId: async (uid) => (uid.startsWith('uid-') ? uid.slice(4) : null),
}));
jest.mock('../../db/db', () => mockDb);
jest.mock('../../db/userDb', () => mockUserDb);

const { restoreFromServer } = require('../restoreFromServer');
const stored = (key) => JSON.parse(mockStorage[key]);

beforeEach(() => {
  jest.clearAllMocks();
  Object.keys(mockStorage).forEach((key) => delete mockStorage[key]);
  mockTables = {};
  mockProfile = { onboarded: false, preferences: {} };
  mockCareer = { events: [], nodes: [], state: null, legacyBadgeIds: [] };
});

it('leaves this phone alone when the account is new', async () => {
  await expect(restoreFromServer('u1')).resolves.toBe(false);
  expect(mockStorage).toEqual({});
  expect(mockDb.mergeServerRecords).not.toHaveBeenCalled();
});

it('joins saved stories and collections, and skips unknown stories', async () => {
  mockStorage['@albor_favorites'] = '["1","2"]';
  mockStorage['@albor_favorite_collections'] = '{"saved_for_later":["5"]}';
  mockTables = {
    user_favorites: [{ story_id: 'uid-2' }, { story_id: 'uid-3' }, { story_id: 'unknown' }],
    user_collections: [{ collection_id: 'saved_for_later', story_id: 'uid-6' }],
    user_reads: [{ story_id: 'uid-9', read_at: '2026-12-01' }],
  };
  await expect(restoreFromServer('u1')).resolves.toBe(true);
  expect(stored('@albor_favorites')).toEqual(['1', '2', '3']);
  expect(stored('@albor_favorite_collections')).toEqual({ saved_for_later: ['5', '6'] });
  expect(mockDb.mergeServerRecords.mock.calls[0][0].reads).toEqual([['9', '2026-12-01']]);
  expect(mockDb.setSelectedCategories).not.toHaveBeenCalled();
});

it('takes name, topics and preferences from the account, and the larger counters', async () => {
  mockStorage['@albor_share_count'] = '7';
  mockStorage['@albor_user_profile'] = '{"displayName":"New"}';
  mockProfile = { display_name: 'Ada', onboarded: true, preferences: { reminderHour: 8 }, share_count: 3, streak_freeze_credits: 2 };
  mockTables = { user_selected_categories: [{ category_id: 4 }] };
  await restoreFromServer('u1');
  expect(stored('@albor_user_profile')).toEqual({ displayName: 'Ada' });
  expect(stored('@albor_preferences')).toEqual({ reminderHour: 8 });
  expect(stored('@albor_share_count')).toBe(7);
  expect(stored('@albor_streak_freeze_credits')).toBe(2);
  expect(mockDb.setSelectedCategories).toHaveBeenCalledWith('default', [4]);
});

it('does not list a use twice when both sides have it', async () => {
  const row = { story_id: 'uid-1', variant_type: 'x', variant_id: 'v', variant_key: 'k', action: 'copy', used_at: '2026-12-02T10:00:01Z' };
  mockStorage['@albor_variant_usage'] = JSON.stringify([{ storyId: '1', variantType: 'x', variantId: 'v', variantKey: 'k', action: 'copy', usedAt: '2026-12-02T10:00:00Z' }]);
  mockTables = { user_variant_usage: [row, { ...row, story_id: 'uid-2' }] };
  await restoreFromServer('u1');
  expect(stored('@albor_variant_usage').map((u) => u.storyId)).toEqual(['2', '1']);
});

it('throws, without touching this phone, when records cannot be read', async () => {
  mockTables = { user_favorites: [{ story_id: 'uid-2' }], user_reads: new Error('Network request failed') };
  await expect(restoreFromServer('u1')).rejects.toThrow('Network');
  mockTables = {};
  mockCareer = null;
  await expect(restoreFromServer('u1')).rejects.toThrow('career');
  expect(mockStorage).toEqual({});
});
