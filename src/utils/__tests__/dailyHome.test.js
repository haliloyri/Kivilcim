import {
  STORY_CARD_STATES,
  buildDailyHome,
  getStoryCardState,
  parseDailyPin,
  pickDiscoveryStory,
  pickNextDiscovery,
  pinWithDaily,
  pinWithDiscovery,
  pinWithPrevious,
  remainingMinutes,
  resolveDailyStoryId,
} from '../dailyHome';

const story = (id, extra = {}) => ({ story_id: id, title: `Story ${id}`, description: `Idea ${id}`, ...extra });
const byId = (stories) => new Map(stories.map((item) => [String(item.story_id), item]));
const ids = (stories) => stories.map((item) => item?.story_id);

describe('parseDailyPin', () => {
  it('reads a stored pin and rejects malformed values', () => {
    expect(parseDailyPin('{"day":"2026-12-20","storyId":5,"skipped":[3]}')).toEqual({
      day: '2026-12-20', storyId: '5', completionSeen: false, activeStoryId: null, history: [], seen: [],
    });
    expect(parseDailyPin({ day: '2026-12-20', storyId: 5, activeStoryId: 7, history: [5], seen: [7] })).toMatchObject({
      storyId: '5', activeStoryId: '7', history: ['5'], seen: ['7'],
    });
    // An active story equal to today's story means "today's story on the card".
    expect(parseDailyPin({ day: '2026-12-20', storyId: 5, activeStoryId: 5 }).activeStoryId).toBeNull();
    expect(parseDailyPin('not json')).toBeNull();
    expect(parseDailyPin(null)).toBeNull();
    expect(parseDailyPin('{"day":"2026-12-20"}')).toBeNull();
  });
});

describe('resolveDailyStoryId', () => {
  const candidates = [story(1), story(2), story(3)];

  it('picks the first unread story the reader may open on first use', () => {
    expect(resolveDailyStoryId({ today: 'd1', candidates, readIds: new Set(['1']), canOpen: (id) => id !== '2' })).toBe('3');
  });

  it('keeps today\'s pin after the story is read and after an app restart', () => {
    const pin = parseDailyPin(JSON.stringify({ day: 'd1', storyId: 1 }));
    expect(resolveDailyStoryId({ pin, today: 'd1', candidates, readIds: new Set(['1']) })).toBe('1');
  });

  it('takes a new story on a new day', () => {
    const pin = { day: 'd1', storyId: '1' };
    expect(resolveDailyStoryId({ pin, today: 'd2', candidates, readIds: new Set(['1']) })).toBe('2');
  });

  it('matches the pin by id, so a language change keeps the same story', () => {
    const pin = { day: 'd1', storyId: '2' };
    const english = [story(1, { title: 'One' }), story(2, { title: 'Two' })];
    const exists = (id) => english.some((item) => String(item.story_id) === id);
    expect(resolveDailyStoryId({ pin, today: 'd1', candidates: english, storyExists: exists })).toBe('2');
  });

  it('drops a pin whose story is gone and returns null without data', () => {
    expect(resolveDailyStoryId({ pin: { day: 'd1', storyId: '9' }, today: 'd1', candidates, storyExists: () => false })).toBe('1');
    expect(resolveDailyStoryId({ today: 'd1', candidates: [] })).toBeNull();
  });
});

describe('discovery pin', () => {
  const pin = parseDailyPin({ day: '2026-12-20', storyId: 'D' });

  it('changes only the card, never today\'s story, and walks back without a new pick', () => {
    const a = pinWithDiscovery(pin, 'A');
    const b = pinWithDiscovery(a, 'B');
    const c = pinWithDiscovery(b, 'C');
    expect([a.storyId, b.storyId, c.storyId]).toEqual(['D', 'D', 'D']);
    expect(c.activeStoryId).toBe('C');
    expect(c.history).toEqual(['D', 'A', 'B']);
    expect(c.seen).toEqual(['A', 'B', 'C']);
    const back = pinWithPrevious(c);
    expect(back.activeStoryId).toBe('B');
    expect(back.seen).toEqual(c.seen);
    expect(pinWithPrevious(pinWithPrevious(pinWithPrevious(c))).activeStoryId).toBeNull();
    expect(pinWithPrevious(pin)).toBe(pin);
  });

  it('keeps at least the last 10 stories to go back to', () => {
    let next = pin;
    for (let i = 0; i < 15; i += 1) next = pinWithDiscovery(next, `S${i}`);
    expect(next.history.length).toBeGreaterThanOrEqual(10);
    expect(next.history[next.history.length - 1]).toBe('S13');
  });

  it('brings today\'s story back to the card and lets "previous" return to the discovery', () => {
    const daily = pinWithDaily(pinWithDiscovery(pin, 'A'));
    expect(daily.activeStoryId).toBeNull();
    expect(pinWithPrevious(daily).activeStoryId).toBe('A');
    expect(pinWithDaily(pin)).toBe(pin);
  });
});

