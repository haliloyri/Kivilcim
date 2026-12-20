import { ACHIEVEMENT_BY_ID } from './catalog';
import { byAnnouncement, evaluate } from './engine';
import { grantIds } from './migration';

// Celebration bookkeeping. One pending celebration at most: awards earned
// before the window could open join it, so the reader sees one window.

const makeTxId = (now) => `tx_${now}_${Math.random().toString(36).slice(2, 8)}`;

/** Merges announced ids into a pending celebration; a slot keeps only its highest level. */
export const mergePending = (pending, ids, { now }) => {
  const top = new Map();
  [...(pending ? [pending.primary, ...(pending.more || [])] : []), ...ids].forEach((id) => {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def) return;
    const current = top.get(def.slot);
    if (!current || def.level > current.level) top.set(def.slot, def);
  });
  const ordered = [...top.values()].sort(byAnnouncement).map((def) => def.id);
  if (!ordered.length) return pending || null;
  return { txId: pending?.txId || makeTxId(now), primary: ordered[0], more: ordered.slice(1), at: pending?.at || now };
};

/**
 * Evaluates the counters against the ledger and returns the next ledger.
 * event:  new awards get today's time and a pending celebration.
 * silent: new awards are stored without a date or a celebration (first run,
 *         migration, sync, data that arrived without a user action).
 */
export const applyEvaluation = (ledger, stats, { mode = 'silent', now = new Date().toISOString() } = {}) => {
  const result = evaluate(stats, Object.keys(ledger.earned), { mode });
  if (!result.grant.length) return { ledger, granted: [] };
  let next = grantIds(ledger, result.grant, {
    source: mode === 'event' ? 'event' : 'backfill',
    at: mode === 'event' ? now : null,
  });
  if (result.primary) next = { ...next, pending: mergePending(ledger.pending, [result.primary, ...result.more], { now }) };
  return { ledger: next, granted: result.grant };
};

/** Clears the celebration that was shown. A different (newer) pending one stays. */
export const dismissPending = (ledger, txId) => (ledger.pending && ledger.pending.txId === txId
  ? { ...ledger, pending: null }
  : ledger);
