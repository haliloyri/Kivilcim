import { buildHomePath } from '../homePath';

const story = (id, categoryId) => ({
  story_id: String(id),
  parent_cat_id: categoryId,
  parent_cat: `Category ${categoryId}`,
  title: `Story ${id}`,
  min: 2,
});

const ev = (creditType, storyId, categoryId, day, time = '12:00:00') => ({
  creditType,
  storyId: String(storyId),
  categoryId,
  localDay: day,
  occurredAt: `${day}T${time}.000Z`,
});

const row = (type, current = 0, target = current + 1) => ({
  type,
  current,
  target,
  remaining: Math.max(0, target - current),
  completed: current >= target,
});

const careerFor = (requirementRows, options = {}) => ({
  displayedTitle: 'careerTitle.curious',
  activePath: options.activePath ?? 'exploration',
  nextNode: requirementRows
    ? { requirementRows, hasMeaningfulActivityToday: options.hasMeaningfulActivityToday ?? false }
    : null,
  nextAction: { type: options.actionType ?? 'advance' },
});

const s1 = story('s1', 1);
const s2 = story('s2', 2);
const s3 = story('s3', 3);
const s4 = story('s4', 3);
const s5 = story('s5', 3);
const s6 = story('s6', 4);
const s7 = story('s7', 5);

const base = {
  career: careerFor([row('stories')]),
  careerEvents: [],
  stories: [s1, s2, s3, s4, s5, s6, s7],
  recommended: [s1, s2, s3, s4, s5],
  parentCategories: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id })),
  readIds: new Set(),
  canOpen: () => true,
  isOnline: true,
  today: '2026-12-13',
};

