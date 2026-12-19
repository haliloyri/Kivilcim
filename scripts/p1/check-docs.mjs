#!/usr/bin/env node
// Drift guard: the story prompts, the plan docs and lang-config.mjs must agree.
//
// The repo has shipped three different sets of numbers (prompt body, prompt
// settings block, validator) and a format example that still showed 2–3
// lessons. This script fails fast instead of letting a model discover the
// contradiction. Run it before any batch submission and after editing a prompt.
//
//   node scripts/p1/check-docs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RANGES, TOTAL, VOICE, STORY_SHARE, KINDS, CATEGORY_PROFILES, OPENING_MOVES, BANNED, LANGS } from './lang-config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let fails = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${ok ? '' : ` — ${detail}`}`);
  if (!ok) fails += 1;
};

const story = read('batch/prompts/story-instructions.md');
const brief = read('batch/prompts/brief-instructions.md');
const plan = read('HIKAYE_DONUSUM_PLANI.md');
const convo = read('SOHBETTE_KULLAN_ENTEGRASYON_PLANI.md');

// ── prompts ────────────────────────────────────────────────────────────────
check('prompt: length placeholders are used, not hardcoded', ['{LEN_LESSONS}', '{LEN_REFLECT}', '{VOICE_LONG}', '{VOICE_SHORT}'].every((p) => story.includes(p)), 'a hardcoded range crept back into story-instructions.md');
check('prompt: no old hardcoded lesson range', !/55[–-]90 words/.test(story), '"55–90 words" should be {LEN_LESSONS}');
check('prompt: no old hardcoded reflect range', !/15[–-]30 words\)/.test(story), '"15–30 words)" should be {LEN_REFLECT}');
check('prompt: one lesson + one question', /EXACTLY ONE lesson/.test(story) && /EXACTLY ONE reflection question/.test(story));
check(`prompt: story share is ${Math.round(STORY_SHARE * 100)}%`, story.includes(`${Math.round(STORY_SHARE * 100)}%`));
check('prompt: no "soft target" escape hatch', !/lower word bound is a soft target/.test(story), 'thin drafts were licensed by this line');
check('prompt: illustrations are banned inside [[story]]', /never in \[\[story\]\]\./.test(story) && !/unless clearly marked as an illustration/.test(story));
check('prompt: scene_details is referenced', story.includes('`scene_details`'));
check('prompt: voice section exists', /## Voice: how a paragraph earns its place/.test(story));
check('prompt: no second story-share figure (50%)', !/at least 50% of the entry/.test(story), 'the story-length rule must say 55%, like the config');
check('prompt: story length cites {LEN_STORY}', !/Target roughly 300[–-]400 words/.test(story), 'hardcoded story target crept back in');

check('brief prompt: scene_details is required', brief.includes('scene_details'));
check('brief prompt: JSON shape has scene_details', /"scene_details":/.test(brief));
check('brief prompt: no fabricated props', /fabricated prop is not/.test(brief));

// ── plan doc ───────────────────────────────────────────────────────────────
const example = /### 3\.4[^\n]*\n[\s\S]*?```([\s\S]*?)```/.exec(plan);
check('plan: 3.4 example block found', Boolean(example));
if (example) {
  const body = example[1];
  const lessons = (body.match(/\$\$/g) || []).length / 2;
  const questions = (body.match(/&&/g) || []).length / 2;
  check('plan: example has exactly one lesson', lessons === 1, `found ${lessons}`);
  check('plan: example has exactly one question', questions === 1, `found ${questions}`);
  check('plan: example has no reflect bullets', !/^\s*-\s/m.test(body), 'bullet list still in the example');
}
check('plan: variants question is empty', /"question":\s*""/.test(plan));

const tableCell = (label) => {
  const m = new RegExp(`\\|\\s*${label}\\s*\\|\\s*([^|\\n]+)\\|`).exec(plan);
  return m ? m[1].trim() : '';
};
const tr = RANGES.tr;
check('plan: 3.5 open range matches lang-config', tableCell('open').includes(`${tr.open[0]}–${tr.open[1]}`), `table says "${tableCell('open')}"`);
check('plan: 3.5 story range matches lang-config', tableCell('story').includes(`${tr.story[0]}–${tr.story[1]}`), `table says "${tableCell('story')}"`);
check('plan: 3.5 lessons is one card', /1 ders/.test(tableCell('lessons')), `table says "${tableCell('lessons')}"`);
check('plan: 3.5 reflect is one question', /1 `&&` soru/.test(tableCell('reflect')), `table says "${tableCell('reflect')}"`);
check('plan: 3.5 total matches lang-config', plan.includes(`${TOTAL.tr[0]}–${TOTAL.tr[1]}`), 'total range missing from the plan');

// ── conversation plan ──────────────────────────────────────────────────────
check('conversation plan: question format no longer listed', !/30 saniye \/ Soru/.test(convo), 'the screen shows punchline + thirty_sec only');

// ── skill writing line (.claude/skills/hikaye-*) ───────────────────────────
const SKILLS = '.claude/skills';
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'];
const skill = (name) => { try { return read(`${SKILLS}/${name}/SKILL.md`); } catch { return ''; } };
const skillNames = ['hikaye-moderator', 'hikaye-brief', 'hikaye-yaz', 'hikaye-denetle', 'hikaye-yayin'];
const skills = Object.fromEntries(skillNames.map((n) => [n, skill(n)]));
skillNames.forEach((n) => check(`skill: ${n} exists and states its model up front`, /^\*\*Model:\*\*/m.test(skills[n].split('\n').slice(0, 12).join('\n')), 'no "**Model:**" line in the first 12 lines'));
const modelIds = skillNames.flatMap((n) => skills[n].match(/claude-[a-z]+-\d[\w-]*/g) || []);
check('skills: only current model ids', modelIds.every((m) => MODELS.includes(m)), [...new Set(modelIds.filter((m) => !MODELS.includes(m)))].join(', '));
check('skill: brief is Opus, publish is Haiku', /\*\*Model:\*\* `claude-opus-5-5`/.test(skills['hikaye-brief']) && /\*\*Model:\*\* `claude-haiku-5-5`/.test(skills['hikaye-yayin']));
check('skill: writer is Opus for en/es and Sonnet for tr/de', /`en`, `es` → `claude-opus-5-5` · `tr`, `de` → `claude-sonnet-5-5`/.test(skills['hikaye-yaz']));

const yaz = skills['hikaye-yaz'];
const refs = `${SKILLS}/hikaye-yaz/references`;
const refText = (f) => { try { return read(`${refs}/${f}`); } catch { return ''; } };
const writerDocs = [yaz, refText('tur-anekdot.md'), refText('tur-kavram.md'), ...CATEGORY_PROFILES.map((c) => refText(`kat-${c}.md`))];
check('writer: lengths come from print-lang, none hardcoded', writerDocs.every((d) => !/\d{2,4}\s?[–-]\s?\d{2,4}\s*(%|words|kelime)/.test(d)), 'a word range or percentage band is typed into the writer skill or a profile');
check('writer: no banned phrase is copied into the skill', LANGS.every((l) => BANNED[l].every((b) => !writerDocs.join('\n').toLowerCase().includes(b))), 'banned phrases live in lang-config.mjs only');
check('writer: reads print-lang', yaz.includes('node scripts/p1/print-lang.mjs'));
check('writer: one language per call, brief only', /ONE language/.test(yaz) && /Do not read another language's story|another language's story/.test(yaz));
check('writer: six sections in order', yaz.includes('`[[open]]` `[[story]]` `[[lessons]]` `[[reflect]]` `[[use]]` `[[pocket]]`'));
check('writer: one lesson, one question, three cards, one pocket', /Exactly one `\$\$/.test(yaz) && /Exactly one, inside `\[\[reflect\]\]`/.test(yaz) && /Exactly 3\./.test(yaz) && /Exactly one, inside `\[\[pocket\]\]`/.test(yaz));
check('writer: every opening move is defined', OPENING_MOVES.every((m) => yaz.includes(`- \`${m}\`:`)));
check('writer: lesson and question template breakers', ['lesson_sentence_max_words', 'lesson_example_must_not_open_with', 'lesson_template_phrases', 'reflect_must_not_open_with'].every((k) => yaz.includes(k)));
check('writer: story has no question marks, lesson has no office scene', /No question marks in `\[\[story\]\]`/.test(yaz) && yaz.includes('lesson_office_words') && yaz.includes('midpoint_turn.open_point'));
check('writer: keeps the $$ lesson marker the app parser needs', /never replace it with bold alone/.test(yaz));
check('profiles: lesson example is never an office scene', CATEGORY_PROFILES.every((c) => refText(`kat-${c}.md`).includes('Never an office scene.')));
check('review skill: one source for tells (reads the writer skill)', skills['hikaye-denetle'].includes('.claude/skills/hikaye-yaz/SKILL.md') && skills['hikaye-denetle'].includes('uzun olamaz'));
check('review skill: runs the cross-story check', skills['hikaye-denetle'].includes('check-group.mjs'));
check('writer: uses opening_moves, midpoint_turn, mirror_moment', ['opening_moves', 'midpoint_turn', 'mirror_moment'].every((k) => yaz.includes(k)));
KINDS.forEach((k) => check(`writer: type profile for ${k}`, refText(k === 'anecdote' ? 'tur-anekdot.md' : 'tur-kavram.md').includes(`\`kind: ${k}\``)));
const PROFILE_FIELDS = ['**Opening moves', '**Mid hook type:**', '**Lesson example field:**', '**Use card context weight:**', '**Talk register:**', '**Limits**'];
CATEGORY_PROFILES.forEach((c) => {
  const t = refText(`kat-${c}.md`);
  const moves = (t.match(/^- `(\w+)`:/gm) || []).map((m) => m.replace(/[^a-z]/g, ''));
  check(`profile: kat-${c}.md has all six fields and three valid opening moves`,
    PROFILE_FIELDS.every((f) => t.includes(f)) && moves.length === 3 && new Set(moves).size === 3 && moves.every((m) => OPENING_MOVES.includes(m)),
    `fields or moves are off (moves: ${moves.join(', ') || 'none'})`);
  check(`profile: kat-${c}.md stays short`, t.split('\n').length <= 30, `${t.split('\n').length} lines`);
});
check('profile: is-finans bans investment advice and return promises', /No personal investment advice/.test(refText('kat-is-finans.md')) && /No promise or estimate of returns/.test(refText('kat-is-finans.md')));
check('brief skill: maps every category profile', CATEGORY_PROFILES.every((c) => skills['hikaye-brief'].includes(`| \`${c}\` |`)));
check('brief skill: new fields and the gate', ['opening_moves', 'midpoint_turn', 'mirror_moment', 'category_profile', 'validate-brief.mjs', 'ikinci kaynak gerek'].every((k) => skills['hikaye-brief'].includes(k)));
check('brief skill: names its sources', ['Open Library', 'Internet Archive', 'Google Books', 'Crossref', 'OpenAlex', 'Quote Investigator'].every((k) => skills['hikaye-brief'].includes(k)));
check('review skill: scripts first, 4-Edit cap, rewrite fallback', ['validate-dir.mjs', 'ai-tells.mjs', '4 `Edit`', 'REWRITE_NEEDED'].every((k) => skills['hikaye-denetle'].includes(k)));
check('publish skill: only on "DB\'ye yaz", via apply-writer', skills['hikaye-yayin'].includes('"DB\'ye yaz"') && skills['hikaye-yayin'].includes('apply-writer.mjs'));
check('moderator: does not write, uses general sub-agents, has the gates', /yazmazsın/.test(skills['hikaye-moderator']) && skills['hikaye-moderator'].includes('general-purpose') && skills['hikaye-moderator'].includes('ikinci-kaynak-gerek'));

// ── config sanity ──────────────────────────────────────────────────────────
check('config: reflect range is 15–30 in every language', Object.values(RANGES).every((r) => r.reflect[0] === 15 && r.reflect[1] === 30));
check('config: voice budget is long ≥ 15 and short ≤ 9', VOICE.longMin >= 15 && VOICE.shortMax <= 9);

console.log(`\n${fails === 0 ? 'PASS' : 'FAIL'} — ${fails} problem(s)`);
process.exit(fails ? 1 : 0);
