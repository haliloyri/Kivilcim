#!/usr/bin/env node
// One gate for a rewritten vaka story: the P1 validator plus the checks it does not make
// (block markers at line start, fact tags in the brief, shape of variants, meta and notes).
// Reads only; never edits a story.
//
// Usage (from the project root):
//   node .claude/skills/vaka-p1-donusum/scripts/vaka-kontrol.mjs [--kok staging/p1-writer] [--dil en,tr,es,de] <story_id ...>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateP1 } from '../../../../scripts/p1/validate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const args = process.argv.slice(2);
const take = (flag, def) => {
  const i = args.indexOf(flag);
  return i === -1 ? def : args.splice(i, 2)[1];
};
const kok = take('--kok', 'staging/p1-writer');
const langs = take('--dil', 'en,tr,es,de').split(',');
const ids = args.map(Number);
if (!ids.length || ids.some((n) => !Number.isInteger(n))) {
  console.error('usage: node .claude/skills/vaka-p1-donusum/scripts/vaka-kontrol.mjs [--kok dir] [--dil en,tr,es,de] <story_id ...>');
  process.exit(2);
}

const read = (...parts) => {
  const file = path.join(ROOT, kok, ...parts);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
};
const readJson = (...parts) => {
  const text = read(...parts);
  if (text === null) return { missing: true };
  try { return { value: JSON.parse(text) }; } catch (e) { return { invalid: e.message }; }
};
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

// The app (src/utils/storyMarkup.js, parseP1) recognises a block marker only at the start
// of a line; anywhere else the reader shows the raw characters.
const MARKS = ['##', '$$', '&&', '~~', '%%', '@@'];
const strayMarkers = (text) => {
  const found = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    let rest = lines[i].trim();
    const open = MARKS.find((m) => rest.startsWith(m));
    if (open) {
      let acc = rest.slice(2);
      let j = i;
      while (!acc.includes(open) && j + 1 < lines.length) { j += 1; acc += `\n${lines[j]}`; }
      if (acc.includes(open)) { rest = acc.slice(acc.indexOf(open) + 2); i = j; }
    }
    if (MARKS.some((m) => rest.includes(m))) found.push(`satır ${i + 1}: blok işareti satır başında değil → "${lines[i].trim().slice(0, 50)}…"`);
  }
  return found;
};

