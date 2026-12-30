/**
 * remoteStories.js — reads stories straight from Supabase for the screens, used
 * when ONLINE_FIRST_STORIES is on (config/featureFlags.js) and there is a
 * connection. Results have the same shape as getStoriesForLang and
 * getStoryByLang in db.js, so screens don't care where a story came from.
 */
import { ONLINE_FIRST_STORIES, STORIES_SOURCE } from '../config/featureFlags';
import { cleanCategoryLabel } from '../utils/categoryImages';
import { storyCaseFields } from '../utils/storyCaseFields';
import { getDb, getStoryByLang, waitForDb } from '../db/db';
import { isOnline } from './connectivity';
import { STORY_COLUMNS, fetchAgendaPaths, fetchList } from './contentSync';
import { isNetworkError } from './offlineQueue';
import { loadStoryBody, saveStoryBody } from './storyBody';
import { supabase, SUPABASE_LIVE, ensureDeviceSession } from './supabase';

// Shorter than the launch screen's own limit (LOAD_TIMEOUT_MS, 12 s), so the phone
// copy shows up before "loading failed" does.
const LIST_TIMEOUT_MS = 10000;
const STORY_TIMEOUT_MS = 12000;

export const shouldReadStoriesOnline = async () => (
  ONLINE_FIRST_STORIES && STORIES_SOURCE === 'supabase' && SUPABASE_LIVE && isOnline()
);

// "timed out" counts as a network error (isNetworkError).
const withTimeout = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timed out')), ms); }),
  ]).finally(() => clearTimeout(timer));
};

const requireSession = async () => {
  if (!(await ensureDeviceSession())) throw new Error('no session');
};

// Book and category labels of the last downloaded list, for the story detail.
let labels = null; // { lang, booksByNo, subById, categoryById }

const buildLabels = (lang, { books, subcategories, categories, categoryLabels }) => {
  const translationOf = (categoryId, language) => categoryLabels
    .find((row) => row.category_id === categoryId && row.language === language)?.translation;
  return {
    lang,
    booksByNo: new Map(books.map((book) => [book.list_no, book])),
    subById: new Map(subcategories.map((sub) => [sub.id, sub])),
    categoryById: new Map(categories.map((category) => [category.id, {
      ...category,
      name: translationOf(category.id, lang) ?? translationOf(category.id, 'tr') ?? category.category_name,
    }])),
  };
};

const toStory = (row, { booksByNo, subById, categoryById }) => {
  const text = row.story_translations[0] || {};
  const card = row.story_conversation_variants[0] || {};
  const book = booksByNo.get(row.book_no);
  const sub = subById.get(book?.category_id);
  const category = categoryById.get(sub?.categori_id);
  const subName = cleanCategoryLabel(sub?.subcategory_name);
  return {
    id: row.local_id,
    story_id: String(row.local_id),
    version: row.version ?? 1,
    source_book_id: book?.id ?? null,
    book_no: row.book_no ?? null,
    author: book?.author ?? null,
    publishDate: book?.publish_year ?? null,
    source_book: book?.book_translations[0]?.title || '',
    min: row.current_read_minutes ?? 1,
    viral_score: row.viral_score,
    possible_read_minutes: row.possible_read_minutes ?? 1,
    target_word_count: row.target_word_count ?? 160,
    target_word_tolerance: row.target_word_tolerance ?? 40,
    cat: subName,
    cat_display: subName,
    parent_cat_id: category?.id ?? null,
    parent_cat: cleanCategoryLabel(category?.name ?? 'Tümü'),
    parent_cat_raw: cleanCategoryLabel(category?.category_name),
    ...storyCaseFields(row),
    title: text.title || '',
    title_localized: Boolean(text.title),
    description: text.description || '',
    description_localized: Boolean(text.description),
    hook: text.hook || '',
    hook_localized: Boolean(text.hook),
    body: text.content || '',
    body_localized: Boolean(text.content),
    body_pending: !text.content, // lists come without the text
    one_minute_summary: text.one_minute_summary || '',
    thirty_sec: '',
    conversation_thirty_sec: card.thirty_sec || '',
    conversation_question: card.question || '',
    conversation_question_localized: card.question ? 1 : 0,
  };
};

