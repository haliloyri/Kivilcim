import {
  buildBooks,
  buildTopics,
  compareText,
  filterStories,
  foldText,
  isFilterActive,
  resolveSaved,
  searchLibrary,
  sortBooks,
  topicIconFor,
} from '../libraryData';

const story = (id, extra = {}) => ({ story_id: id, title: `Story ${id}`, ...extra });

describe('foldText', () => {
  it('follows Turkish I/ı and İ/i pairs', () => {
    expect(foldText('IŞIK', 'tr')).toBe('ışık');
    expect(foldText('İSTANBUL', 'tr')).toBe('istanbul');
    expect(foldText('Iİ', 'tr')).toBe('ıi');
  });

  it('folds both capitals to i in other languages', () => {
    expect(foldText('ISTANBUL', 'en')).toBe('istanbul');
    expect(foldText('İstanbul', 'de')).toBe('istanbul');
  });
});

describe('books', () => {
  const stories = [
    story(1, { source_book_id: 10, source_book: 'Şiddetsiz İletişim', author: 'Marshall B. Rosenberg' }),
    story(2, { source_book_id: 11, source_book: 'Çok Sorular', author: 'Warren Berger' }),
    story(3, { source_book_id: 10, source_book: 'Şiddetsiz İletişim', author: 'Marshall B. Rosenberg' }),
    story(3, { source_book_id: 10, source_book: 'Şiddetsiz İletişim', author: 'Marshall B. Rosenberg' }),
    story(4, { source_book_id: 12, source_book: 'Cesur Olmak', author: 'Ada Ay' }),
    story(5, { source_book_id: null, source_book: '' }),
  ];

  it('lists each source book once with its distinct story count and skips stories without a book', () => {
    const books = buildBooks(stories);
    expect(books).toHaveLength(3);
    expect(books.find((book) => book.id === '10')).toEqual({
      id: '10', title: 'Şiddetsiz İletişim', author: 'Marshall B. Rosenberg', storyCount: 2,
    });
  });

  it('sorts by stories, title and author with the language alphabet', () => {
    const books = buildBooks(stories);
    expect(sortBooks(books, 'stories', 'tr').map((book) => book.id)[0]).toBe('10');
    expect(sortBooks(books, 'title', 'tr').map((book) => book.title)).toEqual(['Cesur Olmak', 'Çok Sorular', 'Şiddetsiz İletişim']);
    expect(sortBooks(books, 'author', 'tr').map((book) => book.author)).toEqual(['Ada Ay', 'Marshall B. Rosenberg', 'Warren Berger']);
    expect(compareText('ç', 'd', 'tr')).toBeLessThan(0);
  });
});

describe('topics', () => {
  const parents = [
    { id: 2, name: 'Psikoloji', raw_name: 'Psychology' },
    { id: 3, name: 'Liderlik', raw_name: 'Leadership' },
    { id: 9, name: 'Yeni', raw_name: 'Brand New' },
    { id: 4, name: 'Sağlık', raw_name: 'Health' },
  ];

  it('keeps the source order, stable ids and topics with stories only', () => {
    const topics = buildTopics(parents, [story(1, { parent_cat_id: 3 }), story(2, { parent_cat_id: 2 }), story(3, { parent_cat_id: 9 })]);
    expect(topics.map((topic) => topic.id)).toEqual(['2', '3', '9']);
    expect(topics.map((topic) => topic.icon)).toEqual(['Brain', 'Users', 'Layers']);
    expect(topicIconFor(undefined)).toBe('Layers');
  });
});

describe('filterStories', () => {
  const stories = [story(1, { parent_cat_id: 2 }), story(2, { parent_cat_id: 3 }), story(3, { parent_cat_id: 3 })];
  const reads = new Set(['2']);

  it('combines the read state with any of the chosen topics', () => {
    expect(filterStories(stories, { readState: 'unread', topicIds: ['3'] }, reads).map((item) => item.story_id)).toEqual([3]);
    expect(filterStories(stories, { readState: 'read', topicIds: [] }, reads).map((item) => item.story_id)).toEqual([2]);
    expect(filterStories(stories, { readState: 'all', topicIds: ['2', '3'] }, reads)).toHaveLength(3);
  });

  it('knows when a filter is applied', () => {
    expect(isFilterActive({ readState: 'all', topicIds: [] })).toBe(false);
    expect(isFilterActive({ readState: 'unread', topicIds: [] })).toBe(true);
    expect(isFilterActive({ readState: 'all', topicIds: ['3'] })).toBe(true);
  });
});

describe('searchLibrary', () => {
  const stories = [story(1, { title: 'Hızlı düşünmenin bedeli' }), story(2, { title: 'IŞIK ve gölge' }), story(3, { title: 'İnce ayar' })];
  const books = [{ id: '1', title: 'Hızlı ve Yavaş Düşünme', author: 'Daniel Kahneman' }, { id: '2', title: 'Güçlü Sorular', author: 'Warren Berger' }];

  it('matches book titles, authors and story titles in the active language', () => {
    expect(searchLibrary({ query: 'DÜŞÜNME', stories, books, lang: 'tr' })).toEqual({ books: [books[0]], stories: [stories[0]] });
    expect(searchLibrary({ query: 'berger', stories, books, lang: 'tr' }).books).toEqual([books[1]]);
  });

  it('treats ı/I and i/İ as Turkish pairs', () => {
    expect(searchLibrary({ query: 'ışık', stories, books, lang: 'tr' }).stories).toEqual([stories[1]]);
    expect(searchLibrary({ query: 'ince', stories, books, lang: 'tr' }).stories).toEqual([stories[2]]);
    expect(searchLibrary({ query: 'ince', stories, books, lang: 'tr' }).stories).not.toContain(stories[1]);
  });

  it('returns nothing for an empty query', () => {
    expect(searchLibrary({ query: '   ', stories, books })).toEqual({ books: [], stories: [] });
  });
});

describe('resolveSaved', () => {
  it('shows the latest save first and skips unknown or repeated ids', () => {
    const byId = new Map([['1', story(1)], ['2', story(2)]]);
    expect(resolveSaved(['1', '9', '2', '2'], byId).map((item) => item.story_id)).toEqual([2, 1]);
  });
});