describe('getStoryCardState and remainingMinutes', () => {
  it('derives the four states from reading and conversation data', () => {
    expect(getStoryCardState({})).toBe(STORY_CARD_STATES.NOT_STARTED);
    expect(getStoryCardState({ progress: 0.4 })).toBe(STORY_CARD_STATES.IN_PROGRESS);
    expect(getStoryCardState({ isCompleted: true, progress: 0.4 })).toBe(STORY_CARD_STATES.COMPLETED);
    expect(getStoryCardState({ isCompleted: true, isUsed: true })).toBe(STORY_CARD_STATES.USED_IN_CONVERSATION);
    // Using a story never stands in for reading it.
    expect(getStoryCardState({ isUsed: true })).toBe(STORY_CARD_STATES.NOT_STARTED);
  });

  it('rounds the minutes left up and is null without a reading time', () => {
    expect(remainingMinutes(6, 0.6)).toBe(3);
    expect(remainingMinutes(6, 0.99)).toBe(1);
    expect(remainingMinutes(0, 0.5)).toBeNull();
  });
});

describe('pickDiscoveryStory', () => {
  const s = (id, cat, extra = {}) => story(id, { parent_cat_id: cat, parent_cat_raw: `cat${cat}`, ...extra });
  const first = () => 0;

  it('skips the card, today\'s story, read and locked stories', () => {
    const stories = [s(1, 1), s(2, 1), s(3, 1), s(4, 1), s(5, 1)];
    const next = pickDiscoveryStory({
      stories, currentId: '1', dailyId: '2', readIds: new Set(['3']), canOpen: (id) => id !== '4', random: first,
    });
    expect(next.story_id).toBe(5);
  });

  it('returns null when no unread story is left, so the page can say so', () => {
    expect(pickDiscoveryStory({ stories: [s(1, 1), s(2, 1)], currentId: '1', readIds: new Set(['2']) })).toBeNull();
  });

  it('avoids stories already shown today until nothing else is left', () => {
    const stories = [s(1, 1), s(2, 1), s(3, 1)];
    expect(pickDiscoveryStory({ stories, currentId: '1', seenIds: ['2'], random: first }).story_id).toBe(3);
    expect(pickDiscoveryStory({ stories, currentId: '1', seenIds: ['2', '3'], random: first }).story_id).toBe(2);
  });

  it('prefers another topic and book than the card when there is one', () => {
    const stories = [s(1, 1, { source_book_id: 9 }), s(2, 1), s(3, 2, { source_book_id: 9 }), s(4, 2)];
    const next = pickDiscoveryStory({ stories, currentId: '1', storyById: byId(stories), random: first });
    expect(next.story_id).toBe(4);
  });

  it('does not push half-read stories and gives saved ones a lift', () => {
    const stories = [s(1, 1), s(2, 2), s(3, 2), s(4, 2)];
    const next = pickDiscoveryStory({
      stories, currentId: '1', inProgressIds: ['2'], savedIds: ['4'], storyById: byId(stories), random: first,
    });
    expect(next.story_id).toBe(4);
  });

  it('draws from chosen, near and new topics by the configured weights', () => {
    const stories = [s(1, 1), s(2, 1), s(3, 2), s(4, 3)];
    const input = {
      stories, currentId: '1', preferredCategoryIds: [1], categoryStats: { cat2: 4 }, storyById: byId(stories),
      weights: { preferred: 0.6, near: 0.25, unexplored: 0.15 },
    };
    expect(pickDiscoveryStory({ ...input, random: () => 0.1 }).story_id).toBe(2);
    expect(pickDiscoveryStory({ ...input, random: () => 0.7 }).story_id).toBe(3);
    expect(pickDiscoveryStory({ ...input, random: () => 0.95 }).story_id).toBe(4);
    // An empty bucket hands its share to the others.
    expect(pickDiscoveryStory({ ...input, stories: [s(1, 1), s(4, 3)], random: () => 0.1 }).story_id).toBe(4);
  });
});

