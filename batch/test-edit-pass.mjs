#!/usr/bin/env node
// Tests for the edit-pass helpers.
//   node batch/test-edit-pass.mjs
// Named test-*.mjs (not *.test.mjs) so Jest, which runs the app's tests, skips it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  humanRulesFrom, buildSystem, buildUserMessage, parseEdit, sampleEvenly, numbersChanged, changedShare,
  tellFindings, editorFindings, compareEdit,
} from './lib/edit-pass.mjs';

const COLONS = 'Savı şuydu: erken bir tesadüf sonucu kilitler. Sonuç kayıtlarda duruyor: kusur azaldı. Değişen satış biçimiydi: teklif yöneticiye gitti.';
const NO_COLONS = 'Erken bir tesadüfün sonucu kilitlediğini savundu. Kayıtlara göre kusur azaldı. Teklif artık yöneticiye gidiyordu.';

const INSTRUCTIONS = '## Voice\nvoice text\n\n## Keep the prose human\n\nThese are the tells.\n\n- Rule one.\n- Rule two.\n\n## Sources and facts\n\n- Other.\n';

test('humanRulesFrom returns the body of "Keep the prose human" and stops at the next heading', () => {
  assert.equal(humanRulesFrom(INSTRUCTIONS), 'These are the tells.\n\n- Rule one.\n- Rule two.');
});

test('humanRulesFrom throws when the section is missing', () => {
  assert.throws(() => humanRulesFrom('## Voice\ntext\n'), /Keep the prose human/);
});

test('buildSystem fills the language name and the rules', () => {
  const out = buildSystem('Edit {LANG_NAME}.\n{HUMAN_RULES}', { langName: 'Turkish', humanRules: '- Rule one.' });
  assert.equal(out, 'Edit Turkish.\n- Rule one.');
});

test('buildSystem throws when a placeholder is left unfilled', () => {
  assert.throws(() => buildSystem('Edit {LANG_NAME} in {LEN_STORY} words.', { langName: 'Turkish', humanRules: '' }), /\{LEN_STORY\}/);
});

test('buildUserMessage lists every finding and carries the story in a story fence', () => {
  const out = buildUserMessage(['Turkish: 6 colons outside quotes (keep ≤ 2)', '"X değil, Y" ×3 (keep ≤ 1)'], '[[open]]\nMetin.');
  assert.match(out, /- Turkish: 6 colons outside quotes \(keep ≤ 2\)\n- "X değil, Y" ×3 \(keep ≤ 1\)/);
  assert.match(out, /```story\n\[\[open\]\]\nMetin\.\n```/);
});

test('parseEdit returns the trimmed body of the story fence', () => {
  assert.equal(parseEdit('```story\n[[open]]\nMetin.\n```\n'), '[[open]]\nMetin.');
});

test('parseEdit returns null when there is no story fence', () => {
  assert.equal(parseEdit('Here is the edited story: [[open]] Metin.'), null);
});

test('sampleEvenly spreads the picks over the whole list, first item included', () => {
  assert.deepEqual(sampleEvenly([10, 20, 30, 40, 50, 60, 70, 80, 90, 100], 5), [10, 30, 50, 70, 90]);
});

test('sampleEvenly returns the whole list when it is shorter than the sample', () => {
  assert.deepEqual(sampleEvenly([1, 2, 3], 20), [1, 2, 3]);
});

test('numbersChanged reports a number the edit altered', () => {
  assert.deepEqual(numbersChanged('1957 baharında 14 geçiş saydı.', '1957 baharında 15 geçiş saydı.'), { missing: ['14'], added: ['15'] });
});

test('numbersChanged reports nothing when only the wording moved', () => {
  assert.equal(numbersChanged('1957 baharında 14 geçiş saydı.', 'Baharda, 1957 yılında, 14 geçiş saydı.'), null);
});

test('changedShare is 0 for an untouched story', () => {
  const text = 'İlk cümle burada. İkinci cümle de burada.';
  assert.equal(changedShare(text, text), 0);
});

test('changedShare is the share of sentences that are new in the edit', () => {
  const before = 'İlk cümle burada. İkinci cümle de burada. Üçüncü cümle. Dördüncü cümle.';
  const after = 'İlk cümle burada. İkinci cümle değişti. Üçüncü cümle. Dördüncü cümle.';
  assert.equal(changedShare(before, after), 0.25);
});

test('tellFindings lists the scanner warnings without the summary score line', () => {
  assert.deepEqual(tellFindings(COLONS, 'tr'), ['Turkish: 3 colons outside quotes (keep ≤ 2)']);
});

test('compareEdit shows the tells and the score going down after a fix', () => {
  const c = compareEdit(COLONS, NO_COLONS, 'tr');
  assert.equal(c.tellsBefore, 1);
  assert.equal(c.tellsAfter, 0);
  assert.ok(c.scoreAfter < c.scoreBefore);
  assert.equal(c.changed, 1);
  assert.equal(c.numbers, null);
});

test('compareEdit lists a validation error the edit introduced', () => {
  const c = compareEdit(`${COLONS} $$**Başlık.** Ders.$$`, `${NO_COLONS} $$**Başlık.** Ders.`, 'tr');
  assert.ok(c.newErrors.some((e) => /unbalanced marker \$\$/.test(e)));
});

test('compareEdit reports no new error for an untouched story', () => {
  assert.deepEqual(compareEdit(COLONS, COLONS, 'tr').newErrors, []);
});

test('editorFindings leaves out findings that question a fact, which an editor cannot settle', () => {
  const text = `Yüzde yirmi daha az hata yaptılar. ${COLONS}`;
  assert.equal(tellFindings(text, 'tr').some((f) => f.startsWith('oran / pay uydurma')), true);
  assert.deepEqual(editorFindings(text, 'tr'), ['Turkish: 3 colons outside quotes (keep ≤ 2)']);
});
