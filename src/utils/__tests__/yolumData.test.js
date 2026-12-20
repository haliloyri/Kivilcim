import {
  buildBadges, buildHistory, buildRoute, buildStats, collectReadIds,
} from '../yolumData';
import { buildCollection } from '../../features/achievements/engine';

const story = (id, cat, extra = {}) => ({ story_id: String(id), title: `S${id}`, cat, parent_cat_id: extra.topic ?? 1, parent_cat: `T${extra.topic ?? 1}`, source_book_id: extra.book ?? id, ...extra });
const ROUTE = { id: 'lead', icon: 'Users', cats: ['Liderlik'] };
const five = [5, 3, 1, 4, 2].map((id) => story(id, 'Liderlik'));
const h = (storyId, occurredAt, localDay) => ({ creditType: 'H', storyId: String(storyId), occurredAt, localDay });

describe('collectReadIds and buildStats', () => {
  test('a re-read or a repeated completion event never raises the totals', () => {
    const readIds = collectReadIds({
      history: ['1', '1'],
      readCountsByStory: { 1: 3, 2: 0 },
      completedStories: ['1'],
      careerEvents: [h(1, '2026-01-01T10:00:00Z', '2026-01-01'), h(1, '2026-01-02T10:00:00Z', '2026-01-02'), { creditType: 'D', storyId: '9' }],
    });
    expect([...readIds]).toEqual(['1']);
    expect(buildStats({ stories: five, readIds })).toEqual({ stories: 1, topics: 1, books: 1, cases: 0 });
  });

  test('counts unique topics and books, and cases apart from books', () => {
    const stories = [story(1, 'A', { topic: 1, book: 7 }), story(2, 'A', { topic: 1, book: 7 }), story(3, 'B', { topic: 2, book: 8, is_case: true })];
    expect(buildStats({ stories, readIds: new Set(['1', '2', '3']) })).toEqual({ stories: 3, topics: 2, books: 1, cases: 1 });
  });
});

describe('buildRoute', () => {
  test('orders by id; the first unread stop is next', () => {
    const route = buildRoute({ route: ROUTE, stories: five, readIds: new Set(['1']) });
    expect(route.steps.map((step) => [step.story.story_id, step.status])).toEqual([
      ['1', 'completed'], ['2', 'next'], ['3', 'upcoming'], ['4', 'upcoming'], ['5', 'upcoming'],
    ]);
    expect(route.complete).toBe(false);
  });

  test('a stop read out of order is completed but the line stops at the next stop', () => {
    const route = buildRoute({ route: ROUTE, stories: five, readIds: new Set(['1', '4']) });
    expect(route.steps[3].status).toBe('completed');
    expect(route.nextIndex).toBe(1);
    expect(route.lineUntil).toBe(1);
  });

  test('a half-read next stop is marked partial', () => {
    const route = buildRoute({ route: ROUTE, stories: five, readIds: new Set(), inProgressIds: new Set(['1']) });
    expect(route.steps[0]).toMatchObject({ status: 'next', partial: true });
  });

  test('is complete only when the last stop is read; an empty route is never complete', () => {
    expect(buildRoute({ route: ROUTE, stories: five, readIds: new Set(['1', '2', '3', '4']) }).complete).toBe(false);
    expect(buildRoute({ route: ROUTE, stories: five, readIds: new Set(['1', '2', '3', '4', '5']) }).complete).toBe(true);
    const empty = buildRoute({ route: ROUTE, stories: [], readIds: new Set(['1']) });
    expect(empty).toMatchObject({ empty: true, complete: false });
  });

  test('keeps to the route size', () => {
    expect(buildRoute({ route: ROUTE, stories: five, readIds: new Set(), size: 2 }).steps).toHaveLength(2);
  });
});

describe('buildBadges (compatibility)', () => {
  test('splits the shared achievement collection without evaluating thresholds itself', () => {
    const collection = buildCollection(['first_read', 'history_1', 'history_5'], { read: 5 });
    const { earned, upcoming } = buildBadges({ collection });
    expect(earned.map((cell) => cell.slot)).toEqual(['first_read', 'history']);
    expect(earned.find((cell) => cell.slot === 'history').shown.id).toBe('history_5');
    expect(earned.length + upcoming.length).toBe(37);
    expect(buildBadges()).toEqual({ earned: [], upcoming: [] });
  });
});

describe('buildHistory', () => {
  // Wednesday 2026-12-16, local time.
  const now = new Date(2026, 11, 16, 12, 0, 0);
  const stories = [story(1, 'A', { topic: 1 }), story(2, 'A', { topic: 2 }), story(3, 'A', { topic: 1 }), story(4, 'A', { topic: 3 })];
  const careerEvents = [
    h(1, '2026-12-01T09:00:00Z', '2026-12-01'),
    h(1, '2026-12-16T09:00:00Z', '2026-12-16'),
    h(2, '2026-12-14T09:00:00Z', '2026-12-14'),
    h(3, '2026-12-13T09:00:00Z', '2026-12-13'),
  ];
  const readIds = new Set(['1', '2', '3', '4']);
  const ids = (list) => list.map((item) => item.story_id);

  test('groups by local day, newest first, each story once under its latest read', () => {
    const history = buildHistory({ stories, readIds, careerEvents, now });
    expect(ids(history.today)).toEqual(['1']);
    expect(ids(history.thisWeek)).toEqual(['2']);
    expect(ids(history.earlier)).toEqual(['3', '4']);
    expect(history.total).toBe(4);
  });

  test('the topic filter changes the list and the total together', () => {
    const history = buildHistory({ stories, readIds, careerEvents, topicId: '1', now });
    expect(history.total).toBe(2);
    expect(history.allTotal).toBe(4);
    expect(history.topics.map((topic) => topic.id)).toEqual(['1', '2', '3']);
    expect(buildHistory({ stories, readIds, careerEvents, topicId: '99', now }).total).toBe(0);
  });
});
