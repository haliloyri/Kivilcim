jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false, lang: 'tr' }) }));
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AgendaPathSection from '../AgendaPathSection';
import { toUpperFor } from '../../../utils/locale';

// Sub-block labels render as eyebrows (upper case).
const eyebrow = (text) => toUpperFor(text, 'tr');

const p = {
  background: '#F6F1E7', surfaceSoft: '#FBF8F2', hairline: '#E5DEC9', petrol: '#134E5E', onPetrol: '#FFFFFF',
  amber: '#E87A24', onAmber: '#FFFFFF', amberText: '#A8500C', amberTrack: '#EADFCB', text: '#0B2B33', textSecondary: '#5B6078',
};

const story = (id) => ({ story_id: id, title: `Hikaye ${id}` });
const view = (overrides = {}) => ({
  id: 'p1',
  title: 'Yapay zekâ ve iş',
  idea: 'Araçlar değişir, yargı kalır.',
  publishMonth: '2026-12',
  total: 3,
  readCount: 1,
  stories: [{ story: story('1'), read: true }, { story: story('2'), read: false }, { story: story('3'), read: false }],
  nextStory: story('2'),
  hasDeep: false,
  completed: false,
  completedDay: null,
  inWindow: false,
  ...overrides,
});
const allRead = (v) => ({ ...v, readCount: v.total, stories: v.stories.map((entry) => ({ ...entry, read: true })), nextStory: null });

const render = (agenda, props = {}) => {
  let tree;
  act(() => { tree = TestRenderer.create(<AgendaPathSection agenda={agenda} onOpenStory={jest.fn()} p={p} {...props} />); });
  return tree;
};
const texts = (tree) => tree.root.findAll((n) => n.type === 'Text').map((n) => [].concat(n.props.children).join(''));
const button = (tree, label) => tree.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];

test('üç liste de boşsa hiçbir şey çizmez', () => {
  const tree = render({ current: null, archive: [], pages: [] });
  expect(tree.toJSON()).toBeNull();
});

test('bu ayın yolu: başlık, ilerleme ve sıradaki hikâye düğmesi; basınca onOpenStory(nextStory kimliği)', () => {
  const onOpenStory = jest.fn();
  const tree = render({ current: view(), archive: [], pages: [] }, { onOpenStory });
  const shown = texts(tree);
  expect(shown).toContain('Gündem Yolu');
  expect(shown).toContain(eyebrow('Bu ayın yolu'));
  expect(shown).toContain('Yapay zekâ ve iş');
  expect(shown).toContain('Araçlar değişir, yargı kalır.');
  expect(shown).toContain('1/3 hikâye');
  const cta = button(tree, 'Sıradaki hikâyeyi oku');
  expect(cta).toBeDefined();
  act(() => { cta.props.onPress(); });
  expect(onOpenStory).toHaveBeenCalledWith('2');
});

test('hepsi okunmuş, D yok: needsDeep metni görünür, düğme yok', () => {
  const tree = render({ current: allRead(view()), archive: [], pages: [] });
  const shown = texts(tree);
  expect(shown).toContain('Bir hikâyede içgörünü kaydet, sayfa senin olsun.');
  expect(shown).not.toContain('Sıradaki hikâyeyi oku');
  expect(button(tree, 'Sıradaki hikâyeyi oku')).toBeUndefined();
});

test('tamamlanmış ve inWindow: iki işaret de görünür', () => {
  const done = { ...allRead(view()), hasDeep: true, completed: true, completedDay: '2026-12-10', inWindow: true };
  const tree = render({ current: done, archive: [], pages: [] });
  const shown = texts(tree);
  expect(shown).toContain('Sayfa defterinde');
  expect(shown).toContain('Gündemdeyken tamamlandı');
  expect(shown).not.toContain('Bir hikâyede içgörünü kaydet, sayfa senin olsun.');
});

test('defterde yalnızca kazanılan sayfalar listelenir', () => {
  const earned = { ...allRead(view({ id: 'old', title: 'Kriz ve güven', publishMonth: '2026-10' })), hasDeep: true, completed: true, completedDay: '2026-11-02' };
  const open = view({ id: 'mid', title: 'Baskı altında karar', publishMonth: '2026-11' });
  const tree = render({ current: null, archive: [open, earned], pages: [earned] });
  const notebook = tree.root.findByProps({ testID: 'agenda-notebook' });
  const pageTitles = notebook.findAll((n) => n.type === 'Text').map((n) => [].concat(n.props.children).join(''));
  expect(pageTitles).toContain('Kriz ve güven');
  expect(pageTitles).not.toContain('Baskı altında karar');
  expect(texts(tree)).toContain(eyebrow('Defter'));
  // onSharePage undefined: the page is not a button.
  expect(notebook.findAll((n) => typeof n.props.onPress === 'function')).toHaveLength(0);
});

test('defter sayfası onSharePage verilince dokunulur', () => {
  const earned = { ...allRead(view()), hasDeep: true, completed: true, completedDay: '2026-12-10' };
  const onSharePage = jest.fn();
  const tree = render({ current: null, archive: [], pages: [earned] }, { onSharePage });
  act(() => { button(tree, 'Yapay zekâ ve iş').props.onPress(); });
  expect(onSharePage).toHaveBeenCalledWith(earned);
});

test('current null, archive dolu: bu ayın yolu başlığı çizilmez', () => {
  const onOpenStory = jest.fn();
  const old = view({ id: 'old', title: 'Kriz ve güven', publishMonth: '2026-10' });
  const tree = render({ current: null, archive: [old], pages: [] }, { onOpenStory });
  const shown = texts(tree);
  expect(shown).not.toContain(eyebrow('Bu ayın yolu'));
  expect(shown).not.toContain(eyebrow('Defter'));
  expect(shown).toContain(eyebrow('Önceki yollar'));
  expect(shown).not.toContain('Hikaye 2');
  const row = button(tree, 'Kriz ve güven');
  act(() => { row.props.onPress(); });
  expect(texts(tree)).toContain('Hikaye 2');
  act(() => { button(tree, 'Hikaye 2').props.onPress(); });
  expect(onOpenStory).toHaveBeenCalledWith('2');
});
