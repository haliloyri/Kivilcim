#!/usr/bin/env node
// Load the monthly agenda paths from content/agenda-paths.json into Supabase.
// Story ids are checked against assets/albor.db.
//
//   node scripts/supabase/import-agenda-paths.mjs            # dry run: counts + validation, no network
//   node scripts/supabase/import-agenda-paths.mjs --apply    # write to Supabase (service role)
//
// --apply replaces each path's translations and stories, deletes paths that are
// no longer in the file, then bumps content_seed_versions('catalog').
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT, SQLITE_DB, createServiceClient, storyUuid } from './lib.mjs';
import agendaPathsFile from './agendaPathsFile.js';

const { validateAgendaPathsFile, LANGS } = agendaPathsFile;
const apply = process.argv.includes('--apply');
const FILE = path.join(ROOT, 'content/agenda-paths.json');

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const db = new DatabaseSync(SQLITE_DB, { readOnly: true });
const knownStoryIds = new Set(db.prepare('SELECT id FROM stories').all().map((r) => Number(r.id)));
db.close();

const paths = data.paths || [];
const pathRows = paths.map((p) => ({ id: p.id, publish_month: p.publishMonth }));
const translationRows = paths.flatMap((p) => LANGS.map((lang) => ({
  path_id: p.id, lang_code: lang, title: p.translations?.[lang]?.title, idea: p.translations?.[lang]?.idea,
})));
const storyRows = paths.flatMap((p) => (p.storyIds || []).map((storyId, i) => ({
  path_id: p.id, story_id: storyUuid(storyId), position: i + 1,
})));

console.log(`${apply ? 'APPLY' : 'DRY RUN'} — ${paths.length} paths\n`);
console.log(`${'agenda_paths'.padEnd(28)} ${String(pathRows.length).padStart(5)} rows`);
console.log(`${'agenda_path_translations'.padEnd(28)} ${String(translationRows.length).padStart(5)} rows`);
console.log(`${'agenda_path_stories'.padEnd(28)} ${String(storyRows.length).padStart(5)} rows`);

const errors = validateAgendaPathsFile(data, { knownStoryIds });
if (errors.length) {
  console.error(`\n${errors.length} validation error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\nNo validation errors.');
if (!apply) {
  console.log('Nothing written. Re-run with --apply to upload.');
  process.exit(0);
}

const sb = await createServiceClient();
const check = (label, { error }) => { if (error) throw new Error(`${label}: ${error.message}`); };

if (pathRows.length) check('agenda_paths', await sb.from('agenda_paths').upsert(pathRows, { onConflict: 'id' }));
for (const p of paths) {
  check(`agenda_path_translations ${p.id}`, await sb.from('agenda_path_translations').delete().eq('path_id', p.id));
  check(`agenda_path_translations ${p.id}`, await sb.from('agenda_path_translations')
    .insert(translationRows.filter((r) => r.path_id === p.id)));
  check(`agenda_path_stories ${p.id}`, await sb.from('agenda_path_stories').delete().eq('path_id', p.id));
  check(`agenda_path_stories ${p.id}`, await sb.from('agenda_path_stories')
    .insert(storyRows.filter((r) => r.path_id === p.id)));
}
console.log(`uploaded ${paths.length} paths`);

// Paths removed from the file are removed from the server (cascade drops their rows).
const { data: existing, error: listError } = await sb.from('agenda_paths').select('id');
if (listError) throw new Error(`agenda_paths: ${listError.message}`);
const keep = new Set(paths.map((p) => p.id));
const stale = (existing || []).map((r) => r.id).filter((id) => !keep.has(id));
if (stale.length) check('agenda_paths delete', await sb.from('agenda_paths').delete().in('id', stale));
console.log(`deleted ${stale.length} stale paths`);

// Catalog version → devices compare it with their local copy and re-sync.
const { data: cur } = await sb.from('content_seed_versions').select('version').eq('seed_key', 'catalog').maybeSingle();
const next = Number(cur?.version || 0) + 1;
const { error } = await sb.from('content_seed_versions')
  .upsert({ seed_key: 'catalog', version: next, applied_at: new Date().toISOString() }, { onConflict: 'seed_key' });
if (error) throw new Error(`content_seed_versions: ${error.message}`);
console.log(`\ncatalog version → ${next}`);
