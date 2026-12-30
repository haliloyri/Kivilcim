// View models for the Library tab (stories, books, topics, search, filters).
// Pure functions: every list is derived from the loaded stories and the
// reader's own read / saved ids, so each view can be tested on its own.

const LOCALES = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', de: 'de-DE' };

const idOf = (story) => String(story?.story_id ?? '');
const asSet = (value) => (value instanceof Set ? value : new Set(value || []));

/**
 * Lower-cases for search with the language's own rules: in Turkish "I" pairs
 * with "ı" and "İ" with "i"; elsewhere both capitals fold to "i".
 */
export const foldText = (value, lang = 'tr') => {
  const text = String(value ?? '')
    .replace(/İ/g, 'i')
    .replace(/I/g, lang === 'tr' ? 'ı' : 'i');
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
};

const collators = {};
const collatorFor = (lang) => {
  if (!collators[lang]) {
    try {
      collators[lang] = new Intl.Collator(LOCALES[lang] || lang, { sensitivity: 'base', numeric: true });
    } catch {
      collators[lang] = { compare: (a, b) => String(a).localeCompare(String(b)) };
    }
  }
  return collators[lang];
};

/** Alphabetical compare in the active language (ç after c, ş after s in Turkish). */
export const compareText = (a, b, lang = 'tr') => collatorFor(lang).compare(String(a ?? ''), String(b ?? ''));

/**
 * Each source book once, with the number of distinct stories it has in the
 * loaded language. Stories with no book (real events) are left out.
 */
export const buildBooks = (stories = []) => {
  const byId = new Map();
  stories.forEach((story) => {
    const bookId = story?.source_book_id;
    const title = String(story?.source_book || '').trim();
    if (bookId == null || !title) return;
    const key = String(bookId);
    if (!byId.has(key)) byId.set(key, { id: key, bookNo: story.book_no, title, author: String(story.author || '').trim(), storyIds: new Set() });
    byId.get(key).storyIds.add(idOf(story));
  });
  return [...byId.values()].map(({ storyIds, ...book }) => ({ ...book, storyCount: storyIds.size }));
};

export const BOOK_SORTS = ['stories', 'title', 'author'];

/** Sorts the whole book list (never just a loaded page). */
export const sortBooks = (books = [], sort = 'stories', lang = 'tr') => {
  const byTitle = (a, b) => compareText(a.title, b.title, lang);
  const list = [...books];
  if (sort === 'title') return list.sort(byTitle);
  if (sort === 'author') return list.sort((a, b) => compareText(a.author, b.author, lang) || byTitle(a, b));
  return list.sort((a, b) => b.storyCount - a.storyCount || byTitle(a, b));
};

// Stable topic ids (categories.category_name) to Lucide icons; unknown topics get Layers.
const TOPIC_ICONS = {
  Psychology: 'Brain',
  Leadership: 'Users',
  Growth: 'Sprout',
  Communication: 'MessagesSquare',
  History: 'History',
  Productivity: 'Target',
  Finance: 'Coins',
  Science: 'FlaskConical',
  Health: 'HeartPulse',
  Philosophy: 'Lightbulb',
};

export const topicIconFor = (rawName) => TOPIC_ICONS[rawName] || 'Layers';

/** Topics from the data source that have at least one loaded story, in source order. */
export const buildTopics = (parentCategories = [], stories = []) => {
  const counts = new Map();
  stories.forEach((story) => {
    const key = String(story?.parent_cat_id ?? '');
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  });
  return parentCategories
    .filter((category) => category?.id != null && counts.get(String(category.id)))
    .map((category) => ({
      id: String(category.id),
      name: category.name,
      icon: topicIconFor(category.raw_name),
      storyCount: counts.get(String(category.id)),
    }));
};

export const READ_STATES = ['all', 'unread', 'read'];
export const EMPTY_STORY_FILTER = { readState: 'all', topicIds: [] };

export const isFilterActive = (filter = EMPTY_STORY_FILTER) => (
  (filter.readState && filter.readState !== 'all') || (filter.topicIds || []).length > 0
);

/**
 * Stories matching the read state and any of the chosen topics. A story that
 * was opened but not finished counts as unread.
 */
export const filterStories = (stories = [], filter = EMPTY_STORY_FILTER, readIds = new Set()) => {
  const reads = asSet(readIds);
  const topics = new Set((filter.topicIds || []).map(String));
  return stories.filter((story) => {
    if (topics.size && !topics.has(String(story?.parent_cat_id ?? ''))) return false;
    if (filter.readState === 'read') return reads.has(idOf(story));
    if (filter.readState === 'unread') return !reads.has(idOf(story));
    return true;
  });
};

/** Book, author and story-title matches for the search screen. */
export const searchLibrary = ({ query = '', stories = [], books = [], lang = 'tr' } = {}) => {
  const needle = foldText(query, lang);
  if (!needle) return { books: [], stories: [] };
  const matches = (value) => foldText(value, lang).includes(needle);
  return {
    books: books.filter((book) => matches(book.title) || matches(book.author)),
    stories: stories.filter((story) => matches(story.title)),
  };
};

/** Saved stories, most recently saved first; ids without a loaded story are skipped. */
export const resolveSaved = (savedIds = [], storyById = new Map()) => {
  const seen = new Set();
  return [...savedIds].reverse().map(String).filter((id) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return storyById.has(id);
  }).map((id) => storyById.get(id));
};
