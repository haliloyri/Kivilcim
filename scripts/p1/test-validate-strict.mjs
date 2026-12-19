#!/usr/bin/env node
// Tests for the strict checks of the skill writing line.
//   node scripts/p1/test-validate-strict.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateP1 } from './validate.mjs';
import { validateBrief } from './validate-brief.mjs';

const moves = (de = 'place') => ({
  en: { move: 'object', idea: 'x' }, es: { move: 'action', idea: 'x' },
  tr: { move: 'number', idea: 'x' }, de: { move: de, idea: 'x' },
});
const filler = (n) => Array.from({ length: n }, () => 'word').join(' ');
const story = ({ before = 50, after = 50, lesson = 'A price is an offer you may decline. The bid on the loaf came in low. That lets you wait.' } = {}) => `[[open]]
Open line here.
[[story]]
${filler(before)} ##the turn## ${filler(after)} Collins stayed.
[[lessons]]
$$**Read a price as an offer.** ${lesson}$$
[[reflect]]
&&What would you change?&&
[[use]]
%%context:self | A :: "b"%%
[[pocket]]
@@Pocket line.@@`;
const has = (r, re) => r.errors.some((e) => re.test(e));
const strictRun = (text, brief = { opening_moves: moves() }) => validateP1(text, 'en', { brief });

test('highlight in the middle passes, near the start fails', () => {
  assert.equal(has(strictRun(story()), /highlight/), false);
  assert.equal(has(strictRun(story({ before: 5, after: 95 })), /highlight.*want 35–75%/), true);
});

test('without a brief the strict checks do not run', () => {
  const r = validateP1(story({ before: 5, after: 95 }), 'en');
  assert.equal(r.strict, false);
  assert.equal(has(r, /highlight/), false);
});

test('lesson first sentence: number, example opener and story name are rejected', () => {
  assert.equal(has(strictRun(story()), /first sentence/), false);
  assert.equal(has(strictRun(story({ lesson: 'In 1994 a price was an offer. A baker waits. That helps.' })), /a number/), true);
  assert.equal(has(strictRun(story({ lesson: 'Imagine a baker who hears a low bid. She waits. That helps.' })), /example opener/), true);
  assert.equal(has(strictRun(story({ lesson: 'When Collins stayed, the price was an offer. A baker waits. That helps.' })), /story name "Collins"/), true);
});

test('opening moves must differ across the four languages', () => {
  assert.equal(has(strictRun(story()), /opening moves/), false);
  assert.equal(has(strictRun(story(), { opening_moves: moves('object') }), /opening moves must differ/), true);
});

test('brief gate: thin facts are a gate, not a format error', () => {
  const b = {
    kind: 'anecdote', category_profile: 'liderlik', book: { title: 'T', author: 'A' }, confidence: 'medium',
    sources: ['https://example.org'], facts: ['a', 'b'], scene_details: ['c', 'd'], opening_moves: moves(),
    midpoint_turn: { open_point: 'q', answer_fact: 'a' }, mirror_moment: { scene: 's', reader_parallel: 'p' },
    lessons: [{ idea: 'i', anchor: 'a' }], reflect_final: 'r', pocket_idea: 'p',
    use_cases: [{ context: 'self' }, { context: 'meeting' }, { context: 'family' }],
  };
  const r = validateBrief(b);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.gate, ['facts 2/6']);
});

test('lesson template breakers: long sentence, role subject, coaching frame', () => {
  const long = Array.from({ length: 30 }, () => 'word').join(' ');
  assert.equal(has(strictRun(story({ lesson: `A price is an offer. ${long}. That helps.` })), /sentence 2 has 30 words/), true);
  assert.equal(has(strictRun(story({ lesson: 'A price is an offer you may decline. A baker hears a low bid. That helps.' })), /bare role as subject/), true);
  assert.equal(has(strictRun(story({ lesson: 'A price is an offer you may decline. The bid came in low on Friday. Once you notice that, you can wait.' })), /template phrase "once you notice"/), true);
  assert.equal(has(strictRun(story({ lesson: 'A price is an offer you may decline. The bid came in low on Friday. Waiting costs nothing here.' })), /lesson:/), false);
});

test('reflect: stock stem is rejected', () => {
  const t = story({ lesson: 'A price is an offer you may decline. The bid came in low on Friday. Waiting costs nothing here.' });
  assert.equal(has(strictRun(t.replace('&&What would you change?&&', '&&The last time a bid came in, what did you do?&&')), /stock question stem/), true);
  assert.equal(has(strictRun(t), /stock question stem/), false);
});

test('story question mark outside a quote is rejected, inside a quote is fine', () => {
  const ok = 'A price is an offer you may decline. The bid on the loaf came in low. Waiting costs nothing here.';
  const t = story({ lesson: ok });
  assert.equal(has(strictRun(t.replace('Collins stayed.', 'Would Collins stay? Collins stayed.')), /question mark\(s\) outside a quote/), true);
  assert.equal(has(strictRun(t.replace('Collins stayed.', '"Will you stay?" Collins stayed.')), /question mark/), false);
});

test('lesson example: office scene and semicolon are rejected', () => {
  assert.equal(has(strictRun(story({ lesson: 'A price is an offer you may decline. The report came back from the manager on Friday. Waiting costs nothing here.' })), /office scene/), true);
  assert.equal(has(strictRun(story({ lesson: 'A price is an offer you may decline. The bid came in low; nobody blinked. Waiting costs nothing here.' })), /semicolon/), true);
});

test('reflect: "the one thing" is rejected', () => {
  const t = story({ lesson: 'A price is an offer you may decline. The bid on the loaf came in low. Waiting costs nothing here.' });
  assert.equal(has(strictRun(t.replace('&&What would you change?&&', '&&At your table, what is the one thing nobody says?&&')), /stock phrase/), true);
});

test('lesson text outside the $$ card is rejected', () => {
  const t = story({ lesson: 'A price is an offer you may decline. The bid on the loaf came in low. Waiting costs nothing here.' });
  assert.equal(has(strictRun(t), /inside one \$\$/), false);
  const broken = t.replace(/came in low\. Waiting costs nothing here\.\$\$/, () => 'came in low.$$ Waiting costs nothing here.');
  assert.notEqual(broken, t);
  assert.equal(has(strictRun(broken), /inside one \$\$/), true);
});
