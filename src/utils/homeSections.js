import { CONVERSATION_PICK_IDS, VOICE_PICK_IDS } from '../constants/editorialPicks';

const idOf = (story) => String(story?.story_id ?? '');
const byNewest = (a, b) => Number(b.story_id) - Number(a.story_id);
// Editorial score first, newer story first on a tie.
const byScore = (a, b) => Number(b.viral_score || 0) - Number(a.viral_score || 0) || byNewest(a, b);

const pickInOrder = (stories, ids) => {
  const byId = new Map(stories.map((story) => [idOf(story), story]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
};

/** Orders (and, for the pick lists, narrows) stories for one home list. */
export const orderHomeStories = (stories = [], list = 'all') => {
  if (list === 'newest') return [...stories].sort(byNewest);
  if (list === 'conversation') return pickInOrder(stories, CONVERSATION_PICK_IDS);
  if (list === 'voice') return pickInOrder(stories, VOICE_PICK_IDS);
  return [...stories].sort(byScore);
};

/**
 * Unread stories for the home sections. A story appears once on the page: the
 * hero story is left out everywhere, and the category selection is filled last
 * so switching the category never changes the other sections.
 */
export const buildHomeSections = ({ stories = [], readIds = new Set(), heroStoryId = null, activeFilter = 'all' } = {}) => {
  const used = new Set(heroStoryId == null ? [] : [String(heroStoryId)]);
  const unread = stories.filter((story) => !readIds.has(idOf(story)));
  const take = (pool, list, count) => {
    const picked = orderHomeStories(pool, list).filter((story) => !used.has(idOf(story))).slice(0, count);
    picked.forEach((story) => used.add(idOf(story)));
    return picked;
  };
  const inFilter = (story) => activeFilter === 'all' || Number(story.parent_cat_id) === Number(activeFilter);

  const newest = take(unread, 'newest', 2);
  const editor = take(unread, 'all', 3);
  const conversation = take(unread, 'conversation', 6);
  const voice = take(unread, 'voice', 6);
  return {
    curated: { stories: take(unread.filter(inFilter), 'all', 2), total: stories.filter(inFilter).length },
    newest,
    editor,
    conversation,
    voice,
  };
};
