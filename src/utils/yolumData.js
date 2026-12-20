import { toLocalDay } from './localDate';
import { ROUTE_SIZE } from '../constants/yolumRoutes';

// Pure view models for the Yolum tab. Nothing here reads app or date state.

const idOf = (story) => String(story?.story_id ?? story?.id ?? '');
const eventStoryId = (event) => String(event?.storyId ?? event?.story_id ?? '');
const eventType = (event) => event?.creditType ?? event?.credit_type;
const eventTime = (event) => String(event?.occurredAt ?? event?.occurred_at ?? '');

/** Every story the reader finished, from all of the app's read records. */
export const collectReadIds = ({ history = [], readCountsByStory = {}, completedStories = [], careerEvents = [] } = {}) => new Set([
  ...(history || []).map((item) => String(typeof item === 'object' ? item?.story_id ?? item?.id ?? '' : item)),
  ...Object.entries(readCountsByStory || {}).filter(([, count]) => Number(count) > 0).map(([id]) => String(id)),
  ...(completedStories || []).map(String),
  ...(careerEvents || []).filter((event) => eventType(event) === 'H').map(eventStoryId),
].filter(Boolean));

/** Totals over the whole reading history. Re-reads and language changes cannot raise them: ids are unique. */
export const buildStats = ({ stories = [], readIds = new Set() } = {}) => {
  const topics = new Set();
  const books = new Set();
  let count = 0;
  let cases = 0;
  (stories || []).forEach((story) => {
    if (!readIds.has(idOf(story))) return;
    count += 1;
    const topic = story.parent_cat_id ?? story.parent_cat_raw ?? story.parent_cat;
    if (topic != null && topic !== '') topics.add(String(topic));
    if (story.is_case === true || Number(story.is_case) === 1) cases += 1;
    else if (story.source_book_id != null && story.source_book_id !== '') books.add(String(story.source_book_id));
  });
  return { stories: count, topics: topics.size, books: books.size, cases };
};

/**
 * One route as ordered steps. The first unread step is `next`; steps read out
 * of order stay `completed` after it. `lineUntil` is the last index the filled
 * line may reach, so out-of-order reads never look like unbroken progress.
 */
export const buildRoute = ({ route, stories = [], readIds = new Set(), inProgressIds = new Set(), size = ROUTE_SIZE } = {}) => {
  if (!route) return null;
  const cats = new Set(route.cats);
  // Oldest first by id: a newly published story never reorders a route in progress.
  const routeStories = (stories || [])
    .filter((story) => cats.has(story.cat))
    .sort((a, b) => Number(idOf(a)) - Number(idOf(b)))
    .slice(0, size);
  const nextIndex = routeStories.findIndex((story) => !readIds.has(idOf(story)));
  const steps = routeStories.map((story, index) => ({
    story,
    status: readIds.has(idOf(story)) ? 'completed' : index === nextIndex ? 'next' : 'upcoming',
    partial: !readIds.has(idOf(story)) && inProgressIds.has(idOf(story)),
  }));
  return {
    id: route.id,
    icon: route.icon,
    steps,
    nextIndex,
    lineUntil: nextIndex === -1 ? steps.length - 1 : nextIndex,
    empty: steps.length === 0,
    complete: steps.length > 0 && nextIndex === -1,
  };
};

/**
 * Compatibility export for older callers: the achievement collection that
 * features/achievements computed once, split into earned and upcoming cells.
 * It never evaluates a threshold itself.
 */
export const buildBadges = ({ collection } = {}) => {
  const cells = collection?.cells || [];
  return { earned: cells.filter((cell) => cell.earned), upcoming: cells.filter((cell) => !cell.earned) };
};

const mondayOf = (date) => {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return day;
};

/**
 * Finished stories, newest first, in three local-date groups. Each story is
 * listed once, under its latest read. Reads without a dated event go last.
 */
export const buildHistory = ({ stories = [], readIds = new Set(), careerEvents = [], topicId = null, now = new Date() } = {}) => {
  const latest = new Map();
  (careerEvents || []).forEach((event) => {
    if (eventType(event) !== 'H') return;
    const id = eventStoryId(event);
    const time = eventTime(event);
    if (id && time > (latest.get(id)?.time || '')) {
      latest.set(id, { time, day: event?.localDay ?? event?.local_day ?? toLocalDay(time) });
    }
  });

  const all = (stories || [])
    .filter((story) => readIds.has(idOf(story)))
    .map((story) => ({ story, time: latest.get(idOf(story))?.time || '', day: latest.get(idOf(story))?.day || '' }))
    .sort((a, b) => b.time.localeCompare(a.time));

  const topics = [];
  const seenTopics = new Set();
  all.forEach(({ story }) => {
    const id = String(story.parent_cat_id ?? '');
    if (!id || seenTopics.has(id)) return;
    seenTopics.add(id);
    topics.push({ id, name: story.parent_cat || '' });
  });

  const entries = topicId == null ? all : all.filter(({ story }) => String(story.parent_cat_id ?? '') === String(topicId));
  const today = toLocalDay(now);
  const weekStart = toLocalDay(mondayOf(now));
  const groups = { today: [], thisWeek: [], earlier: [] };
  entries.forEach((entry) => {
    if (entry.day && entry.day === today) groups.today.push(entry.story);
    else if (entry.day && entry.day >= weekStart && entry.day < today) groups.thisWeek.push(entry.story);
    else groups.earlier.push(entry.story);
  });
  return { ...groups, total: entries.length, allTotal: all.length, topics };
};
