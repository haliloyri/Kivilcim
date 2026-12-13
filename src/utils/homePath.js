const STEP_PRIORITY = ['applications', 'deepInteractions', 'categories', 'stories', 'activeDays'];

const storyIdOf = (story) => String(story?.story_id ?? story?.storyId ?? story?.id ?? '');
const categoryIdOfStory = (story) => story?.parent_cat_id ?? story?.category_id ?? story?.categoryId ?? null;
const categoryIdOf = (category) => category?.id ?? category?.categoryId ?? null;
const sameId = (left, right) => left != null && right != null && String(left) === String(right);

const normalizeEvent = (event, index) => ({
  creditType: event?.creditType ?? event?.credit_type,
  storyId: String(event?.storyId ?? event?.story_id ?? ''),
  categoryId: event?.categoryId ?? event?.category_id ?? null,
  localDay: event?.localDay ?? event?.local_day ?? null,
  occurredAt: String(event?.occurredAt ?? event?.occurred_at ?? ''),
  index,
});

const isUnread = (story, readIds) => storyIdOf(story) && !readIds.has(storyIdOf(story));
const requirementIsIncomplete = (row) => row && (row.remaining != null
  ? Number(row.remaining) > 0
  : !row.completed && Number(row.current) < Number(row.target));

const headerProgress = (career) => {
  if (!career) return 0;
  const nextNode = career.nextNode;
  if (!nextNode) return 1;
  const rows = (nextNode.requirementRows || []).filter((row) => Number(row.target) > 0);
  if (!rows.length) return 1;
  return rows.reduce((sum, row) => {
    const ratio = Number(row.current) / Number(row.target);
    return sum + Math.max(0, Math.min(Number.isFinite(ratio) ? ratio : 0, 1));
  }, 0) / rows.length;
};

const makeStep = (kind, { missingRequirement = null, remaining = 0, story = null, route = null } = {}) => ({
  kind,
  missingRequirement,
  remaining,
  story,
  route,
});