describe('buildHomePath', () => {
  it('returns an empty header for a missing career model', () => {
    expect(buildHomePath({ ...base, career: null }).header).toEqual({ titleKey: null, progress: 0 });
  });

  it('averages capped progress across the next rank requirements', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('stories', 2, 3), row('categories', 3, 2)]),
    });

    expect(result.header.titleKey).toBe('careerTitle.curious');
    expect(result.header.progress).toBeCloseTo(0.8333, 3);
  });

  it('treats a rank without a next node as complete', () => {
    expect(buildHomePath({ ...base, career: careerFor(null) }).header.progress).toBe(1);
  });

  it('uses the first unread openable recommendation when career data is missing', () => {
    const result = buildHomePath({
      ...base,
      career: null,
      recommended: [s1, s2],
      readIds: new Set(['s1']),
    });

    expect(result.step).toMatchObject({ kind: 'story', story: s2, route: null });
  });

  it('returns open_path instead of a locked recommendation when none can open', () => {
    const result = buildHomePath({ ...base, career: null, canOpen: () => false });

    expect(result.step).toMatchObject({ kind: 'open_path', story: null, route: 'ProgressTab' });
  });

  it('chooses the first unread openable recommendation for a missing story requirement', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('stories', 2, 3)]),
      recommended: [s1, s2, s3],
      readIds: new Set(['s1']),
      canOpen: (id) => id !== 's2',
    });

    expect(result.step).toMatchObject({ kind: 'story', missingRequirement: 'stories', remaining: 1, route: null });
    expect(result.step.story.story_id).toBe('s3');
  });

  it('uses an unread category outside the selected recommendations for a category requirement', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('categories')]),
      recommended: [s1],
      stories: [s1, s6],
      parentCategories: [{ id: 1 }, { id: 4 }],
      careerEvents: [ev('H', 's1', 1, '2026-12-10')],
    });

    expect(result.step).toMatchObject({ kind: 'category', story: s6, route: null });
    expect(result.step.story.parent_cat_id).toBe(4);
  });

  it('chooses the newest H story without a D credit for an insight requirement', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('deepInteractions')]),
      careerEvents: [
        ev('H', 's1', 1, '2026-12-10'),
        ev('H', 's2', 2, '2026-12-11'),
        ev('D', 's1', 1, '2026-12-12'),
      ],
    });

    expect(result.step).toMatchObject({ kind: 'insight', story: s2, route: null });
  });

  it('chooses a recent H story without U for an online application requirement', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('applications')]),
      careerEvents: [
        ev('H', 's1', 1, '2026-12-10'),
        ev('H', 's2', 2, '2026-12-11'),
        ev('U', 's1', 1, '2026-12-12'),
      ],
    });

    expect(result.step).toMatchObject({ kind: 'conversation', story: s2, route: null });
  });

  it('skips applications while offline and tries the next missing requirement', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('applications'), row('stories')]),
      careerEvents: [ev('H', 's1', 1, '2026-12-11')],
      isOnline: false,
    });

    expect(result.step).toMatchObject({ kind: 'story', missingRequirement: 'stories', story: s1 });
  });

  it('skips applications when a U event already happened today', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('applications'), row('stories')]),
      careerEvents: [
        ev('H', 's1', 1, '2026-12-12'),
        ev('U', 's1', 1, '2026-12-13'),
      ],
    });

    expect(result.step).toMatchObject({ kind: 'story', missingRequirement: 'stories' });
  });

  it('skips story and category targets after three H credits today', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor(
        [row('categories'), row('stories'), row('activeDays')],
        { hasMeaningfulActivityToday: true },
      ),
      careerEvents: [
        ev('H', 's1', 1, '2026-12-13', '09:00:00'),
        ev('H', 's2', 2, '2026-12-13', '10:00:00'),
        ev('H', 's3', 3, '2026-12-13', '11:00:00'),
      ],
    });

    expect(result.step).toMatchObject({ kind: 'today_complete', missingRequirement: 'activeDays', story: null, route: 'ProgressTab' });
  });

  it('marks a completed active day as today_complete', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('activeDays')], { hasMeaningfulActivityToday: true }),
    });

    expect(result.step).toMatchObject({ kind: 'today_complete', story: null, route: 'ProgressTab' });
  });

  it('uses the story target for an active day that is not complete', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('activeDays')]),
      recommended: [s3],
    });

    expect(result.step).toMatchObject({ kind: 'story', missingRequirement: 'activeDays', story: s3 });
  });

  it('routes a path selection action to CareerPathSelection', () => {
    const result = buildHomePath({ ...base, career: careerFor(null, { actionType: 'choose_path' }) });

    expect(result.step).toMatchObject({ kind: 'choose_path', story: null, route: 'CareerPathSelection' });
  });

  it('routes a completed path action to ProgressTab', () => {
    const result = buildHomePath({ ...base, career: careerFor(null, { actionType: 'path_complete' }) });

    expect(result.step).toMatchObject({ kind: 'path_complete', story: null, route: 'ProgressTab' });
  });

  it('uses the last H category for same-category stories and excludes read stories', () => {
    const result = buildHomePath({
      ...base,
      careerEvents: [ev('H', 's1', 1, '2026-12-10'), ev('H', 's3', 3, '2026-12-12')],
      recommended: [s3, s4, s5, s6],
      readIds: new Set(['s3']),
    });

    expect(result.sameCategory).toEqual({ categoryId: 3, stories: [s4, s5] });
  });

  it('uses the first unread recommendation category when there are no H events', () => {
    const result = buildHomePath({ ...base, recommended: [s1, s2, s3] });

    expect(result.sameCategory.categoryId).toBe(1);
  });

  it('hides the same-category shelf when its first unread story is locked', () => {
    const result = buildHomePath({
      ...base,
      recommended: [s4, s5],
      canOpen: () => false,
    });

    expect(result.sameCategory).toBeNull();
  });

  it('orders new categories and returns at most three openable stories', () => {
    const result = buildHomePath({
      ...base,
      careerEvents: [ev('H', 's1', 1, '2026-12-10')],
      stories: [s1, s2, s3, s4, s5, s6, s7],
      parentCategories: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id })),
      readIds: new Set(['s2']),
    });

    expect(result.newCategories.map((item) => item.categoryId)).toEqual([3, 4, 5]);
    expect(result.newCategories).toHaveLength(3);
  });

  it('hides new categories after every category has been read', () => {
    const result = buildHomePath({
      ...base,
      readIds: new Set(['s1', 's2', 's3', 's4', 's5', 's6', 's7']),
    });

    expect(result.newCategories).toEqual([]);
    expect(result.sameCategory).toBeNull();
  });

  it('returns empty shelves for an empty catalogue', () => {
    const result = buildHomePath({ ...base, stories: [], recommended: [], parentCategories: [] });

    expect(result).toMatchObject({ sameCategory: null, newCategories: [], deepen: [] });
  });

  it('deepens recent H stories with missing credits and excludes the step story', () => {
    const result = buildHomePath({
      ...base,
      career: careerFor([row('activeDays')]),
      careerEvents: [
        ev('H', 's1', 1, '2026-12-10'),
        ev('H', 's2', 2, '2026-12-11'),
        ev('D', 's1', 1, '2026-12-12'),
      ],
      recommended: [s3],
    });

    expect(result.deepen).toEqual([
      { story: s2, action: 'insight' },
      { story: s1, action: 'conversation' },
    ]);
    expect(result.deepen.some((item) => item.story.story_id === result.step.story.story_id)).toBe(false);
  });

  it('does not suggest a conversation while offline', () => {
    const result = buildHomePath({
      ...base,
      careerEvents: [
        ev('H', 's1', 1, '2026-12-10'),
        ev('D', 's1', 1, '2026-12-11'),
      ],
      isOnline: false,
    });

    expect(result.deepen.map((item) => item.action)).toEqual([]);
  });
});
