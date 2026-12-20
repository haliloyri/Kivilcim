import { ACHIEVEMENTS, SLOTS, CATEGORY_SLOTS } from '../catalog';
import { buildCollection, evaluate, isMet } from '../engine';
import { buildMetrics, dayRuns } from '../metrics';

const statsFor = (def, n) => (def.metric === 'readByCategory' ? { readByCategory: { [def.slot]: n } } : { [def.metric]: n });

describe('catalogue', () => {
  test('77 achievements in 37 collection slots: 27 standalone, ten categories of five', () => {
    expect(new Set(ACHIEVEMENTS.map((def) => def.id)).size).toBe(77);
    expect(SLOTS).toHaveLength(37);
    expect(SLOTS.filter((slot) => !CATEGORY_SLOTS.includes(slot))).toHaveLength(27);
    CATEGORY_SLOTS.forEach((slot) => {
      expect(ACHIEVEMENTS.filter((def) => def.slot === slot).map((def) => def.target)).toEqual([1, 5, 10, 25, 50]);
    });
  });
});

describe('thresholds', () => {
  ACHIEVEMENTS.filter((def) => def.metric !== 'all').forEach((def) => {
    test(`${def.id}: one below, at the threshold, and again`, () => {
      expect(evaluate(statsFor(def, def.target - 1)).grant).not.toContain(def.id);
      const at = evaluate(statsFor(def, def.target));
      expect(at.grant).toContain(def.id);
      const repeat = evaluate(statsFor(def, def.target + 1), at.grant);
      expect(repeat.grant).toEqual([]);
      expect(repeat.primary).toBeNull();
    });
  });

  test('Yaşayan Kütüphane needs all three parts; 50 conversations alone give Fikir Elçisi', () => {
    expect(evaluate({ read: 100, categories: 10, used: 49 }).grant).not.toContain('living_library');
    expect(evaluate({ read: 99, categories: 10, used: 50 }).grant).not.toContain('living_library');
    expect(evaluate({ read: 100, categories: 9, used: 50 }).grant).not.toContain('living_library');
    const onlyUsed = evaluate({ used: 50 });
    expect(onlyUsed.grant).toContain('used_50');
    expect(onlyUsed.grant).not.toContain('living_library');
    expect(evaluate({ read: 100, categories: 10, used: 50 }, ['first_read']).primary).toBe('living_library');
  });

  test('categories stay apart: five history reads do not move science', () => {
    const result = evaluate({ readByCategory: { history: 5 } });
    expect(result.grant).toEqual(expect.arrayContaining(['history_1', 'history_5']));
    expect(result.grant.some((id) => id.startsWith('science'))).toBe(false);
  });
});

describe('announcement', () => {
  test('first story with a category medal: one window, İlk Işık in front', () => {
    const result = evaluate({ read: 1, categories: 1, readByCategory: { history: 1 } });
    expect(result.primary).toBe('first_read');
    expect(result.more).toEqual(['history_1']);
  });

  test('fifth philosophy story announces philosophy_5 once and nothing for the same condition again', () => {
    const before = ['first_read', 'pages_5', 'philosophy_1', 'cat_variety_3'];
    const result = evaluate({ read: 5, categories: 3, readByCategory: { philosophy: 5 } }, before);
    expect(result.grant).toEqual(['philosophy_5']);
    expect(result.primary).toBe('philosophy_5');
    expect(result.more).toEqual([]);
    expect(evaluate({ read: 5, categories: 3, readByCategory: { philosophy: 5 } }, [...before, ...result.grant]).grant).toEqual([]);
  });

  test('tenth read opens Hikâye Gezgini, fifth category opens Kâşif, and neither opens the other', () => {
    expect(evaluate({ read: 10 }, ['first_read', 'pages_5']).primary).toBe('explorer');
    expect(evaluate({ read: 10 }).grant).not.toContain('cat_variety_5');
    expect(evaluate({ categories: 5 }, ['cat_variety_3']).primary).toBe('cat_variety_5');
    expect(evaluate({ categories: 5 }).grant).not.toContain('explorer');
  });

  test('several levels of one slot at once: all stored, only the highest announced', () => {
    const result = evaluate({ readByCategory: { science: 10 } });
    expect(result.grant).toEqual(expect.arrayContaining(['science_1', 'science_5', 'science_10']));
    expect([result.primary, ...result.more]).toEqual(['science_10']);
  });

  test('silent mode stores without announcing', () => {
    const result = evaluate({ read: 10, categories: 5 }, [], { mode: 'silent' });
    expect(result.grant.length).toBeGreaterThan(0);
    expect(result.primary).toBeNull();
    expect(result.more).toEqual([]);
  });
});