/** Builds the path-focused home view model without reading app or date state. */
export const buildHomePath = ({
  career = null,
  careerEvents = [],
  stories = [],
  recommended = [],
  parentCategories = [],
  readIds = new Set(),
  canOpen = () => true,
  isOnline = true,
  today,
} = {}) => {
  const readIdSet = readIds instanceof Set ? readIds : new Set(readIds || []);
  const canOpenStory = (story) => Boolean(story && canOpen(storyIdOf(story)));
  const events = (careerEvents || [])
    .map(normalizeEvent)
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.index - b.index);
  const hEvents = events.filter((event) => event.creditType === 'H' && event.storyId);
  const hStoryIds = new Set(hEvents.map((event) => event.storyId));
  const hCategoryIds = new Set(hEvents.map((event) => event.categoryId).filter((id) => id != null).map(String));
  const dStoryIds = new Set(events.filter((event) => event.creditType === 'D').map((event) => event.storyId));
  const uStoryIds = new Set(events.filter((event) => event.creditType === 'U').map((event) => event.storyId));
  const latestHByStory = new Map();
  hEvents.forEach((event) => latestHByStory.set(event.storyId, event));
  const latestHEvents = [...latestHByStory.values()].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.index - a.index);
  const hCreditsToday = new Set(hEvents.filter((event) => event.localDay === today).map((event) => event.storyId)).size;
  const hasUEventToday = events.some((event) => event.creditType === 'U' && event.localDay === today);

  const storyById = new Map();
  [...(stories || []), ...(recommended || [])].forEach((story) => {
    const id = storyIdOf(story);
    if (id) storyById.set(id, story);
  });

  const firstRecommended = () => (recommended || []).find((story) => isUnread(story, readIdSet) && canOpenStory(story)) || null;
  const storyForEvent = (event) => storyById.get(event.storyId) || null;
  const storiesTarget = () => hCreditsToday >= 3 ? null : firstRecommended();

  const unreadOpenableInCategory = (categoryId, sourceStories) => (sourceStories || []).find((story) => (
    sameId(categoryIdOfStory(story), categoryId) && isUnread(story, readIdSet) && canOpenStory(story)
  )) || null;

  const categoryTarget = () => {
    if (hCreditsToday >= 3) return null;
    for (const category of parentCategories || []) {
      const categoryId = categoryIdOf(category);
      if (categoryId == null || hCategoryIds.has(String(categoryId))) continue;
      const hasReadStory = (stories || []).some((story) => (
        sameId(categoryIdOfStory(story), categoryId) && readIdSet.has(storyIdOf(story))
      ));
      if (hasReadStory) continue;
      const candidate = unreadOpenableInCategory(categoryId, stories);
      if (candidate) return candidate;
    }
    return null;
  };

  const applicationTarget = () => {
    if (!isOnline || hasUEventToday) return null;
    for (const event of latestHEvents) {
      if (uStoryIds.has(event.storyId)) continue;
      const candidate = storyForEvent(event);
      if (canOpenStory(candidate)) return candidate;
    }
    return null;
  };

  const insightTarget = () => {
    for (const event of latestHEvents) {
      if (dStoryIds.has(event.storyId)) continue;
      const candidate = storyForEvent(event);
      if (canOpenStory(candidate)) return candidate;
    }
    return null;
  };

  const requirementRows = career?.nextNode?.requirementRows || [];
  const rowFor = (type) => requirementRows.find((row) => row.type === type && requirementIsIncomplete(row)) || null;
  const nextActionType = career?.nextAction?.type;
  let step = null;

  if (career && nextActionType === 'choose_path') {
    step = makeStep('choose_path', { route: 'CareerPathSelection' });
  } else if (career && nextActionType === 'path_complete') {
    step = makeStep('path_complete', { route: 'ProgressTab' });
  } else if (!career) {
    const story = firstRecommended();
    step = story
      ? makeStep('story', { story })
      : makeStep('open_path', { route: 'ProgressTab' });
  } else {
    for (const type of STEP_PRIORITY) {
      const missingRow = rowFor(type);
      if (!missingRow) continue;
      const remaining = Number(missingRow.remaining) || 0;
      let kind = null;
      let story = null;
      let route = null;

      if (type === 'applications') {
        story = applicationTarget();
        if (story) kind = 'conversation';
      } else if (type === 'deepInteractions') {
        story = insightTarget();
        if (story) kind = 'insight';
      } else if (type === 'categories') {
        story = categoryTarget();
        if (story) kind = 'category';
      } else if (type === 'stories') {
        story = storiesTarget();
        if (story) kind = 'story';
      } else if (type === 'activeDays') {
        if (career.nextNode?.hasMeaningfulActivityToday) {
          kind = 'today_complete';
          route = 'ProgressTab';
        } else {
          story = storiesTarget();
          if (story) kind = 'story';
        }
      }

      if (kind) {
        step = makeStep(kind, { missingRequirement: type, remaining, story, route });
        break;
      }
    }
    if (!step) step = makeStep('open_path', { route: 'ProgressTab' });
  }

  const lastH = hEvents[hEvents.length - 1] || null;
  const firstUnreadRecommended = (recommended || []).find((story) => isUnread(story, readIdSet)) || null;
  const sameCategoryId = lastH?.categoryId ?? categoryIdOfStory(firstUnreadRecommended);
  let sameCategory = null;
  if (sameCategoryId != null) {
    const categoryStories = (recommended || [])
      .map((story, index) => ({ story, index }))
      .filter(({ story }) => sameId(categoryIdOfStory(story), sameCategoryId) && isUnread(story, readIdSet))
      .sort((a, b) => Number(canOpenStory(b.story)) - Number(canOpenStory(a.story)) || a.index - b.index)
      .slice(0, 4)
      .map(({ story }) => story);
    if (categoryStories.length && canOpenStory(categoryStories[0])) {
      sameCategory = { categoryId: sameCategoryId, stories: categoryStories };
    }
  }

  const readCategoryIds = new Set((stories || [])
    .filter((story) => readIdSet.has(storyIdOf(story)))
    .map(categoryIdOfStory)
    .filter((id) => id != null)
    .map(String));
  const newCategories = [];
  for (const category of parentCategories || []) {
    if (newCategories.length >= 3) break;
    const categoryId = categoryIdOf(category);
    if (categoryId == null || hCategoryIds.has(String(categoryId)) || readCategoryIds.has(String(categoryId))) continue;
    const candidate = unreadOpenableInCategory(categoryId, stories);
    if (candidate) newCategories.push({ categoryId, story: candidate });
  }

  const stepStoryId = storyIdOf(step.story);
  const deepen = [];
  for (const event of latestHEvents) {
    if (deepen.length >= 2) break;
    if (event.storyId === stepStoryId) continue;
    const story = storyForEvent(event);
    if (!story) continue;
    let action = null;
    if (!dStoryIds.has(event.storyId)) action = 'insight';
    else if (!uStoryIds.has(event.storyId) && career?.activePath && isOnline) action = 'conversation';
    if (action) deepen.push({ story, action });
  }

  return {
    header: { titleKey: career?.displayedTitle ?? null, progress: headerProgress(career) },
    step,
    sameCategory,
    newCategories,
    deepen,
  };
};
