import {
  ACHIEVEMENTS, ACHIEVEMENT_BY_ID, GROUP_ORDER, SLOTS, levelsOf,
} from './catalog';

// The single place that decides what the reader has reached. Screens, the
// celebration and the legacy buildBadges export all read its output.

const valueOf = (def, stats = {}) => (def.metric === 'readByCategory'
  ? Number(stats.readByCategory?.[def.slot] || 0)
  : Number(stats[def.metric] || 0));

/** Progress toward one achievement: { current, target } or, for `all`, one entry per part. */
export const progressOf = (def, stats = {}) => {
  if (def.metric === 'all') {
    const parts = Object.entries(def.target).map(([metric, target]) => ({
      metric, target, current: Math.min(Number(stats[metric] || 0), target),
    }));
    return { parts, current: parts.filter((part) => part.current >= part.target).length, target: parts.length };
  }
  return { current: Math.min(valueOf(def, stats), def.target), target: def.target };
};

export const isMet = (def, stats = {}) => (def.metric === 'all'
  ? Object.entries(def.target).every(([metric, target]) => Number(stats[metric] || 0) >= target)
  : valueOf(def, stats) >= def.target);

export const byAnnouncement = (a, b) => (b.priority - a.priority) || a.id.localeCompare(b.id);

/** Highest earned level of each slot. */
export const topBySlot = (earnedIds) => {
  const top = new Map();
  [...earnedIds].forEach((id) => {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def) return;
    const current = top.get(def.slot);
    if (!current || def.level > current.level) top.set(def.slot, def);
  });
  return top;
};

/**
 * What the counters newly unlock.
 * grant:   every new id (all of them are stored, lower levels included)
 * primary: the one to announce; more: the other announced ones. A slot that
 *          jumps several levels at once announces only its highest.
 * In `silent` mode (first run, migration, sync) nothing is announced.
 */
export const evaluate = (stats = {}, earnedIds = [], { mode = 'event' } = {}) => {
  const before = new Set(earnedIds);
  const grant = ACHIEVEMENTS.filter((def) => !before.has(def.id) && isMet(def, stats)).sort(byAnnouncement);
  const top = topBySlot(new Set([...before, ...grant.map((def) => def.id)]));
  const announced = mode === 'event' ? grant.filter((def) => top.get(def.slot)?.id === def.id) : [];
  return {
    grant: grant.map((def) => def.id),
    primary: announced[0]?.id ?? null,
    more: announced.slice(1).map((def) => def.id),
  };
};

/**
 * One cell per slot for the collection screen: the highest earned level, or
 * the first target when nothing in the slot is earned yet, and the level that
 * comes next. Progress counts earned slots over the active catalogue; legacy
 * awards are not part of either number.
 */
export const buildCollection = (earnedIds = [], stats = {}) => {
  const top = topBySlot(new Set(earnedIds));
  const cells = SLOTS.map((slot) => {
    const levels = levelsOf(slot);
    const earned = top.get(slot) || null;
    const next = levels.find((def) => !earned || def.level > earned.level) || null;
    return {
      slot,
      group: levels[0].group,
      levels,
      earned,
      next,
      shown: earned || levels[0],
      progress: next ? progressOf(next, stats) : null,
    };
  });
  const groups = GROUP_ORDER
    .map((group) => ({ group, cells: cells.filter((cell) => cell.group === group) }))
    .filter((entry) => entry.cells.length);
  return { cells, groups, earnedSlots: top.size, totalSlots: SLOTS.length };
};
