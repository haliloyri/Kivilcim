// View model for the "story of the day" home. Pure: no app, storage or date
// state is read here, so every state of the page can be tested on its own.

export const DAILY_STORY_PIN_KEY = '@albor_daily_story_pin';

const idOf = (story) => String(story?.story_id ?? '');
const toId = (item) => String(typeof item === 'object' && item !== null ? item.story_id ?? item.id ?? '' : item ?? '');
const asSet = (value) => (value instanceof Set ? value : new Set(value || []));

// Stable per-day number, so the recall pick does not jump between renders.
const daySeed = (day = '') => [...String(day)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 1_000_003, 7);

/** Reads a stored pin; anything malformed counts as "no pin". */
export const parseDailyPin = (raw) => {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || !value.day || value.storyId == null) return null;
    return {
      day: String(value.day),
      storyId: String(value.storyId),
      skipped: Array.isArray(value.skipped) ? value.skipped.map(String) : [],
      completionSeen: Boolean(value.completionSeen),
    };
  } catch {
    return null;
  }
};

/**
 * Today's story id. A pin from today wins even after the story is read, so the
 * page keeps the same scene once the story is finished. A new day takes the
 * first unread story the reader may open, in the order of `candidates`.
 */
export const resolveDailyStoryId = ({
  pin = null,
  today,
  candidates = [],
  readIds = new Set(),
  canOpen = () => true,
  storyExists = () => true,
} = {}) => {
  if (pin && pin.day === today && storyExists(pin.storyId)) return String(pin.storyId);
  const reads = asSet(readIds);
  const pick = candidates.find((story) => idOf(story) && !reads.has(idOf(story)) && canOpen(idOf(story)));
  return pick ? idOf(pick) : null;
};

/**
 * Another unread story for "Show another story". Stories already skipped today
 * come last, so repeated taps walk the list instead of bouncing between two.
 */
export const nextShuffleStory = ({
  currentId,
  candidates = [],
  readIds = new Set(),
  canOpen = () => true,
  excludeIds = [],
  skipped = [],
} = {}) => {
  const reads = asSet(readIds);
  const excluded = new Set([String(currentId ?? ''), ...excludeIds.map(String)]);
  const pool = candidates.filter((story) => {
    const id = idOf(story);
    return id && !excluded.has(id) && !reads.has(id) && canOpen(id);
  });
  const skippedSet = new Set(skipped.map(String));
  return pool.find((story) => !skippedSet.has(idOf(story))) || pool[0] || null;
};

const topTopic = (categoryStats, topicLabels) => {
  const entries = Object.entries(categoryStats || {}).filter(([, count]) => Number(count) > 0);
  if (!entries.length) return null;
  const [raw] = entries.sort((a, b) => Number(b[1]) - Number(a[1]) || a[0].localeCompare(b[0]))[0];
  return topicLabels?.get?.(raw) || null;
};

/**
 * Everything the home page shows below today's story. A story appears once on
 * the page: each section skips ids an earlier section already used.
 */
export const buildDailyHome = ({
  dailyStory = null,
  isComplete = false,
  recommended = [],
  storyById = new Map(),
  readIds = new Set(),
  inProgress = [],
  history = [],
  agendaPath = null,
  totalReads = 0,
  categoryStats = {},
  topicLabels = new Map(),
  today = '',
} = {}) => {
  const reads = asSet(readIds);
  const used = new Set(dailyStory ? [idOf(dailyStory)] : []);
  const take = (story) => {
    if (story) used.add(idOf(story));
    return story;
  };
  const isFresh = (story) => Boolean(story) && idOf(story) && !used.has(idOf(story));
  const unfinished = () => (inProgress || [])
    .map((entry) => storyById.get(String(entry?.id ?? '')))
    .find((story) => isFresh(story) && !reads.has(idOf(story))) || null;

  const hasConversation = Boolean(dailyStory && (
    dailyStory.conversation_punchline || dailyStory.conversation_thirty_sec || dailyStory.conversation_question
  ));
  // A Turkish line can stand in for a missing translation; show only our own language.
  const conversationOpener = dailyStory?.conversation_punchline_localized
    ? String(dailyStory.conversation_punchline || '').trim()
    : '';
  const lifeAction = isComplete && dailyStory?.conversation_question_localized
    ? String(dailyStory.conversation_question || '').trim()
    : '';

  let continueStory = null;
  let next = null;
  if (!isComplete) {
    continueStory = take(unfinished());
  } else {
    const inPath = (agendaPath?.stories || []).some((entry) => idOf(entry?.story) === idOf(dailyStory));
    const pathNext = inPath && isFresh(agendaPath?.nextStory) && !reads.has(idOf(agendaPath.nextStory))
      ? agendaPath.nextStory
      : null;
    const recommendedNext = recommended.find((story) => isFresh(story) && !reads.has(idOf(story))) || null;
    if (pathNext || recommendedNext) {
      next = { kind: 'next', story: take(pathNext || recommendedNext) };
    } else {
      const fallback = unfinished();
      next = fallback ? { kind: 'continue', story: take(fallback) } : { kind: 'library', story: null };
    }
  }

  const picks = [];
  for (const story of recommended) {
    if (picks.length >= 3) break;
    if (isFresh(story) && !reads.has(idOf(story))) picks.push(take(story));
  }

  const recallPool = [...new Set((history || []).map(toId).filter(Boolean))]
    .map((id) => storyById.get(id))
    .filter((story) => isFresh(story) && String(story.description || '').trim());
  const recallStory = recallPool.length ? take(recallPool[daySeed(today) % recallPool.length]) : null;

  const count = Math.max(0, Number(totalReads) || 0);

  return {
    hasConversation,
    conversationOpener,
    lifeAction,
    continueStory,
    next,
    picks,
    recall: recallStory ? { story: recallStory, idea: String(recallStory.description).trim() } : null,
    journey: count > 0 ? { count, topic: topTopic(categoryStats, topicLabels) } : null,
  };
};
