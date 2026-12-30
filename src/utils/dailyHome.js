// View model for the "story of the day" home. Pure: no app, storage or date
// state is read here, so every state of the page can be tested on its own.

export const DAILY_STORY_PIN_KEY = '@albor_daily_story_pin';

const idOf = (story) => String(story?.story_id ?? '');
const toId = (item) => String(typeof item === 'object' && item !== null ? item.story_id ?? item.id ?? '' : item ?? '');
const asSet = (value) => (value instanceof Set ? value : new Set(value || []));

// Stable per-day number, so the recall pick does not jump between renders.
const daySeed = (day = '') => [...String(day)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 1_000_003, 7);

const idList = (value, limit) => (Array.isArray(value) ? value.map(String).filter(Boolean).slice(-limit) : []);

/** How many earlier stories "Previous story" can step back through. */
export const DISCOVERY_HISTORY_LIMIT = 20;
const DISCOVERY_SEEN_LIMIT = 200;

/**
 * Reads a stored pin; anything malformed counts as "no pin". Besides today's
 * story (`storyId`, never changed by discovery) it holds the discovery view of
 * that day: the story on the card (`activeStoryId`, null for today's story),
 * the stories "Previous story" steps back through, and the stories discovery
 * has already shown today. A new day starts from an empty pin, which resets
 * the discovery view; reading and conversation state live elsewhere.
 */
export const parseDailyPin = (raw) => {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || !value.day || value.storyId == null) return null;
    const storyId = String(value.storyId);
    const active = value.activeStoryId == null ? null : String(value.activeStoryId);
    return {
      day: String(value.day),
      storyId,
      completionSeen: Boolean(value.completionSeen),
      activeStoryId: active && active !== storyId ? active : null,
      history: idList(value.history, DISCOVERY_HISTORY_LIMIT),
      seen: idList(value.seen, DISCOVERY_SEEN_LIMIT),
    };
  } catch {
    return null;
  }
};

/** The pin after discovery put `nextId` on the card. Today's story stays as it is. */
export const pinWithDiscovery = (pin, nextId) => {
  const currentId = pin.activeStoryId || pin.storyId;
  const next = String(nextId);
  return {
    ...pin,
    activeStoryId: next === pin.storyId ? null : next,
    history: [...pin.history, currentId].slice(-DISCOVERY_HISTORY_LIMIT),
    seen: [...new Set([...pin.seen, next])].slice(-DISCOVERY_SEEN_LIMIT),
  };
};

/** The pin after "Previous story": the last story in the history, no new pick. */
export const pinWithPrevious = (pin) => {
  if (!pin.history.length) return pin;
  const previous = pin.history[pin.history.length - 1];
  return { ...pin, activeStoryId: previous === pin.storyId ? null : previous, history: pin.history.slice(0, -1) };
};

/** The pin after the compact "Today's story" row: today's story back on the card. */
export const pinWithDaily = (pin) => {
  if (!pin.activeStoryId) return pin;
  return { ...pin, activeStoryId: null, history: [...pin.history, pin.activeStoryId].slice(-DISCOVERY_HISTORY_LIMIT) };
};

export const STORY_CARD_STATES = {
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  USED_IN_CONVERSATION: 'USED_IN_CONVERSATION',
};

/** The card state of one story, from reading and conversation data kept apart. */
export const getStoryCardState = ({ isCompleted = false, progress = 0, isUsed = false } = {}) => {
  if (isCompleted) return isUsed ? STORY_CARD_STATES.USED_IN_CONVERSATION : STORY_CARD_STATES.COMPLETED;
  return Number(progress) > 0 ? STORY_CARD_STATES.IN_PROGRESS : STORY_CARD_STATES.NOT_STARTED;
};

/** Minutes left of a story read to `progress` (0–1), or null without a reading time. */
export const remainingMinutes = (minutes, progress) => {
  const total = Number(minutes);
  if (!(total > 0)) return null;
  return Math.max(1, Math.ceil(total * (1 - Math.max(0, Math.min(1, Number(progress) || 0)))));
};

/**
 * Share of discovery picks from the reader's chosen topics, from topics close
 * to what they read, and from topics they have not read yet. Buckets without
 * stories are skipped and the others share their weight.
 */
export const DISCOVERY_WEIGHTS = { preferred: 0.6, near: 0.25, unexplored: 0.15 };

const categoryOf = (story) => String(story?.parent_cat_id ?? '');
const bookOf = (story) => String(story?.source_book_id ?? '');

const pickWeighted = (entries, random) => {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [key, weight] of entries) {
    roll -= weight;
    if (roll < 0) return key;
  }
  return entries[entries.length - 1][0];
};

/**
 * The next story for "Another story" / "Discover a new story", or null when
 * the reader has no unread story left that they may open.
 *
 * Only unread stories the reader may open, other than the one on the card and
 * today's story. Stories discovery already showed today come back only when
 * nothing else is left. Inside the chosen topic bucket a story loses points
 * for the card's topic or book, for being shown recently and for being half
 * read, and gains a point for being saved for later; ties are broken at random.
 */
