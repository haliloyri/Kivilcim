#!/usr/bin/env node
// Downloads a finished edit batch (09-submit-edits.mjs) and writes, per story,
//   staging/p1-edit/<model>/<lang>/<id>.orig.md   the story as it is in the DB
//   staging/p1-edit/<model>/<lang>/<id>.md        the edited story
// then prints a before/after table. Nothing is written to the DB.
//
// Usage: node batch/10-fetch-edits.mjs <batch_id>
//
// Table columns: tell score per 100 words, scanner warnings, word count, share
// of sentences the edit changed, and two fidelity guards: validation errors the
// edit introduced and digits it dropped or added.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { getBatch, fetchBatchResults, MODEL_PRICES_USD_PER_MTOK } from './lib/anthropic.mjs';
import { parseEdit, compareEdit } from './lib/edit-pass.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const batchId = process.argv[2];
if (!batchId) {
  console.error('usage: node batch/10-fetch-edits.mjs <batch_id>');
  process.exit(2);
}
const pointerPath = path.join(ROOT, 'staging/p1-edit/.batches', `${batchId}.json`);
if (!fs.existsSync(pointerPath)) {
  console.error(`No record of batch ${batchId} in staging/p1-edit/.batches/. It must be submitted with 09-submit-edits.mjs from this checkout.`);
  process.exit(2);
}
const { lang, model } = JSON.parse(fs.readFileSync(pointerPath, 'utf8'));

const batch = await getBatch(batchId);
if (!batch.ended_at) {
  console.error(`Batch ${batchId} has not finished yet (status: ${batch.processing_status}). Run 03-check-batch.mjs first.`);
  process.exit(1);
}
const results = await fetchBatchResults(batch);

const db = new DatabaseSync(path.join(ROOT, 'assets/albor.db'), { readOnly: true });
const original = db.prepare('SELECT CAST(content AS TEXT) AS content FROM story_translations WHERE lang_code = ? AND story_id = ?');
const outDir = path.join(ROOT, 'staging/p1-edit', model, lang);
fs.mkdirSync(outDir, { recursive: true });

const use = { input: 0, cache_write: 0, cache_read: 0, output: 0 };
const rows = [];
let failed = 0;
for (const r of results) {
  if (r.usage) {
    use.input += r.usage.input_tokens || 0;
    use.cache_write += r.usage.cache_creation_input_tokens || 0;
    use.cache_read += r.usage.cache_read_input_tokens || 0;
    use.output += r.usage.output_tokens || 0;
  }
  const id = r.customId.replace(`edit-${lang}-`, '');
  const after = r.status === 'succeeded' ? parseEdit(r.text) : null;
  if (!after) {
    console.log(`FAIL ${r.customId}: ${r.status === 'succeeded' ? `no \`\`\`story block (stop_reason: ${r.stopReason})` : `${r.status} — ${r.error || ''}`}`);
    failed += 1;
    continue;
  }
  const before = original.get(lang, Number(id)).content;
  fs.writeFileSync(path.join(outDir, `${id}.orig.md`), before.trim() + '\n');
  fs.writeFileSync(path.join(outDir, `${id}.md`), after + '\n');
  rows.push({ id, ...compareEdit(before, after, lang) });
}
db.close();

const pad = (v, n) => String(v).padStart(n);
console.log(`\n${model} · ${lang} · ${rows.length} edited, ${failed} failed\n`);
console.log('   id   score        tells    words        changed  guards');
rows.forEach((c) => {
  const guards = [
    c.newErrors.length ? `NEW ERRORS: ${c.newErrors.join(' | ')}` : '',
    c.numbers ? `NUMBERS: -[${c.numbers.missing.join(', ')}] +[${c.numbers.added.join(', ')}]` : '',
  ].filter(Boolean).join(' ; ') || 'ok';
  console.log(`${pad(c.id, 5)}   ${c.scoreBefore.toFixed(1)} → ${c.scoreAfter.toFixed(1)}   ${pad(c.tellsBefore, 2)} → ${pad(c.tellsAfter, 2)}   ${pad(c.wordsBefore, 3)} → ${pad(c.wordsAfter, 3)}   ${pad(Math.round(c.changed * 100), 5)}%  ${guards}`);
});

if (rows.length) {
  const mean = (f) => rows.reduce((a, c) => a + f(c), 0) / rows.length;
  console.log(`\nMean score ${mean((c) => c.scoreBefore).toFixed(2)} → ${mean((c) => c.scoreAfter).toFixed(2)} · mean share of sentences changed ${Math.round(mean((c) => c.changed) * 100)}%`);
  console.log(`Clean after the edit (no scanner warning): ${rows.filter((c) => c.tellsAfter === 0).length}/${rows.length}`);
  console.log(`New validation errors: ${rows.filter((c) => c.newErrors.length).length} stories · digits changed: ${rows.filter((c) => c.numbers).length} stories`);
}

console.log(`\nTokens: input ${use.input}, cache write ${use.cache_write}, cache read ${use.cache_read}, output ${use.output}`);
const price = MODEL_PRICES_USD_PER_MTOK[model];
if (price && results.length) {
  // Cache writes cost 1.25× and cache reads 0.1× the input price.
  const usd = ((use.input + use.cache_write * 1.25 + use.cache_read * 0.1) * price[0] + use.output * price[1]) / 1e6;
  console.log(`Cost at the Batch price: $${usd.toFixed(2)} in total, $${(usd / results.length).toFixed(4)} per story`);
}
console.log(`\nRead a diff:  diff staging/p1-edit/${model}/${lang}/<id>.orig.md staging/p1-edit/${model}/${lang}/<id>.md`);
