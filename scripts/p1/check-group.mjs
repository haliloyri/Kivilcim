#!/usr/bin/env node
// Cross-story sameness check for one group of stories in one language.
// Each story is written in its own context, so every writer can land on the
// same lesson skeleton or question stem. validate.mjs sees one file at a time;
// this script compares the group.
//   node scripts/p1/check-group.mjs <lang> <dir> <key> <key> [...]
// A finding = the same opening words in two or more stories, for: the lesson
// title, each lesson sentence, the reflection question, the pocket line.
// Exit code 1 when anything repeats.
import fs from 'node:fs';
import path from 'node:path';

const [lang, dir, ...keys] = process.argv.slice(2);
if (!lang || !dir || keys.length < 2) { console.error('usage: node scripts/p1/check-group.mjs <lang> <dir> <key> <key> [...]'); process.exit(2); }

const section = (text, name) => (new RegExp(`\\[\\[${name}\\]\\]\\s*\\n([\\s\\S]*?)(?=\\n\\s*\\[\\[\\w+\\]\\]|$)`).exec(text)?.[1] || '').trim();
const head = (s, n) => s.toLocaleLowerCase(lang).replace(/[^\p{L}\p{N}\s'’]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, n).join(' ');
const sentences = (s) => s.replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2);

const slots = {};
const add = (slot, key, value) => { if (value) ((slots[slot] ||= {})[value] ||= []).push(key); };
for (const key of keys) {
  const text = fs.readFileSync(path.join(dir, `${key}.md`), 'utf8');
  const lesson = section(text, 'lessons').replace(/\$\$/g, '');
  add('lesson title, first word', key, head(/\*\*([^*]+)\*\*/.exec(lesson)?.[1] || '', 1));
  sentences(lesson.replace(/\*\*[^*]+\*\*/g, '')).forEach((x, i) => add(`lesson sentence ${i + 1}, first 2 words`, key, head(x, 2)));
  add('reflect, first word', key, head(section(text, 'reflect').replace(/&/g, ''), 1));
  add('reflect, first 3 words', key, head(section(text, 'reflect').replace(/&/g, ''), 3));
  add('pocket, first 2 words', key, head(section(text, 'pocket').replace(/@/g, ''), 2));
}

let found = 0;
Object.entries(slots).forEach(([slot, values]) => Object.entries(values).forEach(([value, ks]) => {
  // A whole group of imperative titles is a pattern; two that share a verb is chance.
  const limit = slot.startsWith('lesson title') || slot === 'reflect, first word' ? 3 : 2;
  if (ks.length >= limit) { found += 1; console.log(`! ${slot}: "${value}" in ${ks.join(', ')}`); }
}));
console.log(`\n${found ? `${found} repeated pattern(s)` : 'no repeated pattern'} across ${keys.length} ${lang} stories`);
process.exit(found ? 1 : 0);
