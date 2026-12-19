#!/usr/bin/env node
// Brief gate for the skill writing line (hikaye-brief → hikaye-yaz).
//   node scripts/p1/validate-brief.mjs <briefDir> [key ...]
//   node scripts/p1/validate-brief.mjs staging/p1-writer/brief 218-02 222-02
//
// OK    the brief can be written from.
// GATE  facts or scene_details are under BRIEF_MIN: do not write the story,
//       mark the title "ikinci kaynak gerek".
// FAIL  the brief is malformed (missing field, repeated opening move, …).
// Exit code 1 when any brief is GATE or FAIL.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, OPENING_MOVES, KINDS, CATEGORY_PROFILES, BRIEF_MIN } from './lang-config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CONTEXTS = ['meeting', 'oneonone', 'family', 'social', 'self'];
const text = (v) => typeof v === 'string' && v.trim().length > 0;

export const checkOpeningMoves = (moves) => {
  const out = [];
  const used = LANGS.map((l) => moves?.[l]?.move);
  LANGS.forEach((l, i) => {
    if (!OPENING_MOVES.includes(used[i])) out.push(`opening_moves.${l}.move must be one of ${OPENING_MOVES.join(', ')}; got "${used[i]}"`);
    if (!text(moves?.[l]?.idea)) out.push(`opening_moves.${l}.idea is empty`);
  });
  if (new Set(used).size !== LANGS.length) out.push(`opening moves must differ across languages; got ${LANGS.map((l, i) => `${l}:${used[i]}`).join(' ')}`);
  return out;
};

export const validateBrief = (b) => {
  const errors = [];
  const gate = [];
  if (!KINDS.includes(b.kind)) errors.push(`kind must be ${KINDS.join(' | ')}`);
  if (!CATEGORY_PROFILES.includes(b.category_profile)) errors.push(`category_profile must be one of ${CATEGORY_PROFILES.join(', ')}`);
  if (!text(b.book?.title) || !text(b.book?.author)) errors.push('book.title and book.author are required');
  if (!['high', 'medium', 'low'].includes(b.confidence)) errors.push('confidence must be high | medium | low');
  if (!Array.isArray(b.sources) || !b.sources.length) errors.push('sources: at least one URL actually read');
  const min = BRIEF_MIN[b.kind] || BRIEF_MIN.anecdote;
  const facts = Array.isArray(b.facts) ? b.facts.length : 0;
  const scene = Array.isArray(b.scene_details) ? b.scene_details.length : 0;
  if (facts < min.facts) gate.push(`facts ${facts}/${min.facts}`);
  if (scene < min.scene_details) gate.push(`scene_details ${scene}/${min.scene_details}`);
  errors.push(...checkOpeningMoves(b.opening_moves));
  if (/\?/.test(b.midpoint_turn?.open_point || '')) errors.push('midpoint_turn.open_point is a statement, not a question');
  if (!text(b.midpoint_turn?.open_point) || !text(b.midpoint_turn?.answer_fact)) errors.push('midpoint_turn needs open_point and answer_fact');
  if (!text(b.mirror_moment?.scene) || !text(b.mirror_moment?.reader_parallel)) errors.push('mirror_moment needs scene and reader_parallel');
  if (!text(b.lessons?.[0]?.idea) || !text(b.lessons?.[0]?.anchor)) errors.push('lessons[0] needs idea and anchor');
  const uses = Array.isArray(b.use_cases) ? b.use_cases : [];
  if (uses.length !== 3) errors.push(`use_cases: exactly 3, got ${uses.length}`);
  if (uses.some((u) => !CONTEXTS.includes(u.context))) errors.push(`use_cases[].context must be one of ${CONTEXTS.join(', ')}`);
  if (new Set(uses.map((u) => u.context)).size < 2) errors.push('use_cases: at least 2 distinct contexts');
  if (!text(b.reflect_final) || !text(b.pocket_idea)) errors.push('reflect_final and pocket_idea are required');
  return { errors, gate };
};

const main = () => {
  const [dir, ...keys] = process.argv.slice(2);
  if (!dir) { console.error('usage: node scripts/p1/validate-brief.mjs <briefDir> [key ...]'); process.exit(2); }
  const list = keys.length ? keys : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
  let bad = 0;
  const low = [];
  for (const key of list) {
    const file = path.join(dir, `${key}.json`);
    let b;
    try { b = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`FAIL ${file}\n   ✗ ${e.message}`); bad += 1; continue; }
    const { errors, gate } = validateBrief(b);
    if (CATEGORY_PROFILES.includes(b.category_profile)
      && !fs.existsSync(path.join(ROOT, '.claude/skills/hikaye-yaz/references', `kat-${b.category_profile}.md`))) errors.push(`profile file kat-${b.category_profile}.md is missing`);
    const status = errors.length ? 'FAIL' : gate.length ? 'GATE' : 'OK  ';
    console.log(`${status} ${file} (${b.kind}, ${b.category_profile}, confidence ${b.confidence})`);
    if (gate.length) console.log(`   ⛔ ikinci kaynak gerek: ${gate.join(', ')}`);
    errors.forEach((e) => console.log(`   ✗ ${e}`));
    if (b.confidence === 'low') low.push(key);
    if (errors.length || gate.length) bad += 1;
  }
  console.log(`\n${list.length - bad}/${list.length} passed${low.length ? ` · low confidence: ${low.join(', ')}` : ''}`);
  process.exit(bad ? 1 : 0);
};

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
