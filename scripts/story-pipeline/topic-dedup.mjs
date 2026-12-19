#!/usr/bin/env node
/**
 * topic-dedup — KONU_KUYRUGU.md adaylarini DB'ye, kuyruga ve reddedilenlere karsi
 * tekrar acisindan denetler. DB'ye ve kuyruga yazmaz.
 *
 *   node scripts/story-pipeline/topic-dedup.mjs                 # tum kuyruk
 *   node scripts/story-pipeline/topic-dedup.mjs --status        # durum ozeti + sonraki K-id
 *   node scripts/story-pipeline/topic-dedup.mjs --title "..." --tags a,b   # tek aday
 *   --only K-010,K-011   yalniz bu adaylar     --json   makine ciktisi
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, openDb, rows } from './lib/store.mjs';

const QUEUE = resolve(ROOT, 'albor-proje-dokumanlari/KONU_KUYRUGU.md');
const PLAN = resolve(ROOT, 'albor-proje-dokumanlari/VAKA_HIKAYELERI_ENTEGRASYON_PLANI.md');
const SIM_THRESHOLD = 0.5;

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};

/* ---------- kuyruk ayristirma ---------- */
export function parseQueue(text) {
  const items = [];
  let cur = null;
  let inFence = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const head = line.match(/^- \[( |x|X|-)\] (K-\d+) · (\w+) · (.+)$/);
    if (head) {
      const box = head[1].toLowerCase();
      cur = {
        id: head[2],
        lane: head[3],
        title: head[4].trim(),
        mark: box === 'x' ? 'onay' : box === '-' ? 'ret' : 'aday',
        fields: {},
      };
      items.push(cur);
      continue;
    }
    const f = cur && line.match(/^ {2}- ([^:]+): ?(.*)$/);
    if (f) cur.fields[f[1].trim()] = f[2].trim();
    else if (line.trim() && !line.startsWith('  ')) cur = null;
  }
  for (const it of items) {
    it.tags = (it.fields['Etiketler'] ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t && t !== '—');
    it.status = it.fields['Durum'] ?? null;
  }
  return items;
}

/* ---------- metin benzerligi ---------- */
const STOP = new Set(['ve', 'ile', 'bir', 'the', 'and', 'of', 'nin', 'nın', 'için', 'gibi', 'daha']);
function tokens(s = '') {
  return new Set(
    s
      .toLocaleLowerCase('tr')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9ı\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );
}
function similarity(a, b) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  // Tek ortak kelime ("cocuk", "tuzak") tekrar sayilmaz.
  return inter < 2 ? 0 : inter / Math.min(A.size, B.size);
}

/* ---------- etiket sozlugu ---------- */
function readTagDictionary() {
  if (!existsSync(PLAN)) return new Set();
  const section = readFileSync(PLAN, 'utf8').split('## Etiket sözlüğü')[1] ?? '';
  return new Set([...section.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]));
}

/* ---------- denetim ---------- */
function check(cand, ctx) {
  const hits = [];
  for (const tag of cand.tags) {
    if (!ctx.dict.has(tag)) hits.push({ kind: 'sozluk', note: `etiket \`${tag}\` sozlukte yok — yazimda eklenmeli` });
    for (const s of ctx.caseStories) {
      if (s.tags.includes(tag)) hits.push({ kind: 'db-etiket', note: `story_id:${s.id} ayni etiketi tasiyor — "${s.title}"` });
    }
    const term = tag.replace(/-/g, ' ');
    if (term.length >= 4) {
      const found = ctx.mentions(term);
      if (found.length) {
        hits.push({
          kind: 'db-icerik',
          note: `"${term}" ${found.length} hikayede geciyor: ${found
            .slice(0, 4)
            .map((r) => `story_id:${r.id} "${r.title}"`)
            .join('; ')}${found.length > 4 ? ' …' : ''}`,
        });
      }
    }
  }
  for (const s of ctx.dbTitles) {
    const sim = similarity(cand.title, s.title);
    if (sim >= SIM_THRESHOLD) hits.push({ kind: 'db-baslik', sim, note: `story_id:${s.id} "${s.title}" (benzerlik ${sim.toFixed(2)})` });
  }
  for (const other of ctx.queue) {
    if (other.id === cand.id) continue;
    const sharedTag = cand.tags.find((t) => other.tags.includes(t));
    const sim = similarity(cand.title, other.title);
    if (sharedTag || sim >= SIM_THRESHOLD) {
      const why = sharedTag ? `ortak etiket \`${sharedTag}\`` : `benzerlik ${sim.toFixed(2)}`;
      hits.push({
        kind: other.mark === 'ret' ? 'reddedilen' : 'kuyruk',
        note: `${other.id} [${other.mark}] "${other.title}" (${why})`,
      });
    }
  }
  return hits;
}

