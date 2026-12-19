#!/usr/bin/env node
// Validate P1 stories that live outside staging/p1/<lang>/ (e.g. an agent's pilot folder).
// Usage: node scripts/p1/validate-dir.mjs <lang> <dir> [storyId ...]
//   node scripts/p1/validate-dir.mjs en staging/p1-codex/en 1059 1060 1061
// When <dir>/../brief/<id>.json has `opening_moves` (skill writing line), the
// story is also held to the strict checks in validate.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { validateP1 } from './validate.mjs';

const [lang, dir, ...ids] = process.argv.slice(2);
if (!lang || !dir) { console.error('usage: node scripts/p1/validate-dir.mjs <lang> <dir> [id ...]'); process.exit(2); }
const list = ids.length ? ids : fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
let bad = 0;
for (const id of list) {
  const file = path.join(dir, `${id}.md`);
  if (!fs.existsSync(file)) { console.log(`MISSING ${file}`); bad += 1; continue; }
  let brief = null;
  try { brief = JSON.parse(fs.readFileSync(path.join(dir, '..', 'brief', `${id}.json`), 'utf8')); } catch { /* no brief: plain p1v2/legacy checks */ }
  const { errors, warnings, words, format, strict } = validateP1(fs.readFileSync(file, 'utf8').trim(), lang, { brief });
  const vFile = path.join(dir, `${id}.variants.json`);
  try { JSON.parse(fs.readFileSync(vFile, 'utf8')); } catch (e) { errors.push(`variants file missing or invalid JSON: ${e.message}`); }
  console.log(`${errors.length ? 'FAIL' : 'OK  '} ${path.join(dir, id)}.md (${words} words, ${format}${strict ? ', strict' : ''})`);
  errors.forEach((e) => console.log(`   ✗ ${e}`));
  warnings.forEach((w) => console.log(`   ! ${w}`));
  if (errors.length) bad += 1;
}
console.log(`\n${list.length - bad}/${list.length} passed`);
process.exit(bad ? 1 : 0);
