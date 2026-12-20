import { toLocalDay } from '../../utils/localDate';

// Turns the app's own records into the counters the achievement rules read.
// Pure: no storage, no clock unless `today` is omitted.

// albor.db categories.id -> collection slot. Ids, not names: names are
// translated and renamed, ids are not.
export const CATEGORY_SLOT_BY_ID = Object.freeze({
  1: 'finance',
  2: 'psychology',
  3: 'leadership',
  4: 'health',
  5: 'growth',
  6: 'science',
  7: 'philosophy',
  8: 'communication',
  9: 'productivity',
  10: 'history',
});

// Older records (the legacy `categoryStats` map) are keyed by category name.
// Only names that albor.db itself uses (categories.category_name and the
// Turkish translation) are accepted.
export const CATEGORY_SLOT_BY_NAME = Object.freeze({
  Finance: 'finance', Finans: 'finance',
  Psychology: 'psychology', Psikoloji: 'psychology',
  Leadership: 'leadership', Liderlik: 'leadership',
  Health: 'health', 'Sağlık': 'health',
  Growth: 'growth', 'Büyüme': 'growth',
  Science: 'science', Bilim: 'science',
  Philosophy: 'philosophy', Felsefe: 'philosophy',
  Communication: 'communication', 'İletişim': 'communication',
  Productivity: 'productivity', Verimlilik: 'productivity',
  History: 'history', Tarih: 'history',
});

export const slotForCategoryId = (id) => CATEGORY_SLOT_BY_ID[Number(id)] || null;

const storyIdOf = (value) => String(value?.story_id ?? value?.storyId ?? value?.id ?? value ?? '').trim();
const isStoryCompletion = (event) => (event?.creditType ?? event?.credit_type) === 'H';

/** YYYY-MM-DD -> days since epoch, by calendar arithmetic (no DST, no 24 h steps). */
const dayNumber = (day) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!match) return null;
  return Math.round(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86400000);
};

/**
 * Longest and current run of consecutive local calendar days that have at
 * least one completion. `today` is a local YYYY-MM-DD; the current run counts
 * while its last day is today or yesterday.
 */
export const dayRuns = (days = [], today = toLocalDay(new Date())) => {
  const numbers = [...new Set((days || []).map(dayNumber).filter((n) => n != null))].sort((a, b) => a - b);
  if (!numbers.length) return { longest: 0, current: 0 };
  let longest = 1;
  let run = 1;
  for (let i = 1; i < numbers.length; i += 1) {
    run = numbers[i] - numbers[i - 1] === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }
  const todayNumber = dayNumber(today);
  const last = numbers[numbers.length - 1];
  const current = todayNumber != null && todayNumber - last <= 1 ? run : 0;
  return { longest, current };
};

/**
 * First completion of each story from dated H events: { storyId: { at, day, categoryId } }.
 * H is written once per story (the credit key is the story id), so re-reads,
 * language switches and replays cannot add a second entry.
 */
export const firstCompletions = (careerEvents = []) => {
  const first = {};
  (careerEvents || []).forEach((event) => {
    if (!isStoryCompletion(event)) return;
    const id = storyIdOf(event);
    if (!id) return;
    const at = String(event?.occurredAt ?? event?.occurred_at ?? '');
    const day = event?.localDay ?? event?.local_day ?? (at ? toLocalDay(at) : null);
    const categoryId = event?.categoryId ?? event?.category_id ?? null;
    if (!first[id] || (at && at < first[id].at)) first[id] = { at, day, categoryId };
  });
  return first;
};

/** Distinct stories the reader confirmed with "Kullandım". Two variants of one story count once. */
export const usedStoryIds = (variantUsage = []) => new Set(
  (variantUsage || []).filter((item) => item?.action === 'mark_used').map(storyIdOf).filter(Boolean),
);

/**
 * Counters for the rules in ./catalog.js.
 *
 * readIds        every story the reader finished (unique ids)
 * stories        catalogue rows, for each story's main category
 * careerEvents   dated completions (H) for days and for stories missing from the catalogue
 * variantUsage   "Kullandım" marks; removed marks no longer count
 * savedIds       stories ever saved (kept by the ledger, so unsave/resave cannot add)
 * sharedIds      stories with a confirmed share (kept by the ledger)
 * routeIds       routes ever completed (kept by the ledger)
 */
export const buildMetrics = ({
  readIds = new Set(),
  stories = [],
  careerEvents = [],
  variantUsage = [],
  savedIds = new Set(),
  sharedIds = new Set(),
  routeIds = new Set(),
  today,
} = {}) => {
  const categoryByStory = new Map();
  (stories || []).forEach((story) => {
    const slot = slotForCategoryId(story?.parent_cat_id);
    if (slot) categoryByStory.set(storyIdOf(story), slot);
  });
  const first = firstCompletions(careerEvents);
  Object.entries(first).forEach(([id, entry]) => {
    if (categoryByStory.has(id)) return;
    const slot = slotForCategoryId(entry.categoryId);
    if (slot) categoryByStory.set(id, slot);
  });

  const reads = new Set([...(readIds || [])].map(String).filter(Boolean));
  const readByCategory = {};
  const unmappedReadIds = [];
  reads.forEach((id) => {
    const slot = categoryByStory.get(id);
    if (!slot) { unmappedReadIds.push(id); return; }
    readByCategory[slot] = (readByCategory[slot] || 0) + 1;
  });

  const runs = dayRuns(Object.values(first).map((entry) => entry.day), today);
  return {
    read: reads.size,
    categories: Object.keys(readByCategory).length,
    readByCategory,
    days: runs.longest,
    currentDays: runs.current,
    used: usedStoryIds(variantUsage).size,
    saved: new Set([...(savedIds || [])].map(String)).size,
    shared: new Set([...(sharedIds || [])].map(String)).size,
    routes: new Set([...(routeIds || [])].map(String)).size,
    unmappedReadIds,
  };
};