/** Everything StoriesContext shows, in one language. Throws on any error. */
export const fetchRemoteCatalog = (lang) => withTimeout((async () => {
  await requireSession();
  const [list, agenda] = await Promise.all([fetchList(lang, 0), fetchAgendaPaths()]);
  if (!list.stories.length) throw new Error('stories: empty catalogue');
  labels = buildLabels(lang, list);

  const stories = list.stories
    .filter((row) => row.story_translations[0]?.title && (row.version !== 'OH' || lang === 'tr'))
    .map((row) => toStory(row, labels))
    .sort((a, b) => b.min - a.min || b.id - a.id);

  const bookCategoryIds = new Set(list.books.map((book) => book.category_id));
  const usedSubs = list.subcategories.filter((sub) => bookCategoryIds.has(sub.id));
  const parentCategories = [...labels.categoryById.values()]
    .sort((a, b) => a.order - b.order)
    .map((category) => {
      const subIds = new Set(usedSubs.filter((sub) => sub.categori_id === category.id).map((sub) => sub.id));
      return {
        id: category.id,
        name: cleanCategoryLabel(category.name),
        raw_name: cleanCategoryLabel(category.category_name),
        count: list.books.filter((book) => subIds.has(book.category_id)).length,
      };
    });

  const localIdByUid = new Map(list.stories.map((row) => [row.id, String(row.local_id)]));
  const agendaPaths = (agenda?.paths || []).flatMap((path) => {
    const text = agenda.translations.find((row) => row.path_id === path.id && row.lang_code === lang);
    if (!text) return [];
    return [{
      id: path.id,
      publishMonth: path.publish_month,
      title: text.title || '',
      idea: text.idea || '',
      storyIds: agenda.stories
        .filter((row) => row.path_id === path.id && localIdByUid.has(row.story_id))
        .sort((a, b) => a.position - b.position)
        .map((row) => localIdByUid.get(row.story_id)),
    }];
  }).sort((a, b) => (a.publishMonth < b.publishMonth ? -1 : a.publishMonth > b.publishMonth ? 1 : 0));

  return {
    stories,
    categories: [...new Set(usedSubs.map((sub) => sub.subcategory_name))].sort().map(cleanCategoryLabel),
    parentCategories,
    agendaPaths,
  };
})(), LIST_TIMEOUT_MS);

const fetchLabels = async (lang) => {
  if (labels?.lang === lang) return labels;
  // `since` in the future: books and categories only, no stories.
  return buildLabels(lang, await fetchList(lang, Math.floor(Date.now() / 1000) + 86400));
};

const fetchRemoteStory = (storyId, lang) => withTimeout((async () => {
  await requireSession();
  const [storyLabels, { data, error }] = await Promise.all([
    fetchLabels(lang),
    supabase
      .from('stories')
      .select(`${STORY_COLUMNS.join(', ')}, sources,
        story_translations(title, description, hook, content, one_minute_summary),
        story_conversation_variants(thirty_sec, question)`)
      .eq('local_id', storyId)
      .eq('story_translations.lang_code', lang)
      .eq('story_conversation_variants.lang_code', lang)
      .maybeSingle(),
  ]);
  if (error) throw new Error(`stories: ${error.message}`);
  const text = data?.story_translations[0];
  if (!text?.content) throw new Error('no text on the server');
  return { story: toStory(data, storyLabels), text, sources: data.sources };
})(), STORY_TIMEOUT_MS);

/**
 * A story with its text, for the screens that show it. Never throws.
 * @returns {Promise<object|null>} null when the server answered without a text
 */
export const loadStory = async (storyId, lang) => {
  if (await shouldReadStoriesOnline()) {
    try {
      const { story, text, sources } = await fetchRemoteStory(storyId, lang);
      waitForDb()
        .then(() => saveStoryBody(getDb(), storyId, lang, text, sources))
        .catch((error) => console.warn('[remoteStories] text not saved:', error?.message));
      return story;
    } catch (error) {
      console.warn(`[remoteStories] story ${storyId} (${lang}) not fetched:`, error?.message);
      if (!isNetworkError(error)) return null;
    }
  }
  await loadStoryBody(storyId, lang);
  return getStoryByLang(storyId, lang);
};
