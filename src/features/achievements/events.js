// Achievement signals from anywhere in the app (reader, library, sharing,
// conversation). The provider listens; nothing here stores data.
//
// event: a user action that may complete an achievement now. Only changes
//        that follow a recent event are announced; imports, sync and backfill
//        stay silent.
// hold:  defers evaluation while an undo window is open (Kullandım).
// share: a confirmed share of one story.
// reset: the user cleared their data.

const listeners = new Set();

export const subscribeAchievementSignals = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const emit = (signal) => {
  listeners.forEach((listener) => {
    try { listener(signal); } catch (_) { /* a listener must not break the caller */ }
  });
};

export const reportAchievementEvent = (kind) => emit({ type: 'event', kind });
export const holdAchievements = (key, held) => emit({ type: 'hold', key, held: Boolean(held) });
export const reportConfirmedShare = (storyId) => {
  const id = String(storyId ?? '').trim();
  if (id) emit({ type: 'share', storyId: id });
};
export const resetAchievements = () => emit({ type: 'reset' });