describe('buildDailyHome', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => story(id));
  const base = { dailyStory: all[0], recommended: all, storyById: byId(all), today: '2026-12-20' };

  it('shows the latest unfinished other story before completion', () => {
    const view = buildDailyHome({ ...base, inProgress: [{ id: '1' }, { id: '5' }, { id: '6' }] });
    expect(view.continueStory.story_id).toBe(5);
    expect(ids(view.picks)).toEqual([2, 3, 4]);
  });

  it('hides the unfinished row when it is today\'s story or there is no record', () => {
    expect(buildDailyHome({ ...base, inProgress: [{ id: '1' }] }).continueStory).toBeNull();
    expect(buildDailyHome({ ...base, inProgress: [] }).continueStory).toBeNull();
  });

  it('never lists a story twice and keeps at most three picks', () => {
    const view = buildDailyHome({ ...base, inProgress: [{ id: '2' }], history: ['7'], readIds: new Set(['7']) });
    const shown = [view.continueStory, ...view.picks, view.recall?.story].map((item) => item.story_id);
    expect(shown).toEqual([2, 3, 4, 5, 7]);
    expect(new Set(shown).size).toBe(shown.length);
  });

  it('has no unfinished row after completion and keeps today\'s compact row out of the lists', () => {
    const view = buildDailyHome({ ...base, isComplete: true, readIds: new Set(['1']), inProgress: [{ id: '5' }] });
    expect(view.continueStory).toBeNull();
    expect(ids(view.picks)).toEqual([2, 3, 4]);
    expect(ids(buildDailyHome({ ...base, dailyStory: all[4], shownIds: ['2'] }).picks)).toEqual([1, 3, 4]);
  });

  it('uses only localized conversation text and shows the life action after completion only', () => {
    const daily = story(1, {
      conversation_thirty_sec: 'Short version',
      conversation_question: 'Ask this?', conversation_question_localized: 1,
    });
    expect(buildDailyHome({ ...base, dailyStory: daily }).lifeAction).toBe('');
    const done = buildDailyHome({ ...base, dailyStory: daily, isComplete: true });
    expect(done).toMatchObject({ hasConversation: true, lifeAction: 'Ask this?' });
    const fallback = { ...daily, conversation_question_localized: 0 };
    expect(buildDailyHome({ ...base, dailyStory: fallback, isComplete: true })).toMatchObject({
      hasConversation: true, lifeAction: '',
    });
    expect(buildDailyHome({ ...base, dailyStory: story(1), isComplete: true }).hasConversation).toBe(false);
  });

  it('hides recall and journey for a new reader', () => {
    const view = buildDailyHome({ ...base, history: [], totalReads: 0 });
    expect(view.recall).toBeNull();
    expect(view.journey).toBeNull();
  });

  it('recalls an older read story other than today\'s, the same one all day', () => {
    const input = { ...base, history: ['1', '6', '7'], readIds: new Set(['1', '6', '7']) };
    const first = buildDailyHome(input).recall;
    expect(['6', '7']).toContain(String(first.story.story_id));
    expect(first.idea).toBe(`Idea ${first.story.story_id}`);
    expect(buildDailyHome(input).recall.story).toBe(first.story);
  });

  it('reports the real total and the most read topic only when known', () => {
    const topicLabels = new Map([['Decision', 'karar verme']]);
    expect(buildDailyHome({ ...base, totalReads: 9, categoryStats: { Decision: 4, Health: 2 }, topicLabels }).journey)
      .toEqual({ count: 9, topic: 'karar verme' });
    expect(buildDailyHome({ ...base, totalReads: 2, categoryStats: {} }).journey).toEqual({ count: 2, topic: null });
  });
});

describe('pickNextDiscovery', () => {
  const stories = [1, 2, 3, 4].map((id) => story(id, { parent_cat_id: id }));
  const pick = (input) => pickNextDiscovery({ stories, random: () => 0, ...input })?.story_id;

  it('stays with stories the reader may open while some are new today', () => {
    expect(pick({ canOpen: (id) => ['1', '2'].includes(id), currentId: 1, seenIds: ['1'] })).toBe(2);
  });

  it('does not go round the opened stories once the free ones are spent', () => {
    const next = pick({ canOpen: (id) => ['1', '2'].includes(id), currentId: 1, seenIds: ['1', '2'] });
    expect([3, 4]).toContain(next);
  });

  it('starts over only when every unread story was shown', () => {
    expect(pick({ canOpen: () => true, currentId: 1, seenIds: ['1', '2', '3', '4'] })).toBeTruthy();
    expect(pick({ canOpen: () => true, readIds: new Set(['1', '2', '3', '4']) })).toBeUndefined();
  });
});
