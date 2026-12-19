#!/usr/bin/env node
// Builds the before/after page for rewritten vaka stories: the DB text (before, taken from
// <id>.girdi.json) next to the P1 draft (after). Writes nothing outside <kok>/vaka/onizleme.
//
// Usage (from the project root):
//   node .claude/skills/vaka-p1-donusum/scripts/onizleme.mjs [--kok staging/p1-writer] [--dil en] <story_id ...>
// Reads  <kok>/<dil>/<id>.md, <kok>/<dil>/<id>.variants.json, <kok>/meta/<id>.json,
//        <kok>/vaka/<id>.girdi.json, <kok>/vaka/<id>.notlar.json
// Writes <kok>/vaka/onizleme/index.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateP1 } from '../../../../scripts/p1/validate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const DIL = { en: 'İngilizce', tr: 'Türkçe', es: 'İspanyolca', de: 'Almanca' };

const args = process.argv.slice(2);
const take = (flag, def) => {
  const i = args.indexOf(flag);
  return i === -1 ? def : args.splice(i, 2)[1];
};
const kok = take('--kok', 'staging/p1-writer');
const dil = take('--dil', 'en');
const ids = args.map(Number);
if (!ids.length || ids.some((n) => !Number.isInteger(n)) || !DIL[dil]) {
  console.error('usage: node .claude/skills/vaka-p1-donusum/scripts/onizleme.mjs [--kok dir] [--dil en|tr|es|de] <story_id ...>');
  process.exit(2);
}

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(ROOT, kok, ...parts), 'utf8'));
const wc = (s) => String(s || '').replace(/[*#$&%@~>\-•]/g, ' ').split(/\s+/).filter(Boolean).length;

const stories = ids.map((id) => {
  const girdi = json('vaka', `${id}.girdi.json`);
  const before = girdi.old[dil];
  const content = fs.readFileSync(path.join(ROOT, kok, dil, `${id}.md`), 'utf8').trim();
  const variants = json(dil, `${id}.variants.json`);
  const meta = json('meta', `${id}.json`);
  const { errors, warnings } = validateP1(content, dil);
  const visible = before.content.replace(/\$\$[\s\S]*?\$\$/g, '').replace(/&&[\s\S]*?&&/g, '');
  return {
    id,
    slug: String(id),
    label: (girdi.queue_title || String(id)).split(':')[0].trim(),
    notes: json('vaka', `${id}.notlar.json`),
    before: {
      title: before.title, hook: before.hook, content: before.content, wordsVisible: wc(visible),
      punchline: before.punchline, thirty_sec: before.thirty_sec, question: before.question, key_contrast: before.key_contrast,
    },
    after: {
      title: meta.title_changed?.[dil] ? meta[dil].title : before.title,
      hook: meta[dil]?.hook || before.hook,
      content,
      words: wc(content),
      check: errors.length || warnings.length ? `doğrulayıcı: ${errors.length} hata, ${warnings.length} uyarı` : 'doğrulayıcı temiz',
      punchline: variants.punchline, thirty_sec: variants.thirty_sec, key_contrast: variants.key_contrast,
    },
  };
});

const n = stories.length;
const avg = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const count = (re) => stories.reduce((sum, s) => sum + (s.after.content.match(re) || []).length, 0);
const figures = [
  { label: 'Dersi ve sorusu ekranda görünen hikâye', before: `0 / ${n}`, after: `${n} / ${n}` },
  { label: 'Kullanım kartı', before: '0', after: String(count(/%%[\s\S]*?%%/g)) },
  { label: 'Hikâye başına ortalama kelime', before: String(avg(stories.map((s) => wc(s.before.content)))), after: String(avg(stories.map((s) => s.after.words))) },
  { label: 'Cep cümlesi', before: '0', after: String(count(/@@[\s\S]*?@@/g)) },
];

const data = JSON.stringify({ lang: dil, figures, stories }).replace(/</g, '\\u003c');
const html = fs.readFileSync(path.join(HERE, 'onizleme-sablon.html'), 'utf8')
  .replace('__DIL__', DIL[dil])
  .replace('__N__', String(n))
  .replace('__KLASOR__', `${kok}/${dil}`)
  .replace('__DATA__', () => data);
const out = path.join(ROOT, kok, 'vaka/onizleme/index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`yazıldı: ${path.relative(ROOT, out)} (${n} hikâye, ${dil})`);
stories.forEach((s) => console.log(`  ${s.id}: ${s.after.words} kelime, ${s.after.check}`));
