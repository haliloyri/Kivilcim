import { insertAdSlots, isAdSlot } from '../adSlots';

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const slot = (n) => ({ adSlot: true, key: `ad-${n}` });

describe('insertAdSlots', () => {
  it('inserts a slot after every Nth item', () => {
    expect(insertAdSlots(range(12), 5, 3)).toEqual([
      1, 2, 3, 4, 5, slot(1), 6, 7, 8, 9, 10, slot(2), 11, 12,
    ]);
  });

  it('adds no trailing slot when the list ends on a multiple', () => {
    expect(insertAdSlots(range(10), 5, 3)).toEqual([1, 2, 3, 4, 5, slot(1), 6, 7, 8, 9, 10]);
  });

  it('adds nothing to a list shorter than every', () => {
    expect(insertAdSlots([1, 2, 3], 5, 3)).toEqual([1, 2, 3]);
  });

  it('caps the number of slots', () => {
    const out = insertAdSlots(range(30), 5, 2);
    expect(out.filter(isAdSlot)).toHaveLength(2);
    expect(out).toHaveLength(32);
  });

  it('returns the input unchanged for every < 1, max < 1 and an empty list', () => {
    expect(insertAdSlots(range(8), 0, 3)).toEqual(range(8));
    expect(insertAdSlots(range(8), 5, 0)).toEqual(range(8));
    expect(insertAdSlots([], 5, 3)).toEqual([]);
  });
});

describe('isAdSlot', () => {
  it('is true only for slot entries', () => {
    expect(isAdSlot(slot(1))).toBe(true);
    expect(isAdSlot(7)).toBe(false);
    expect(isAdSlot({ story_id: 'a' })).toBe(false);
    expect(isAdSlot(undefined)).toBe(false);
  });
});