/**
 * TEKRAR: ayni konu buyuk olasilikla zaten var (ayni etiket, cok benzer baslik, reddedilmis).
 * INCELE: ozne baska hikayelerde geciyor ya da baslik kismen benziyor; ajan o hikayeyi okuyup karar verir.
 */
function verdict(hits) {
  const strong = hits.some(
    (h) => ['db-etiket', 'reddedilen'].includes(h.kind) || (h.kind === 'db-baslik' && h.sim >= 0.75)
  );
  if (strong) return 'TEKRAR';
  return hits.some((h) => h.kind !== 'sozluk') ? 'İNCELE' : 'temiz';
}

async function main() {
  const queue = existsSync(QUEUE) ? parseQueue(readFileSync(QUEUE, 'utf8')) : [];

  if (flag('--status')) {
    const count = (fn) => queue.filter(fn).length;
    const nextNo = queue.reduce((m, it) => Math.max(m, Number(it.id.slice(2))), 0) + 1;
    const out = {
      aday: count((i) => i.mark === 'aday'),
      ret: count((i) => i.mark === 'ret'),
      onay_yazilmayi_bekliyor: queue.filter((i) => i.mark === 'onay' && !i.status).map((i) => i.id),
      yazimda: queue.filter((i) => i.status?.startsWith('yazımda')).map((i) => i.id),
      db_onayi_bekliyor: queue.filter((i) => i.status?.startsWith('staging/')).map((i) => `${i.id} → ${i.status}`),
      db_de: count((i) => i.status?.startsWith("DB'de")),
      yazilamadi: count((i) => i.status?.startsWith('yazılamadı')),
      sonraki_id: `K-${String(nextNo).padStart(3, '0')}`,
    };
    console.log(flag('--json') ? JSON.stringify(out, null, 2) : Object.entries(out).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') || '—' : v}`).join('\n'));
    return;
  }

  const db = await openDb();
  const caseStories = rows(
    db,
    `SELECT s.id, s.brand_tags, st.title FROM stories s
       JOIN story_translations st ON st.story_id = s.id AND st.lang_code = 'tr'
      WHERE s.brand_tags IS NOT NULL AND s.brand_tags <> ''`
  ).map((r) => {
    let tags = [];
    try {
      tags = JSON.parse(r.brand_tags);
    } catch {}
    return { id: r.id, title: r.title, tags };
  });
  const dbTitles = rows(
    db,
    `SELECT s.id, st.title FROM stories s
       JOIN story_translations st ON st.story_id = s.id AND st.lang_code IN ('tr','en')`
  );
  // LIKE on eleme yapar; kelime basi kontrolu "lego"nun "alegori"de bulunmasini engeller.
  // Sonu acik birakilir ki Turkce ekler ("Kodak'in", "Netflix'i") yakalansin.
  const mentions = (term) => {
    const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${esc}`, 'iu');
    const seen = new Map();
    for (const r of rows(
      db,
      `SELECT s.id, st.title AS t, st.content,
              (SELECT title FROM story_translations WHERE story_id = s.id AND lang_code = 'tr') AS title
         FROM stories s JOIN story_translations st ON st.story_id = s.id
        WHERE st.lang_code IN ('tr','en')
          AND (lower(st.content) LIKE ? OR lower(st.title) LIKE ?)`,
      [`%${term}%`, `%${term}%`]
    )) {
      if (!seen.has(r.id) && (re.test(r.t ?? '') || re.test(r.content ?? ''))) seen.set(r.id, { id: r.id, title: r.title });
    }
    return [...seen.values()];
  };

  const ctx = { dict: readTagDictionary(), caseStories, dbTitles, mentions, queue };

  let targets;
  if (opt('--title')) {
    targets = [{ id: 'yeni', lane: '-', title: opt('--title'), mark: 'aday', tags: (opt('--tags') ?? '').split(',').map((t) => t.trim()).filter(Boolean) }];
  } else {
    const only = opt('--only')?.split(',').map((s) => s.trim());
    targets = queue.filter((i) => (only ? only.includes(i.id) : i.mark !== 'ret' && !i.status));
  }

  const results = targets.map((c) => {
    const hits = check(c, ctx);
    return { id: c.id, title: c.title, verdict: verdict(hits), hits };
  });
  db.close();
  if (flag('--json')) {
    console.log(JSON.stringify(results, null, 2));
    return;
  }
  for (const r of results) {
    console.log(`\n${r.id} · ${r.title} → ${r.verdict}`);
    for (const h of r.hits) console.log(`  - [${h.kind}] ${h.note}`);
  }
  console.log(`\n${results.length} aday denetlendi.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
