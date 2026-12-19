import { buildAgendaPaths, detectNewAgendaPages } from '../agendaPath';

const TODAY = '2027-01-15';

const story = (id) => ({ story_id: id, title: `Story ${id}` });
const STORIES = [1, 2, 3, 4, 5, 6].map(story);

const path = (overrides = {}) => ({
  id: 'p1',
  publishMonth: '2027-01',
  title: 'Path 1',
  idea: 'Idea 1',
  storyIds: ['1', '2', '3', '4', '5'],
  ...overrides,
});

const ev = (type, storyId, localDay) => ({
  creditType: type,
  storyId: String(storyId),
  localDay,
  occurredAt: `${localDay}T12:00:00.000Z`,
});

const hEvents = (days) => days.map((day, index) => ev('H', index + 1, day));
const JAN_H = hEvents(['2027-01-10', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14']);

const build = (input = {}) => buildAgendaPaths({
  paths: [path()],
  stories: STORIES,
  today: TODAY,
  ...input,
});

const ids = (views) => views.map((view) => view.id);
const storyIds = (view) => view.stories.map((entry) => String(entry.story.story_id));

test('hiç okunmamış: readCount 0, nextStory ilk hikâye, completed false', () => {
  const { current } = build();
  expect(current.id).toBe('p1');
  expect(current.title).toBe('Path 1');
  expect(current.idea).toBe('Idea 1');
  expect(current.publishMonth).toBe('2027-01');
  expect(current.total).toBe(5);
  expect(current.readCount).toBe(0);
  expect(storyIds(current)).toEqual(['1', '2', '3', '4', '5']);
  expect(current.stories.every((entry) => entry.read === false)).toBe(true);
  expect(current.nextStory.story_id).toBe(1);
  expect(current.hasDeep).toBe(false);
  expect(current.completed).toBe(false);
  expect(current.completedDay).toBeNull();
  expect(current.inWindow).toBe(false);
});

test('kısmen okunmuş: nextStory ilk okunmamış hikâye', () => {
  const { current } = build({
    readIds: new Set(['1', '3']),
    careerEvents: [ev('H', 2, '2027-01-10')],
  });
  expect(current.readCount).toBe(3);
  expect(current.stories.map((entry) => entry.read)).toEqual([true, true, true, false, false]);
  expect(current.nextStory.story_id).toBe(4);
});

test('açılamayan hikâye atlanır; hepsi kilitliyse ilk okunmamış döner', () => {
  const calls = [];
  const skipped = build({
    readIds: ['1'],
    canOpen: (storyId) => {
      calls.push(storyId);
      return storyId !== '2';
    },
  }).current;
  expect(skipped.nextStory.story_id).toBe(3);
  expect(calls.every((id) => typeof id === 'string')).toBe(true);

  const locked = build({ readIds: ['1'], canOpen: () => false }).current;
  expect(locked.nextStory.story_id).toBe(2);
});

test('hepsi okunmuş ama D yok: completed false, hasDeep false, nextStory null', () => {
  const { current, pages } = build({ careerEvents: JAN_H });
  expect(current.readCount).toBe(5);
  expect(current.nextStory).toBeNull();
  expect(current.hasDeep).toBe(false);
  expect(current.completed).toBe(false);
  expect(current.completedDay).toBeNull();
  expect(current.inWindow).toBe(false);
  expect(pages).toEqual([]);
});

test('tamamlanmış, pencere içinde: completedDay son gerekli olayın günü, inWindow true', () => {
  // H: 1..5 → '2027-01-10'..'2027-01-14', D: hikâye 2 → '2027-01-20'
  const { current, pages } = build({
    today: '2027-01-25',
    careerEvents: [...JAN_H, ev('D', 2, '2027-01-20')],
  });
  expect(current.hasDeep).toBe(true);
  expect(current.completed).toBe(true);
  expect(current.completedDay).toBe('2027-01-20');
  expect(current.inWindow).toBe(true);
  expect(ids(pages)).toEqual(['p1']);
});

test('completedDay: en erken D ile hikâye başına en erken H arasından en geç olan', () => {
  const { current } = build({
    careerEvents: [
      ...JAN_H,
      ev('H', 5, '2027-01-02'), // story 5 re-read earlier: its earliest H is now 01-02
      ev('D', 3, '2027-01-12'),
      ev('D', 1, '2027-01-05'), // earliest D
      ev('D', 6, '2027-01-01'), // not on this path
    ],
  });
  expect(current.completed).toBe(true);
  expect(current.completedDay).toBe('2027-01-13');
});

test('D olayı yolda olmayan hikâye için ise hasDeep false', () => {
  const { current } = build({ careerEvents: [...JAN_H, ev('D', 6, '2027-01-14')] });
  expect(current.hasDeep).toBe(false);
  expect(current.completed).toBe(false);
});

test('tamamlanmış, pencere dışında: completedDay 2027-02-03 → inWindow false', () => {
  const result = build({
    today: '2027-02-10',
    careerEvents: [...JAN_H, ev('D', 1, '2027-02-03')],
  });
  expect(result.current).toBeNull();
  expect(ids(result.archive)).toEqual(['p1']);
  const [view] = result.archive;
  expect(view.completed).toBe(true);
  expect(view.completedDay).toBe('2027-02-03');
  expect(view.inWindow).toBe(false);
  expect(ids(result.pages)).toEqual(['p1']);
});

test('yayından önce okunmuş hikâyeler sayılır', () => {
  const novH = hEvents(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05']);
  const { current } = build({ careerEvents: [...novH, ev('D', 1, '2026-11-06')] });
  expect(current.readCount).toBe(5);
  expect(current.completed).toBe(true);
  expect(current.completedDay).toBe('2026-11-06');
  expect(current.inWindow).toBe(true);
});

test('H olayı olmayan okunmuş hikâye (yalnızca readIds) sayılır ve completedDay’i bozmaz', () => {
  const { current } = build({
    readIds: new Set(['5']),
    careerEvents: [...JAN_H.slice(0, 4), ev('D', 1, '2027-01-11')],
  });
  expect(current.readCount).toBe(5);
  expect(current.stories[4].read).toBe(true);
  expect(current.completed).toBe(true);
  expect(current.completedDay).toBe('2027-01-13');
});

test('kredi sınırına takılmış H olayı da okuma sayılır', () => {
  const sameDay = [1, 2, 3, 4].map((id) => ev('H', id, '2027-01-10'));
  const { current } = build({ careerEvents: sameDay });
  expect(current.readCount).toBe(4);
  expect(current.stories[3].read).toBe(true);
  expect(current.nextStory.story_id).toBe(5);
});

test('olay alanları snake_case de okunur ve kimlikler string olarak karşılaştırılır', () => {
  const snake = [1, 2, 3, 4, 5].map((id) => ({ credit_type: 'H', story_id: id, local_day: '2027-01-10' }));
  const { current } = build({
    paths: [path({ storyIds: [1, 2, 3, 4, 5] })],
    careerEvents: [...snake, { credit_type: 'D', story_id: 4, local_day: '2027-01-11' }],
  });
  expect(current.readCount).toBe(5);
  expect(current.completed).toBe(true);
  expect(current.completedDay).toBe('2027-01-11');
});

test('eksik hikâyeye işaret eden yol hiçbir listede yok', () => {
  const result = build({
    today: '2027-03-01',
    paths: [
      path({ id: 'broken-current', publishMonth: '2027-03', storyIds: ['1', '99'] }),
      path({ id: 'broken-old', publishMonth: '2027-01', storyIds: ['1', '99'] }),
    ],
    careerEvents: [ev('H', 1, '2027-01-10'), ev('D', 1, '2027-01-10')],
  });
  expect(result).toEqual({ current: null, archive: [], pages: [] });
});

test('storyIds boş olan yol hiçbir listede yok', () => {
  const result = build({
    today: '2027-03-01',
    paths: [
      path({ id: 'empty-current', publishMonth: '2027-03', storyIds: [] }),
      path({ id: 'empty-old', publishMonth: '2027-01', storyIds: [] }),
    ],
  });
  expect(result).toEqual({ current: null, archive: [], pages: [] });
});

test('gelecek ayın yolu görünmez; bu ay yol yoksa current null', () => {
  const allDone = [...JAN_H, ev('D', 1, '2027-01-14')];
  const result = build({
    paths: [path({ id: 'future', publishMonth: '2027-02' })],
    careerEvents: allDone,
  });
  expect(result).toEqual({ current: null, archive: [], pages: [] });

  const withPast = build({
    today: '2027-03-15',
    paths: [path({ id: 'old', publishMonth: '2027-01' }), path({ id: 'future', publishMonth: '2027-04' })],
  });
  expect(withPast.current).toBeNull();
  expect(ids(withPast.archive)).toEqual(['old']);
});

test('archive ve pages sıralaması', () => {
  const result = build({
    today: '2027-04-10',
    paths: [
      path({ id: 'jan', publishMonth: '2027-01', storyIds: ['1'] }),
      path({ id: 'apr', publishMonth: '2027-04', storyIds: ['2'] }),
      path({ id: 'mar', publishMonth: '2027-03', storyIds: ['3'] }),
      path({ id: 'feb', publishMonth: '2027-02', storyIds: ['4'] }),
    ],
    careerEvents: [
      ev('H', 1, '2027-01-05'), ev('D', 1, '2027-03-20'), // jan done 03-20
      ev('H', 2, '2027-04-02'), ev('D', 2, '2027-04-03'), // apr done 04-03
      ev('H', 3, '2027-03-01'), ev('D', 3, '2027-03-02'), // mar done 03-02
      ev('H', 4, '2027-02-01'), // feb not done
    ],
  });
  expect(result.current.id).toBe('apr');
  expect(ids(result.archive)).toEqual(['mar', 'feb', 'jan']);
  expect(ids(result.pages)).toEqual(['apr', 'jan', 'mar']);
});

test('paths boş, careerEvents null, today eksik: çökmez, boş sonuç', () => {
  const empty = { current: null, archive: [], pages: [] };
  expect(buildAgendaPaths()).toEqual(empty);
  expect(buildAgendaPaths({ paths: [], stories: STORIES, careerEvents: null, today: TODAY })).toEqual(empty);
  expect(buildAgendaPaths({ paths: [path()], stories: STORIES, careerEvents: null })).toEqual(empty);
  expect(buildAgendaPaths({ paths: null, stories: null, readIds: null, careerEvents: null, today: TODAY })).toEqual(empty);
});

describe('detectNewAgendaPages', () => {
  const page = (id, completedDay) => ({ id, completedDay });

  test('detectNewAgendaPages: bugün tamamlanan ve önceki kümede olmayan yol döner', () => {
    const pages = build({ careerEvents: [...JAN_H, ev('D', 1, TODAY)] }).pages;
    expect(ids(detectNewAgendaPages(new Set(), pages, TODAY))).toEqual(['p1']);
    expect(ids(detectNewAgendaPages([], pages, TODAY))).toEqual(['p1']);
  });

  test('detectNewAgendaPages: geçmişte tamamlanmış yol sonradan belirse dönmez', () => {
    expect(detectNewAgendaPages(new Set(), [page('p1', '2027-01-10')], TODAY)).toEqual([]);
  });

  test('detectNewAgendaPages: önceki kümede olan yol dönmez', () => {
    const pages = [page('p1', TODAY), page('p2', TODAY)];
    expect(ids(detectNewAgendaPages(new Set(['p1']), pages, TODAY))).toEqual(['p2']);
    expect(ids(detectNewAgendaPages(['p1', 'p2'], pages, TODAY))).toEqual([]);
  });
});

describe('ay sınırı', () => {
  const H_JAN = hEvents(['2027-01-27', '2027-01-28', '2027-01-29', '2027-01-30', '2027-01-31']);

  test('31 Ocak tamamlanan Ocak yolu 1 Şubat günü arşivde ve gündemdeyken işaretli', () => {
    const { current, archive } = build({
      today: '2027-02-01',
      careerEvents: [...H_JAN, ev('D', 3, '2027-01-31')],
    });
    expect(current).toBeNull();
    expect(ids(archive)).toEqual(['p1']);
    expect(archive[0].completed).toBe(true);
    expect(archive[0].completedDay).toBe('2027-01-31');
    expect(archive[0].inWindow).toBe(true);
  });

  test('1 Şubat tamamlanan Ocak yolu gündemdeyken işaretini almaz', () => {
    const { archive } = build({
      today: '2027-02-01',
      careerEvents: [...H_JAN.slice(0, 4), ev('H', 5, '2027-02-01'), ev('D', 3, '2027-01-31')],
    });
    expect(archive[0].completed).toBe(true);
    expect(archive[0].completedDay).toBe('2027-02-01');
    expect(archive[0].inWindow).toBe(false);
  });

  test('UTC olarak Şubat ama yerel gün 31 Ocak olan olay localDay ile sayılır', () => {
    const westOfUtc = { ...ev('H', 5, '2027-01-31'), occurredAt: '2027-02-01T03:30:00.000Z' };
    const { archive } = build({
      today: '2027-02-01',
      careerEvents: [...H_JAN.slice(0, 4), westOfUtc, ev('D', 3, '2027-01-30')],
    });
    expect(archive[0].completedDay).toBe('2027-01-31');
    expect(archive[0].inWindow).toBe(true);
  });

  test('31 Ocak ile 1 Şubat arasında güncel yol değişir', () => {
    const paths = [path(), path({ id: 'p2', publishMonth: '2027-02', title: 'Path 2' })];
    const jan = build({ paths, today: '2027-01-31' });
    expect(jan.current.id).toBe('p1');
    expect(ids(jan.archive)).toEqual([]);
    const feb = build({ paths, today: '2027-02-01' });
    expect(feb.current.id).toBe('p2');
    expect(ids(feb.archive)).toEqual(['p1']);
  });
});
