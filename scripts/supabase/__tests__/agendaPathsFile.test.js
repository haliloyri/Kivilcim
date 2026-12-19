const { validateAgendaPathsFile } = require('../agendaPathsFile');

const ok = { id: '2027-01-a', publishMonth: '2027-01', storyIds: [1, 2, 3, 4, 5],
  translations: { tr: { title: 'T', idea: 'I' }, en: { title: 'T', idea: 'I' }, es: { title: 'T', idea: 'I' }, de: { title: 'T', idea: 'I' } } };
const known = new Set([1, 2, 3, 4, 5, 6, 7, 8]);

test('geçerli dosya hata vermez', () => {
  expect(validateAgendaPathsFile({ paths: [ok] }, { knownStoryIds: known })).toEqual([]);
});
test('5’ten az ya da 7’den çok hikâye reddedilir', () => {
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4, 5, 6, 7, 8] }] }, { knownStoryIds: known })).toHaveLength(1);
});
test('eksik dil, bilinmeyen hikâye, yinelenen hikâye, bozuk ay, yinelenen id reddedilir', () => {
  const { de, ...threeLangs } = ok.translations;
  expect(validateAgendaPathsFile({ paths: [{ ...ok, translations: threeLangs }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4, 99] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 1, 2, 3, 4] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, publishMonth: '2027-1' }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [ok, ok] }, { knownStoryIds: known })).toHaveLength(1);
});
test('aynı aya iki yol reddedilir', () => {
  expect(validateAgendaPathsFile({ paths: [ok, { ...ok, id: '2027-01-b' }] }, { knownStoryIds: known })).toHaveLength(1);
});
