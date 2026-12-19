const storyIdOf = (story) => String(story?.story_id ?? story?.storyId ?? story?.id ?? '');

const normalizeEvent = (event) => ({
  creditType: event?.creditType ?? event?.credit_type,
  storyId: String(event?.storyId ?? event?.story_id ?? ''),
  localDay: event?.localDay ?? event?.local_day ?? null,
});

const keepEarliest = (map, key, day) => {
  if (!day) return;
  const known = map.get(key);
  if (!known || day < known) map.set(key, day);
};

const byDesc = (key) => (a, b) => String(b[key] ?? '').localeCompare(String(a[key] ?? ''));

/** Builds the agenda path view model without reading app or date state. */
export const buildAgendaPaths = ({
  paths = [],
  stories = [],
  readIds = new Set(),
  careerEvents = [],
  canOpen = () => true,
  today,
} = {}) => {
  const readIdSet = readIds instanceof Set ? readIds : new Set(readIds || []);
  const month = typeof today === 'string' ? today.slice(0, 7) : '';

  const storyById = new Map();
  (stories || []).forEach((story) => {
    const id = storyIdOf(story);
    if (id) storyById.set(id, story);
  });

  const hStoryIds = new Set();
  const dStoryIds = new Set();
  const earliestH = new Map();
  const earliestD = new Map();
  (careerEvents || []).map(normalizeEvent).forEach((event) => {
    if (!event.storyId) return;
    if (event.creditType === 'H') {
      hStoryIds.add(event.storyId);
      keepEarliest(earliestH, event.storyId, event.localDay);
    } else if (event.creditType === 'D') {
      dStoryIds.add(event.storyId);
      keepEarliest(earliestD, event.storyId, event.localDay);
    }
  });

  const buildView = (path) => {
    const ids = (path.storyIds || []).map(String);
    const entries = ids.map((id) => ({
      story: storyById.get(id),
      read: readIdSet.has(id) || hStoryIds.has(id),
    }));
    const unread = ids.filter((id, index) => !entries[index].read);
    const nextId = unread.find((id) => canOpen(id)) ?? unread[0];
    const hasDeep = ids.some((id) => dStoryIds.has(id));
    const readCount = entries.filter((entry) => entry.read).length;
    const completed = readCount === ids.length && hasDeep;

    let completedDay = null;
    if (completed) {
      const days = ids.map((id) => earliestH.get(id)).filter(Boolean);
      const dDays = ids.map((id) => earliestD.get(id)).filter(Boolean).sort();
      if (dDays.length) days.push(dDays[0]);
      completedDay = days.sort().pop() ?? null;
    }

    return {
      id: path.id,
      title: path.title,
      idea: path.idea,
      publishMonth: path.publishMonth,
      total: ids.length,
      readCount,
      stories: entries,
      nextStory: nextId != null ? storyById.get(nextId) : null,
      hasDeep,
      completed,
      completedDay,
      inWindow: Boolean(completed && completedDay && completedDay.slice(0, 7) <= path.publishMonth),
    };
  };

  const visible = (paths || [])
    .filter((path) => (
      path?.publishMonth
      && month
      && path.publishMonth <= month
      && path.storyIds?.length
      && path.storyIds.every((id) => storyById.has(String(id)))
    ))
    .map(buildView);

  return {
    current: visible.find((view) => view.publishMonth === month) || null,
    archive: visible.filter((view) => view.publishMonth < month).sort(byDesc('publishMonth')),
    pages: visible.filter((view) => view.completed).sort(byDesc('completedDay')),
  };
};

/** New pages: completed today and not in the previously completed set. */
export const detectNewAgendaPages = (previousCompletedIds, pages, today) => {
  const previous = previousCompletedIds instanceof Set
    ? previousCompletedIds
    : new Set(previousCompletedIds || []);
  return (pages || []).filter((page) => !previous.has(page.id) && page.completedDay === today);
};