export const pickDiscoveryStory = ({
  stories = [],
  currentId = null,
  dailyId = null,
  readIds = new Set(),
  canOpen = () => true,
  seenIds = [],
  recentIds = [],
  inProgressIds = [],
  savedIds = [],
  preferredCategoryIds = [],
  categoryStats = {},
  storyById = new Map(),
  weights = DISCOVERY_WEIGHTS,
  random = Math.random,
} = {}) => {
  const reads = asSet(readIds);
  const blocked = new Set([String(currentId ?? ''), String(dailyId ?? '')]);
  const open = stories.filter((story) => {
    const id = idOf(story);
    return id && !blocked.has(id) && !reads.has(id) && canOpen(id);
  });
  if (!open.length) return null;

  const seen = asSet((seenIds || []).map(String));
  const fresh = open.filter((story) => !seen.has(idOf(story)));
  const pool = fresh.length ? fresh : open;

  const preferred = new Set((preferredCategoryIds || []).map(String));
  const readRaw = new Set(Object.entries(categoryStats || {}).filter(([, n]) => Number(n) > 0).map(([raw]) => String(raw)));
  const byInterest = Boolean(preferred.size || readRaw.size);
  let groups;
  if (!byInterest) {
    // No interests and no reading yet: every topic gets the same chance.
    groups = new Map();
    pool.forEach((story) => {
      const key = categoryOf(story);
      groups.set(key, [...(groups.get(key) || []), story]);
    });
  } else {
    groups = new Map([['preferred', []], ['near', []], ['unexplored', []]]);
    pool.forEach((story) => {
      const bucket = preferred.has(categoryOf(story))
        ? 'preferred'
        : readRaw.has(String(story.parent_cat_raw ?? '')) ? 'near' : 'unexplored';
      groups.get(bucket).push(story);
    });
  }
  const current = storyById.get(String(currentId ?? ''));
  const filled = [...groups.entries()].filter(([, list]) => list.length);
  // Without interests, topics share evenly, but the card's own topic waits while others exist.
  const weighted = filled.map(([key]) => [key, byInterest
    ? Math.max(0, Number(weights?.[key]) || 0)
    : (filled.length > 1 && current && key === categoryOf(current) ? 0 : 1)]);
  const usable = weighted.some(([, weight]) => weight > 0) ? weighted.filter(([, weight]) => weight > 0) : weighted.map(([key]) => [key, 1]);
  const candidates = groups.get(pickWeighted(usable, random));

  const recent = asSet((recentIds || []).map(String));
  const halfRead = asSet((inProgressIds || []).map(String));
  const saved = asSet((savedIds || []).map(String));
  const scoreOf = (story) => {
    const id = idOf(story);
    let score = 0;
    if (current && categoryOf(current) && categoryOf(story) === categoryOf(current)) score -= 2;
    if (current && bookOf(current) && bookOf(story) === bookOf(current)) score -= 2;
    if (recent.has(id)) score -= 1;
    if (halfRead.has(id)) score -= 3;
    if (saved.has(id)) score += 1;
    return score;
  };
  const scored = candidates.map((story) => [story, scoreOf(story)]);
  const best = Math.max(...scored.map(([, score]) => score));
  const top = scored.filter(([, score]) => score === best).map(([story]) => story);
  return top[Math.min(top.length - 1, Math.floor(random() * top.length))];
};

/**
 * What "Another story" shows next: an unread story the reader may open and has
 * not been shown today. When none is left (today's free stories are spent, so
 * only the opened ones would come round again) any unread story is offered;
 * opening it explains the daily limit.
 */
export const pickNextDiscovery = (input) => {
  const seen = asSet((input.seenIds || []).map(String));
  return pickDiscoveryStory({ ...input, canOpen: (id) => input.canOpen(id) && !seen.has(String(id)) })
    || pickDiscoveryStory({ ...input, canOpen: () => true });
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
  shownIds = [],
  totalReads = 0,
  categoryStats = {},
  topicLabels = new Map(),
  today = '',
} = {}) => {
  const reads = asSet(readIds);
  // `shownIds`: other stories already on the page (today's story in its compact row).
  const used = new Set([...(dailyStory ? [idOf(dailyStory)] : []), ...shownIds.map(String)]);
  const take = (story) => {
    if (story) used.add(idOf(story));
    return story;
  };
  const isFresh = (story) => Boolean(story) && idOf(story) && !used.has(idOf(story));
  const unfinished = () => (inProgress || [])
    .map((entry) => storyById.get(String(entry?.id ?? '')))
    .find((story) => isFresh(story) && !reads.has(idOf(story))) || null;

  const hasConversation = Boolean(dailyStory && (
    dailyStory.conversation_thirty_sec || dailyStory.conversation_question
  ));
  // A Turkish line can stand in for a missing translation; show only our own language.
  const lifeAction = isComplete && dailyStory?.conversation_question_localized
    ? String(dailyStory.conversation_question || '').trim()
    : '';

  const continueStory = isComplete ? null : take(unfinished());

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
    lifeAction,
    continueStory,
    picks,
    recall: recallStory ? { story: recallStory, idea: String(recallStory.description).trim() } : null,
    journey: count > 0 ? { count, topic: topTopic(categoryStats, topicLabels) } : null,
  };
};
