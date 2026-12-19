import { buildHomeSections, orderHomeStories } from '../homeSections';
import { CONVERSATION_PICK_IDS, VOICE_PICK_IDS } from '../../constants/editorialPicks';

const story = (id, categoryId, score) => ({ story_id: String(id), parent_cat_id: categoryId, viral_score: score });
const ids = (list) => list.map((item) => item.story_id);

const stories = [
  story(1, 1, 90), story(2, 1, 80), story(3, 1, 70), story(4, 2, 85), story(5, 2, 60),
  story(6, 2, 50), story(7, 1, 40), story(8, 2, 10), story(9, 1, null), story(10, 2, 20),
];

test('newest orders by id and the default list by editorial score', () => {
  expect(ids(orderHomeStories(stories, 'newest')).slice(0, 2)).toEqual(['10', '9']);
  expect(ids(orderHomeStories(stories)).slice(0, 3)).toEqual(['1', '4', '2']);
});

test('pick lists keep the editorial order and skip stories that are not available', () => {
  const [first, second, third] = CONVERSATION_PICK_IDS;
  const pool = [story(third, 1, 1), story(first, 1, 1), story(999999, 1, 99)];
  expect(ids(orderHomeStories(pool, 'conversation'))).toEqual([first, third]);
  expect(ids(orderHomeStories([story(second, 1, 1)], 'conversation'))).toEqual([second]);
  expect(ids(orderHomeStories([story(VOICE_PICK_IDS[0], 1, 1)], 'voice'))).toEqual([VOICE_PICK_IDS[0]]);
});

test('a story appears once and the hero and read stories are left out', () => {
  const sections = buildHomeSections({ stories, readIds: new Set(['10']), heroStoryId: '1' });
  const shown = [sections.curated.stories, sections.newest, sections.editor].flatMap(ids);
  expect(new Set(shown).size).toBe(shown.length);
  expect(shown).not.toContain('1');
  expect(shown).not.toContain('10');
  expect(ids(sections.newest)).toEqual(['9', '8']);
  expect(ids(sections.editor)).toEqual(['4', '2', '3']);
});

test('the category filter changes only the category selection', () => {
  const all = buildHomeSections({ stories });
  const filtered = buildHomeSections({ stories, activeFilter: 2 });
  expect(filtered.curated.total).toBe(5);
  expect(filtered.curated.stories.every((item) => item.parent_cat_id === 2)).toBe(true);
  expect({ ...filtered, curated: null }).toEqual({ ...all, curated: null });
});

test('an empty catalogue gives empty sections', () => {
  expect(buildHomeSections()).toEqual({ curated: { stories: [], total: 0 }, newest: [], editor: [], conversation: [], voice: [] });
});