describe('collection', () => {
  test('one cell per slot with the highest earned level; progress counts slots', () => {
    const collection = buildCollection(['history_1', 'history_5', 'history_10', 'first_read'], { readByCategory: { history: 12 } });
    expect(collection.totalSlots).toBe(37);
    expect(collection.earnedSlots).toBe(2);
    const history = collection.cells.find((cell) => cell.slot === 'history');
    expect(history.shown.id).toBe('history_10');
    expect(history.next.id).toBe('history_25');
    expect(history.progress).toEqual({ current: 12, target: 25 });
    const science = collection.cells.find((cell) => cell.slot === 'science');
    expect(science.earned).toBeNull();
    expect(science.shown.id).toBe('science_1');
  });

  test('unknown or legacy ids never count', () => {
    expect(buildCollection(['cat_master_100', 'share_50']).earnedSlots).toBe(0);
  });
});

describe('metrics', () => {
  const stories = [
    { story_id: '1', parent_cat_id: 10 },
    { story_id: '2', parent_cat_id: 10 },
    { story_id: '3', parent_cat_id: 6 },
  ];

  test('reads are unique ids; each story counts once in its own main category', () => {
    const metrics = buildMetrics({ readIds: new Set(['1', '2', '3', '3']), stories });
    expect(metrics.read).toBe(3);
    expect(metrics.readByCategory).toEqual({ history: 2, science: 1 });
    expect(metrics.categories).toBe(2);
  });

  test('a read without a category is counted as a read and reported, not guessed', () => {
    const metrics = buildMetrics({ readIds: new Set(['1', '99']), stories });
    expect(metrics.read).toBe(2);
    expect(metrics.readByCategory).toEqual({ history: 1 });
    expect(metrics.unmappedReadIds).toEqual(['99']);
  });

  test('a story missing from the catalogue takes its category from its completion event', () => {
    const metrics = buildMetrics({
      readIds: new Set(['77']),
      careerEvents: [{ creditType: 'H', storyId: '77', categoryId: 7, occurredAt: '2026-12-01T10:00:00Z', localDay: '2026-12-01' }],
    });
    expect(metrics.readByCategory).toEqual({ philosophy: 1 });
  });

  test('used: distinct stories with an active Kullandım; copies, shares and removed marks do not count', () => {
    const metrics = buildMetrics({
      variantUsage: [
        { storyId: '1', action: 'mark_used', variantId: 'a' },
        { storyId: '1', action: 'mark_used', variantId: 'b' },
        { storyId: '2', action: 'copy' },
        { storyId: '3', action: 'share_native' },
      ],
    });
    expect(metrics.used).toBe(1);
  });

  test('days use local calendar days: midnight, DST and repeated days', () => {
    // 29 → 30 March crosses the EU DST change; the gap is still one day.
    expect(dayRuns(['2026-03-28', '2026-03-29', '2026-03-30', '2026-03-30'], '2026-03-30')).toEqual({ longest: 3, current: 3 });
    expect(dayRuns(['2026-03-28', '2026-03-30'], '2026-03-30')).toEqual({ longest: 1, current: 1 });
    // A broken run keeps the longest; the current one resets.
    expect(dayRuns(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-10')).toEqual({ longest: 3, current: 0 });
    expect(dayRuns(['2026-12-31', '2027-01-01'], '2027-01-01')).toEqual({ longest: 2, current: 2 });
  });

  test('days come from the local day stored on the event, not from its UTC time', () => {
    const metrics = buildMetrics({
      careerEvents: [
        // 23:30 in Istanbul is still the 1st locally, already the 1st/2nd in UTC.
        { creditType: 'H', storyId: '1', occurredAt: '2026-12-01T20:30:00Z', localDay: '2026-12-01' },
        { creditType: 'H', storyId: '2', occurredAt: '2026-12-01T21:30:00Z', localDay: '2026-12-02' },
        { creditType: 'H', storyId: '3', occurredAt: '2026-12-02T21:30:00Z', localDay: '2026-12-03' },
      ],
      today: '2026-12-03',
    });
    expect(metrics.days).toBe(3);
    expect(isMet({ metric: 'days', target: 3 }, metrics)).toBe(true);
  });
});
