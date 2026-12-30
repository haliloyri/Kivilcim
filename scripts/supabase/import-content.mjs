#!/usr/bin/env node
// Load the content catalogue from assets/albor.db into Supabase.
// Every story, translation, variant, book and category is exported; story ids
// become UUIDs (see storyUuid in lib.mjs).
//
//   node scripts/supabase/import-content.mjs            # dry run: counts only, no network
//   node scripts/supabase/import-content.mjs --apply    # upsert into Supabase (service role)
//
// Only new and changed stories are uploaded, stamped with a new updated_at.
// Afterwards content_seed_versions('catalog') is bumped, and installed apps pull
// those stories (src/services/contentSync.js). Run it for every DB_VERSION that
// ships: 'bundle:<DB_VERSION>' tells that app which stories it already has.
import { readContentRows, createServiceClient, readBundleVersion, findChangedStories } from './lib.mjs';

const apply = process.argv.includes('--apply');
const CHUNK = 100;

const tables = readContentRows();
const bundleVersion = readBundleVersion();
let bytes = 0;
console.log(`${apply ? 'APPLY' : 'DRY RUN'} — bundle DB_VERSION: ${bundleVersion}\n`);
for (const t of tables) {
  const size = Buffer.byteLength(JSON.stringify(t.rows));
  bytes += size;
  console.log(`${t.name.padEnd(28)} ${String(t.rows.length).padStart(5)} rows  ${(size / 1024).toFixed(0).padStart(6)} KB`);
}
console.log(`${'total'.padEnd(28)} ${''.padStart(5)}       ${(bytes / 1024).toFixed(0).padStart(6)} KB`);
if (!apply) {
  console.log('\nNothing written. Re-run with --apply to upload.');
  process.exit(0);
}

const sb = await createServiceClient();
// Epoch seconds, so the number keeps growing even after the tables are rebuilt.
const next = Math.floor(Date.now() / 1000);
const applied_at = new Date(next * 1000).toISOString();

const changed = await findChangedStories(sb, tables);
console.log(`\n${changed.size} new or changed stories`);
for (const t of tables) {
  if (t.name === 'stories') t.rows = t.rows.filter((r) => changed.has(r.id)).map((r) => ({ ...r, updated_at: applied_at }));
  if (t.name === 'story_translations' || t.name === 'story_conversation_variants') {
    t.rows = t.rows.filter((r) => changed.has(r.story_id));
  }
}

for (const t of tables) {
  for (let i = 0; i < t.rows.length; i += CHUNK) {
    const chunk = t.rows.slice(i, i + CHUNK);
    const { error } = await sb.from(t.name).upsert(chunk, { onConflict: t.onConflict || 'id' });
    if (error) throw new Error(`${t.name} [${i}..${i + chunk.length}]: ${error.message}`);
  }
  console.log(`uploaded ${t.name}`);
}

// Catalog version → devices compare it with their local copy and re-sync.
// The first upload of a DB_VERSION is kept: an app shipped with it may miss later edits.
const { error: bundleError } = await sb.from('content_seed_versions').upsert(
  { seed_key: `bundle:${bundleVersion}`, version: next, applied_at },
  { onConflict: 'seed_key', ignoreDuplicates: true },
);
if (bundleError) throw new Error(`content_seed_versions: ${bundleError.message}`);
const { error } = await sb.from('content_seed_versions').upsert([
  { seed_key: 'bundle', version: bundleVersion, applied_at },
  { seed_key: 'catalog', version: next, applied_at },
], { onConflict: 'seed_key' });
if (error) throw new Error(`content_seed_versions: ${error.message}`);
console.log(`\ncatalog version → ${next}`);