let failed = 0;
let warned = 0;
for (const id of ids) {
  const errors = [];
  const warnings = [];
  const sizes = [];

  const girdi = readJson('vaka', `${id}.girdi.json`).value;
  if (!girdi) errors.push(`vaka/${id}.girdi.json yok: önce vaka-girdi.mjs çalıştır`);

  const brief = readJson('brief', `${id}.json`);
  if (!brief.value) errors.push(`brief/${id}.json ${brief.missing ? 'yok' : `geçersiz JSON: ${brief.invalid}`}`);
  else {
    const facts = Array.isArray(brief.value.facts) ? brief.value.facts : [];
    if (!facts.length) errors.push('brief: facts boş ya da dizi değil');
    facts.forEach((f, i) => {
      const tags = [...String(f).matchAll(/\[F(\d+)\]/g)].map((m) => Number(m[1]));
      if (!tags.length) errors.push(`brief: facts[${i}] [Fn] etiketi taşımıyor`);
      else if (girdi && tags.some((n) => n < 1 || n > girdi.fact_pack.length)) errors.push(`brief: facts[${i}] pakette olmayan etiket taşıyor`);
    });

    if (!['olgu', 'yansitma'].includes(brief.value.hook_type)) errors.push('brief: hook_type "olgu" ya da "yansitma" olmalı');
    const cases = Array.isArray(brief.value.use_cases) ? brief.value.use_cases : [];
    const tagOf = (c) => (/^\[(voss|hikaye|duz)\]/.exec(String(c.move || '')) || [])[1];
    cases.forEach((c, i) => {
      if (!tagOf(c)) errors.push(`brief: use_cases[${i}].move [voss], [hikaye] ya da [duz] ile başlamıyor`);
      else if (tagOf(c) === 'voss' && c.context === 'self') errors.push(`brief: use_cases[${i}] self kartında [voss] kullanılmaz`);
    });
    const voss = cases.filter((c) => tagOf(c) === 'voss').length;
    if (voss > 1) errors.push(`brief: ${voss} [voss] kartı (en çok 1)`);
    if (!cases.some((c) => tagOf(c) === 'hikaye')) errors.push('brief: [hikaye] kartı yok (en az 1)');
  }

  const meta = readJson('meta', `${id}.json`);
  if (!meta.value) errors.push(`meta/${id}.json ${meta.missing ? 'yok' : `geçersiz JSON: ${meta.invalid}`}`);

  const notes = readJson('vaka', `${id}.notlar.json`);
  if (!Array.isArray(notes.value)) errors.push(`vaka/${id}.notlar.json yok ya da dizi değil`);
  else if (notes.value.length < 3 || notes.value.length > 6) warnings.push(`notlar: ${notes.value.length} madde (3–6 olmalı)`);

  for (const lang of langs) {
    const text = read(lang, `${id}.md`);
    if (text === null) { errors.push(`${lang}/${id}.md yok`); continue; }
    const v = validateP1(text.trim(), lang);
    sizes.push(`${lang} ${v.words}`);
    v.errors.forEach((e) => errors.push(`${lang}: ${e}`));
    v.warnings.forEach((w) => warnings.push(`${lang}: ${w}`));
    strayMarkers(text).forEach((e) => errors.push(`${lang}: ${e}`));
    // Brief-only tags must never reach the reader.
    const leak = /\[(voss|hikaye|duz|F\d+)\]/.exec(text);
    if (leak) errors.push(`${lang}: brief etiketi metne sızmış: ${leak[0]}`);
    const quotes = text.split('\n').filter((l) => /^\s*>/.test(l)).length;
    if (quotes > 2) warnings.push(`${lang}: ${quotes} alıntı satırı (en çok 2)`);

    const variants = readJson(lang, `${id}.variants.json`);
    if (!variants.value) errors.push(`${lang}/${id}.variants.json ${variants.missing ? 'yok' : `geçersiz JSON: ${variants.invalid}`}`);
    else {
      const x = variants.value;
      const keys = Object.keys(x).sort().join(',');
      if (keys !== 'key_contrast,punchline,question,thirty_sec') errors.push(`${lang}: variants anahtarları "${keys}"`);
      if (x.question !== '') errors.push(`${lang}: variants.question boş dize olmalı`);
      if (!String(x.punchline || '').trim()) errors.push(`${lang}: variants.punchline boş`);
      const ts = words(x.thirty_sec);
      if (ts < 50 || ts > 90) warnings.push(`${lang}: thirty_sec ${ts} kelime (50–90)`);
      const kc = words(x.key_contrast);
      if (kc < 2 || kc > 4) warnings.push(`${lang}: key_contrast ${kc} kelime (2–4)`);
    }

    const m = meta.value?.[lang];
    if (meta.value && !m?.hook) errors.push(`meta: ${lang}.hook yok`);
    if (m?.hook?.includes('?')) warnings.push(`meta: ${lang}.hook soru; düz cümle olmalı`);
    if (meta.value?.title_changed?.[lang]) {
      const t = String(m?.title || '');
      if (words(t) < 2 || words(t) > 6) errors.push(`meta: ${lang}.title ${words(t)} kelime (2–6)`);
      if (/[:—–]/.test(t)) errors.push(`meta: ${lang}.title iki nokta ya da uzun tire içeriyor`);
      if (lang === 'en' && / and the /i.test(t)) warnings.push('meta: en.title "X and the Y" kalıbında');
    }
  }

  console.log(`${errors.length ? 'FAIL' : 'OK  '} ${id} (${sizes.join(', ')} kelime)`);
  errors.forEach((e) => console.log(`   ✗ ${e}`));
  warnings.forEach((w) => console.log(`   ! ${w}`));
  if (errors.length) failed += 1;
  warned += warnings.length;
}
console.log(`\n${ids.length - failed}/${ids.length} geçti, ${warned} uyarı`);
process.exit(failed ? 1 : 0);
