import { ACHIEVEMENT_BY_ID } from './catalog';
import { CATEGORY_SLOT_BY_NAME } from './metrics';

// Legacy award ids -> the current catalogue (prompts/03-Tasima.md).
// Matching is by id only, never by title. Nothing is dropped: ids without a
// current home go to `archive` ("Geçmiş başarılar") with their old condition.

export const SCHEMA_VERSION = 1;

// Same id, or renamed to a current id.
const RENAMED = Object.freeze({
  first_read: 'first_read',
  'ilk-isik': 'first_read',
  explorer: 'explorer',
  kasif: 'cat_variety_5',
  cat_variety_5: 'cat_variety_5',
  sage: 'sage',
  bookworm: 'bookworm',
  streak_7: 'streak_7',
  cat_variety_3: 'cat_variety_3',
  cat_variety_10: 'cat_variety_10',
  philosopher: 'philosophy_5',
  save_5: 'save_5',
  save_100: 'save_100',
  share_1: 'share_1',
  share_10: 'share_10',
  icebreaker: 'icebreaker',
  sohbet: 'icebreaker',
  storyteller: 'storyteller',
  rota: 'rota',
});

// Retired conditions, kept as earned history. The value is the i18n key of
// the old title; the old condition is described by `${key}Desc`.
export const RETIRED = Object.freeze({
  cat_master_100: 'badgeCatMaster100',
  save_10: 'badgeSave10',
  save_50: 'badgeSave50',
  share_20: 'badgeShare20',
  share_30: 'badgeShare30',
  share_50: 'badgeShare50',
});

// "N stories in one category": bound to a category only when the old category
// counts prove which one(s).
const CATEGORY_MASTER = Object.freeze({ cat_master_5: 5, cat_master_10: 10, cat_master_25: 25, cat_master_50: 50 });
const RETIRED_MASTER_KEYS = Object.freeze({
  cat_master_5: 'badgeCatMaster5', cat_master_10: 'badgeCatMaster10', cat_master_25: 'badgeCatMaster25', cat_master_50: 'badgeCatMaster50',
});

export const emptyLedger = (ownerId = 'local') => ({
  schemaVersion: SCHEMA_VERSION,
  ownerId,
  earned: {},
  archive: {},
  evidence: { saved: [], shared: [], routes: [] },
  pending: null,
  unmatched: [],
  migratedAt: null,
});

const addEarned = (ledger, id, entry) => {
  const current = ledger.earned[id];
  if (!current) {
    ledger.earned[id] = { at: entry.at ?? null, source: entry.source, ...(entry.from ? { from: [entry.from] } : {}) };
    return;
  }
  // Keep the oldest verified date and every original id.
  if (entry.at && (!current.at || entry.at < current.at)) current.at = entry.at;
  if (entry.from && !(current.from || []).includes(entry.from)) current.from = [...(current.from || []), entry.from];
};

const masterSlots = (categoryStats, threshold) => Object.entries(categoryStats || {})
  .filter(([name, count]) => CATEGORY_SLOT_BY_NAME[name] && Number(count) >= threshold)
  .map(([name]) => CATEGORY_SLOT_BY_NAME[name]);

/**
 * Applies legacy ids to a ledger copy. `source` says where the ids came from
 * (local, server, counters, yolum). Returns the new ledger; the input is not mutated.
 */
export const applyLegacyIds = (ledger, ids = [], { source = 'legacy', categoryStats = {}, firstReadAt = null } = {}) => {
  const next = JSON.parse(JSON.stringify(ledger));
  [...new Set((ids || []).map(String).filter(Boolean))].forEach((oldId) => {
    if (RENAMED[oldId]) {
      addEarned(next, RENAMED[oldId], { source, from: oldId, at: RENAMED[oldId] === 'first_read' ? firstReadAt : null });
      return;
    }
    if (CATEGORY_MASTER[oldId]) {
      const slots = masterSlots(categoryStats, CATEGORY_MASTER[oldId]);
      if (slots.length) {
        slots.forEach((slot) => addEarned(next, `${slot}_${CATEGORY_MASTER[oldId]}`, { source, from: oldId }));
      } else if (!next.archive[oldId]) {
        // The category is not provable: keep the award as history, do not guess.
        next.archive[oldId] = { titleKey: RETIRED_MASTER_KEYS[oldId], source, at: null };
      }
      return;
    }
    if (RETIRED[oldId]) {
      if (!next.archive[oldId]) next.archive[oldId] = { titleKey: RETIRED[oldId], source, at: null };
      return;
    }
    if (ACHIEVEMENT_BY_ID[oldId]) {
      // Already a current id (server copy of a newer award).
      addEarned(next, oldId, { source, from: oldId });
      return;
    }
    if (!next.unmatched.includes(oldId)) next.unmatched.push(oldId);
  });
  return next;
};

/**
 * Every legacy id must end up somewhere: as an earned id, in the archive or
 * in `unmatched`. Returns the ids that went missing (empty when valid).
 */
export const verifyMigration = (ledger, legacyIds = []) => {
  const accounted = new Set([
    ...Object.keys(ledger.archive || {}),
    ...(ledger.unmatched || []),
    ...Object.values(ledger.earned || {}).flatMap((entry) => entry.from || []),
  ]);
  return [...new Set(legacyIds.map(String).filter(Boolean))].filter((id) => !accounted.has(id));
};

/**
 * First run of the versioned migration. Safe to run again on its own output:
 * a ledger that already has this schema version is returned unchanged.
 * `legacy` holds every old source; each id keeps where it came from.
 */
export const migrateLedger = (existing, {
  ownerId = 'local',
  seenIds = [],
  pendingIds = [],
  serverIds = [],
  counterIds = [],
  yolumIds = [],
  categoryStats = {},
  favorites = [],
  firstReadAt = null,
  now = new Date().toISOString(),
} = {}) => {
  if (existing?.schemaVersion === SCHEMA_VERSION) return { ledger: existing, migrated: false, missing: [] };
  let ledger = emptyLedger(ownerId);
  const options = { categoryStats, firstReadAt };
  ledger = applyLegacyIds(ledger, seenIds, { ...options, source: 'legacy_seen' });
  ledger = applyLegacyIds(ledger, pendingIds, { ...options, source: 'legacy_pending' });
  ledger = applyLegacyIds(ledger, serverIds, { ...options, source: 'legacy_server' });
  ledger = applyLegacyIds(ledger, counterIds, { ...options, source: 'legacy_counters' });
  ledger = applyLegacyIds(ledger, yolumIds, { ...options, source: 'legacy_yolum' });
  // Stories saved today are the oldest saves we can prove.
  ledger.evidence.saved = [...new Set((favorites || []).map(String).filter(Boolean))];
  ledger.migratedAt = now;
  const missing = verifyMigration(ledger, [...seenIds, ...pendingIds, ...serverIds, ...counterIds, ...yolumIds]);
  return { ledger, migrated: true, missing };
};

/** Adds newly granted ids. Already earned ids keep their date and source. */
export const grantIds = (ledger, ids, { source, at }) => {
  const next = { ...ledger, earned: { ...ledger.earned } };
  ids.forEach((id) => {
    if (!next.earned[id]) next.earned[id] = { at: at ?? null, source };
  });
  return next;
};
