#!/usr/bin/env node
// Submits a Batch API job that EDITS existing stories: it removes the
// machine-writing tells the scanner finds and leaves the rest alone. Unlike
// 05-submit-stories.mjs it does not rewrite a story from a brief.
//
// Usage:
//   node batch/09-submit-edits.mjs tr --sample 20 --dry
//   node batch/09-submit-edits.mjs tr --sample 20 --model claude-sonnet-5-5
//   node batch/09-submit-edits.mjs tr 1210 2005 --model claude-opus-5-5
//
// Stories are read from assets/albor.db (what the app ships). --sample N takes
// N stories spread evenly over every story the scanner flags, worst first, so
// the same command gives two models the same set. Results go to
// staging/p1-edit/ (see 10-fetch-edits.mjs); the DB and staging/p1 are not touched.
// Flags: --model <id> (default claude-opus-5-5), --dry (build requests, print, do not call the API)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { submitBatch } from './lib/anthropic.mjs';
import { LANG_CONFIG } from '../scripts/p1/lang-config.mjs';
import { scanAiTells } from '../scripts/p1/ai-tells.mjs';
import { humanRulesFrom, buildSystem, buildUserMessage, sampleEvenly, editorFindings } from './lib/edit-pass.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const lang = args[0];
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const sample = flag('--sample') ? Number(flag('--sample')) : null;
const ids = args.slice(1).filter((a, i, rest) => /^\d+$/.test(a) && rest[i - 1] !== '--sample').map(Number);
const model = flag('--model') || process.env.ANTHROPIC_MODEL || 'claude-opus-5-5';
const dry = args.includes('--dry');

if (!LANG_CONFIG[lang] || Boolean(sample) === Boolean(ids.length)) {
  console.error(`usage: node batch/09-submit-edits.mjs <${Object.keys(LANG_CONFIG).join('|')}> --sample <n> | <story_id ...> [--model <id>] [--dry]`);
  process.exit(2);
}

const db = new DatabaseSync(path.join(ROOT, 'assets/albor.db'), { readOnly: true });
const stories = db
  .prepare("SELECT story_id AS id, CAST(content AS TEXT) AS content FROM story_translations WHERE lang_code = ? AND content LIKE '%[[open]]%' ORDER BY story_id")
  .all(lang)
  .map((r) => ({ ...r, scan: scanAiTells(r.content, lang) }));
db.close();

let picked;
if (sample) {
  const flagged = stories.filter((s) => s.scan.hits.length).sort((a, b) => b.scan.per100 - a.scan.per100 || a.id - b.id);
  picked = sampleEvenly(flagged, sample);
  console.log(`${flagged.length}/${stories.length} ${lang} stories carry a scanner hit; sampling ${picked.length} of them.`);
} else {
  picked = stories.filter((s) => ids.includes(s.id));
  const missing = ids.filter((id) => !picked.some((s) => s.id === id));
  if (missing.length) console.log(`Not in the DB as a P1 ${lang} story, skipped: ${missing.join(', ')}`);
}
if (!picked.length) {
  console.log('Nothing to submit.');
  process.exit(0);
}

const EFFORT = 'medium';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const system = buildSystem(read('batch/prompts/edit-instructions.md'), {
  langName: LANG_CONFIG[lang].name,
  humanRules: humanRulesFrom(read('batch/prompts/story-instructions.md')),
});

const requests = picked.map((s) => ({
  customId: `edit-${lang}-${s.id}`,
  model,
  maxTokens: 16000,
  // Fixed so two models are compared at the same effort (Sonnet 5.5 defaults
  // to high, Opus 5.5 to medium).
  outputConfig: { effort: EFFORT },
  // Identical for every request, so the batch shares one cached prefix.
  system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
  messages: [{ role: 'user', content: buildUserMessage(editorFindings(s.content, lang), s.content) }],
}));

const estTok = (s) => Math.round(s.length / 4);
console.log(`${requests.length} edit requests, model ${model}, effort ${EFFORT}`);
console.log(`Instructions ~${estTok(system)} tokens (shared); stories ~${estTok(picked.map((s) => s.content).join(''))} tokens in total (rough: 4 chars per token)`);
console.log(`Ids, worst first: ${picked.map((s) => `${s.id} (${s.scan.per100.toFixed(1)})`).join(', ')}`);

if (dry) {
  console.log('\n--dry: nothing sent. First user message:\n');
  console.log(requests[0].messages[0].content.slice(0, 700) + '…');
  process.exit(0);
}

const batch = await submitBatch(requests);
const pointerDir = path.join(ROOT, 'staging/p1-edit/.batches');
fs.mkdirSync(pointerDir, { recursive: true });
fs.writeFileSync(
  path.join(pointerDir, `${batch.id}.json`),
  JSON.stringify({ id: batch.id, lang, model, ids: picked.map((s) => s.id), submitted_at: new Date().toISOString() }, null, 2),
);
console.log(`\nSubmitted. Batch id: ${batch.id}`);
console.log(`Check status:   node batch/03-check-batch.mjs ${batch.id}`);
console.log(`Fetch results:  node batch/10-fetch-edits.mjs ${batch.id}`);
