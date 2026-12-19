#!/usr/bin/env node
// Gathers the inputs for rewriting a non-book ("vaka") story in the P1 format:
// the fact pack and sources from its staging batch, the approved topic block from
// KONU_KUYRUGU.md, and the text now in the DB. Reads assets/albor.db, never writes it.
//
// Usage (from the project root):
//   node .claude/skills/vaka-p1-donusum/scripts/vaka-girdi.mjs              list case stories
//   node .claude/skills/vaka-p1-donusum/scripts/vaka-girdi.mjs 2404 2405    write <kok>/vaka/<id>.girdi.json
//   --kok <dir>   output root, relative to the project (default staging/p1-writer)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

const args = process.argv.slice(2);
const kokIdx = args.indexOf('--kok');
const kok = kokIdx === -1 ? 'staging/p1-writer' : args[kokIdx + 1];
const ids = args.filter((_, i) => kokIdx === -1 || (i !== kokIdx && i !== kokIdx + 1)).map(Number);
if (ids.some((n) => !Number.isInteger(n))) {
  console.error('usage: node .claude/skills/vaka-p1-donusum/scripts/vaka-girdi.mjs [--kok dir] [story_id ...]');
  process.exit(2);
}

const db = new DatabaseSync(path.join(ROOT, 'assets/albor.db'), { readOnly: true });
const isP1 = (text) => /^\[\[open\]\]\s*$/m.test(text || '');

if (!ids.length) {
  const rows = db.prepare(`SELECT s.id, s.version, st.title, st.content FROM stories s
    JOIN story_translations st ON st.story_id = s.id AND st.lang_code = 'en'
    WHERE s.is_case = 1 ORDER BY s.id`).all();
  for (const r of rows) {
    const draft = fs.existsSync(path.join(ROOT, kok, 'en', `${r.id}.md`)) ? ' | taslak var' : '';
    console.log(`${r.id} | ${r.version} | ${isP1(r.content) ? 'p1' : 'eski biçim'}${draft} | ${r.title}`);
  }
  process.exit(0);
}

// story id -> { file, item }, from every ingested staging/batch-VAKA-NNN.json
const byId = new Map();
for (const f of fs.readdirSync(path.join(ROOT, 'staging')).filter((n) => /^batch-VAKA-\d+\.json$/.test(n)).sort()) {
  const batch = JSON.parse(fs.readFileSync(path.join(ROOT, 'staging', f), 'utf8'));
  const done = batch.ingested_story_ids || [];
  if (done.length !== batch.items.length) continue;
  done.forEach((id, i) => byId.set(id, { file: `staging/${f}`, item: batch.items[i] }));
}

// Topic blocks: "- [x] K-007 · marka · Title" followed by "  - Olay: ..." lines.
const FIELD = { Olay: 'olay', 'Açılış': 'acilis', Ders: 'ders', Risk: 'risk', Durum: 'durum' };
const topics = [];
let cur = null;
for (const line of fs.readFileSync(path.join(ROOT, 'albor-proje-dokumanlari/KONU_KUYRUGU.md'), 'utf8').split('\n')) {
  const head = /^- \[.\] (K-\d+) · (\S+) · (.+)$/.exec(line);
  if (head) { cur = { id: head[1], hat: head[2], baslik: head[3].trim() }; topics.push(cur); continue; }
  const field = cur && /^\s+- ([^:]+): (.*)$/.exec(line);
  if (field) { if (FIELD[field[1]]) cur[FIELD[field[1]]] = field[2].trim(); } else cur = null;
}
const fold = (s) => s.split(':')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
  .toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();

const storyRow = db.prepare('SELECT id, version, is_case, sensitive, flag_note FROM stories WHERE id = ?');
const textRows = db.prepare('SELECT lang_code, title, description, hook, one_minute_summary, content FROM story_translations WHERE story_id = ?');
const variantRows = db.prepare('SELECT lang_code, punchline, thirty_sec, question, key_contrast FROM story_conversation_variants WHERE story_id = ?');

const outDir = path.join(ROOT, kok, 'vaka');
fs.mkdirSync(outDir, { recursive: true });
let bad = 0;
const fail = (id, why) => { console.log(`DUR  ${id}: ${why}`); bad += 1; };

for (const id of ids) {
  const s = storyRow.get(id);
  if (!s) { fail(id, 'DB\'de yok'); continue; }
  if (!s.is_case) { fail(id, 'vaka değil (kitap hikâyesi: hikaye-yazari Mod 4)'); continue; }
  const hit = byId.get(id);
  if (!hit) { fail(id, 'olgu paketi bulunamadı (staging/batch-VAKA-*.json içinde ingested_story_ids yok)'); continue; }

  const old = {};
  for (const r of textRows.all(id)) { const { lang_code, ...rest } = r; old[lang_code] = rest; }
  for (const r of variantRows.all(id)) { const { lang_code, ...rest } = r; Object.assign(old[lang_code] ||= {}, rest); }
  if (old.en?.title !== hit.item.lang?.en?.title) {
    fail(id, `batch eşleşmesi doğrulanamadı: DB başlığı "${old.en?.title}", ${hit.file} başlığı "${hit.item.lang?.en?.title}"`);
    continue;
  }

  const st = hit.item.story;
  const name = path.basename(hit.file);
  const topic = topics.find((t) => t.durum && (t.durum.includes(name) || t.durum.includes(`story_id:${id}`))
    && fold(t.baslik) === fold(st.queue_title || '')) || null;
  const out = {
    story_id: id,
    version: s.version,
    sensitive: s.sensitive,
    flag_note: s.flag_note,
    format_now: isP1(old.en?.content) ? 'p1' : 'legacy',
    batch_file: hit.file,
    queue_title: st.queue_title,
    topic,
    sources: st.sources || [],
    fact_pack: (st.fact_pack || []).map((text, i) => ({ id: `F${i + 1}`, text })),
    old,
  };
  if (!out.fact_pack.length) { fail(id, `${hit.file} içinde fact_pack boş`); continue; }
  const file = path.join(outDir, `${id}.girdi.json`);
  fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`OK   ${id}: ${path.relative(ROOT, file)} (${out.fact_pack.length} olgu, konu ${topic ? topic.id : 'YOK'}, şimdiki biçim ${out.format_now})`);
}
process.exit(bad ? 1 : 0);
