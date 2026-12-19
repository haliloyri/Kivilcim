const mockStore = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key) => (key in mockStore ? mockStore[key] : null)),
  setItem: jest.fn(async (key, value) => { mockStore[key] = value; }),
}));

import {
  FREE_NARRATION_LIMIT,
  FREE_NARRATIONS_STORAGE_KEY,
  canStartNarration,
  getFreeNarrationsUsed,
  recordFreeNarration,
} from '../narrationQuota';

beforeEach(() => {
  Object.keys(mockStore).forEach((key) => delete mockStore[key]);
});

describe('narration quota', () => {
  it('gives free users three listens', () => {
    expect(FREE_NARRATION_LIMIT).toBe(3);
    expect(canStartNarration({ isPremium: false, used: 0 })).toBe(true);
    expect(canStartNarration({ isPremium: false, used: 2 })).toBe(true);
    expect(canStartNarration({ isPremium: false, used: 3 })).toBe(false);
  });

  it('never limits premium users', () => {
    expect(canStartNarration({ isPremium: true, used: 99 })).toBe(true);
  });

  it('treats a corrupt stored count as zero', async () => {
    mockStore[FREE_NARRATIONS_STORAGE_KEY] = 'not-a-number';
    await expect(getFreeNarrationsUsed()).resolves.toBe(0);
  });

  it('persists each recorded listen', async () => {
    await expect(getFreeNarrationsUsed()).resolves.toBe(0);
    await recordFreeNarration();
    await recordFreeNarration();
    await expect(getFreeNarrationsUsed()).resolves.toBe(2);
    await recordFreeNarration();
    const used = await getFreeNarrationsUsed();
    expect(canStartNarration({ isPremium: false, used })).toBe(false);
  });
});
