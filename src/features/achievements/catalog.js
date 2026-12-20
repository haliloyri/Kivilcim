// Achievement catalogue (design kit: Albor-Yolum-Rozetler, data/badges.tr.json).
// Ids are permanent: a stored award refers to them, so never rename one.
// Copy lives in ./locales.js and is looked up by id, never derived from it.
//
// metric: read | days | categories | used | saved | shared | routes |
//         readByCategory (target is a read count inside `slot`) | all (every
//         listed metric must reach its target).
// slot:   collection cell. Category medals share one slot per category; every
//         other achievement has a slot of its own.
// level:  metal step inside its group (0 bronze … 4 midnight).
// priority: higher is announced first; ties go to the smaller id.
// journey: shown as a milestone in Yolculuğum.

export const CATALOG_VERSION = 1;

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first_read', slot: 'first_read', group: 'reading', metric: 'read', target: 1, level: 0, priority: 100, pose: 'hold', scene: 'reading', metal: 'bronze', journey: true },
  { id: 'pages_5', slot: 'pages_5', group: 'reading', metric: 'read', target: 5, level: 1, priority: 46, pose: 'hold', scene: 'reading', metal: 'silver', journey: false },
  { id: 'explorer', slot: 'explorer', group: 'reading', metric: 'read', target: 10, level: 2, priority: 47, pose: 'raise', scene: 'reading', metal: 'gold', journey: true },
  { id: 'sage', slot: 'sage', group: 'reading', metric: 'read', target: 25, level: 3, priority: 48, pose: 'raise', scene: 'reading', metal: 'platinum', journey: false },
  { id: 'bookworm', slot: 'bookworm', group: 'reading', metric: 'read', target: 50, level: 4, priority: 49, pose: 'jump', scene: 'reading', metal: 'midnight', journey: true },
  { id: 'read_100', slot: 'read_100', group: 'reading', metric: 'read', target: 100, level: 4, priority: 50, pose: 'jump', scene: 'reading', metal: 'midnight', journey: true },
  { id: 'streak_3', slot: 'streak_3', group: 'streak', metric: 'days', target: 3, level: 0, priority: 50, pose: 'hold', scene: 'streak', metal: 'bronze', journey: true },
  { id: 'streak_7', slot: 'streak_7', group: 'streak', metric: 'days', target: 7, level: 1, priority: 51, pose: 'hold', scene: 'streak', metal: 'silver', journey: false },
  { id: 'streak_30', slot: 'streak_30', group: 'streak', metric: 'days', target: 30, level: 2, priority: 52, pose: 'raise', scene: 'streak', metal: 'gold', journey: false },
  { id: 'streak_100', slot: 'streak_100', group: 'streak', metric: 'days', target: 100, level: 3, priority: 53, pose: 'jump', scene: 'streak', metal: 'platinum', journey: false },
  { id: 'cat_variety_3', slot: 'cat_variety_3', group: 'discovery', metric: 'categories', target: 3, level: 0, priority: 60, pose: 'hold', scene: 'discovery', metal: 'bronze', journey: false },
  { id: 'cat_variety_5', slot: 'cat_variety_5', group: 'discovery', metric: 'categories', target: 5, level: 1, priority: 61, pose: 'hold', scene: 'discovery', metal: 'silver', journey: true },
  { id: 'cat_variety_10', slot: 'cat_variety_10', group: 'discovery', metric: 'categories', target: 10, level: 2, priority: 62, pose: 'raise', scene: 'discovery', metal: 'gold', journey: false },
  { id: 'icebreaker', slot: 'icebreaker', group: 'conversation', metric: 'used', target: 1, level: 0, priority: 80, pose: 'hold', scene: 'conversation', metal: 'bronze', journey: true },
  { id: 'used_3', slot: 'used_3', group: 'conversation', metric: 'used', target: 3, level: 1, priority: 81, pose: 'hold', scene: 'conversation', metal: 'silver', journey: false },
  { id: 'storyteller', slot: 'storyteller', group: 'conversation', metric: 'used', target: 10, level: 2, priority: 82, pose: 'raise', scene: 'conversation', metal: 'gold', journey: true },
  { id: 'used_25', slot: 'used_25', group: 'conversation', metric: 'used', target: 25, level: 3, priority: 83, pose: 'raise', scene: 'conversation', metal: 'platinum', journey: false },
  { id: 'used_50', slot: 'used_50', group: 'conversation', metric: 'used', target: 50, level: 4, priority: 84, pose: 'jump', scene: 'conversation', metal: 'midnight', journey: false },
  { id: 'save_5', slot: 'save_5', group: 'collection', metric: 'saved', target: 5, level: 0, priority: 30, pose: 'hold', scene: 'collection', metal: 'bronze', journey: false },
  { id: 'save_25', slot: 'save_25', group: 'collection', metric: 'saved', target: 25, level: 1, priority: 31, pose: 'hold', scene: 'collection', metal: 'silver', journey: false },
  { id: 'save_100', slot: 'save_100', group: 'collection', metric: 'saved', target: 100, level: 2, priority: 32, pose: 'raise', scene: 'collection', metal: 'gold', journey: false },
  { id: 'share_1', slot: 'share_1', group: 'sharing', metric: 'shared', target: 1, level: 0, priority: 20, pose: 'hold', scene: 'sharing', metal: 'bronze', journey: false },
  { id: 'share_10', slot: 'share_10', group: 'sharing', metric: 'shared', target: 10, level: 1, priority: 21, pose: 'hold', scene: 'sharing', metal: 'silver', journey: false },
  { id: 'rota', slot: 'rota', group: 'route', metric: 'routes', target: 1, level: 0, priority: 70, pose: 'raise', scene: 'route', metal: 'bronze', journey: true },
  { id: 'route_3', slot: 'route_3', group: 'route', metric: 'routes', target: 3, level: 1, priority: 71, pose: 'hold', scene: 'route', metal: 'silver', journey: false },
  { id: 'route_5', slot: 'route_5', group: 'route', metric: 'routes', target: 5, level: 2, priority: 72, pose: 'raise', scene: 'route', metal: 'gold', journey: false },
  { id: 'living_library', slot: 'living_library', group: 'legendary', metric: 'all', target: { read: 100, categories: 10, used: 50 }, level: 4, priority: 98, pose: 'jump', scene: 'legendary', metal: 'midnight', journey: true },
  { id: 'history_1', slot: 'history', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'history', metal: 'bronze', journey: false },
  { id: 'history_5', slot: 'history', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'history', metal: 'silver', journey: false },
  { id: 'history_10', slot: 'history', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'history', metal: 'gold', journey: false },
  { id: 'history_25', slot: 'history', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'history', metal: 'platinum', journey: false },
  { id: 'history_50', slot: 'history', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'history', metal: 'midnight', journey: false },
  { id: 'science_1', slot: 'science', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'science', metal: 'bronze', journey: false },
  { id: 'science_5', slot: 'science', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'science', metal: 'silver', journey: false },
  { id: 'science_10', slot: 'science', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'science', metal: 'gold', journey: false },
  { id: 'science_25', slot: 'science', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'science', metal: 'platinum', journey: false },
  { id: 'science_50', slot: 'science', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'science', metal: 'midnight', journey: false },
  { id: 'psychology_1', slot: 'psychology', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'psychology', metal: 'bronze', journey: false },
  { id: 'psychology_5', slot: 'psychology', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'psychology', metal: 'silver', journey: false },
  { id: 'psychology_10', slot: 'psychology', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'psychology', metal: 'gold', journey: false },
  { id: 'psychology_25', slot: 'psychology', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'psychology', metal: 'platinum', journey: false },
  { id: 'psychology_50', slot: 'psychology', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'psychology', metal: 'midnight', journey: false },
  { id: 'finance_1', slot: 'finance', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'finance', metal: 'bronze', journey: false },
  { id: 'finance_5', slot: 'finance', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'finance', metal: 'silver', journey: false },
  { id: 'finance_10', slot: 'finance', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'finance', metal: 'gold', journey: false },
  { id: 'finance_25', slot: 'finance', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'finance', metal: 'platinum', journey: false },
  { id: 'finance_50', slot: 'finance', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'finance', metal: 'midnight', journey: false },
  { id: 'leadership_1', slot: 'leadership', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'leadership', metal: 'bronze', journey: false },
  { id: 'leadership_5', slot: 'leadership', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'leadership', metal: 'silver', journey: false },
  { id: 'leadership_10', slot: 'leadership', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'leadership', metal: 'gold', journey: false },
  { id: 'leadership_25', slot: 'leadership', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'leadership', metal: 'platinum', journey: false },
  { id: 'leadership_50', slot: 'leadership', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'leadership', metal: 'midnight', journey: false },
  { id: 'health_1', slot: 'health', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'health', metal: 'bronze', journey: false },
  { id: 'health_5', slot: 'health', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'health', metal: 'silver', journey: false },
  { id: 'health_10', slot: 'health', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'health', metal: 'gold', journey: false },
  { id: 'health_25', slot: 'health', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'health', metal: 'platinum', journey: false },
  { id: 'health_50', slot: 'health', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'health', metal: 'midnight', journey: false },
  { id: 'growth_1', slot: 'growth', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'growth', metal: 'bronze', journey: false },
  { id: 'growth_5', slot: 'growth', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'growth', metal: 'silver', journey: false },
  { id: 'growth_10', slot: 'growth', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'growth', metal: 'gold', journey: false },
  { id: 'growth_25', slot: 'growth', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'growth', metal: 'platinum', journey: false },
  { id: 'growth_50', slot: 'growth', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'growth', metal: 'midnight', journey: false },
  { id: 'philosophy_1', slot: 'philosophy', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'philosophy', metal: 'bronze', journey: false },
  { id: 'philosophy_5', slot: 'philosophy', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'philosophy', metal: 'silver', journey: false },
  { id: 'philosophy_10', slot: 'philosophy', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'philosophy', metal: 'gold', journey: false },
  { id: 'philosophy_25', slot: 'philosophy', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'philosophy', metal: 'platinum', journey: false },
  { id: 'philosophy_50', slot: 'philosophy', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'philosophy', metal: 'midnight', journey: false },
  { id: 'communication_1', slot: 'communication', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'communication', metal: 'bronze', journey: false },
  { id: 'communication_5', slot: 'communication', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'communication', metal: 'silver', journey: false },
  { id: 'communication_10', slot: 'communication', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'communication', metal: 'gold', journey: false },
  { id: 'communication_25', slot: 'communication', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'communication', metal: 'platinum', journey: false },
  { id: 'communication_50', slot: 'communication', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'communication', metal: 'midnight', journey: false },
  { id: 'productivity_1', slot: 'productivity', group: 'depth', metric: 'readByCategory', target: 1, level: 0, priority: 55, pose: 'hold', scene: 'productivity', metal: 'bronze', journey: false },
  { id: 'productivity_5', slot: 'productivity', group: 'depth', metric: 'readByCategory', target: 5, level: 1, priority: 56, pose: 'hold', scene: 'productivity', metal: 'silver', journey: false },
  { id: 'productivity_10', slot: 'productivity', group: 'depth', metric: 'readByCategory', target: 10, level: 2, priority: 57, pose: 'raise', scene: 'productivity', metal: 'gold', journey: false },
  { id: 'productivity_25', slot: 'productivity', group: 'depth', metric: 'readByCategory', target: 25, level: 3, priority: 58, pose: 'raise', scene: 'productivity', metal: 'platinum', journey: false },
  { id: 'productivity_50', slot: 'productivity', group: 'depth', metric: 'readByCategory', target: 50, level: 4, priority: 59, pose: 'jump', scene: 'productivity', metal: 'midnight', journey: false },
]);

export const ACHIEVEMENT_BY_ID = Object.freeze(Object.fromEntries(ACHIEVEMENTS.map((item) => [item.id, item])));

// Group order on the collection screen.
export const GROUP_ORDER = Object.freeze([
  'reading', 'streak', 'discovery', 'depth', 'conversation', 'collection', 'sharing', 'route', 'legendary',
]);

// Category slots in the app's category order (categories.order in albor.db).
export const CATEGORY_SLOTS = Object.freeze([
  'finance', 'psychology', 'leadership', 'health', 'growth', 'science', 'philosophy', 'communication', 'productivity', 'history',
]);

export const CATEGORY_THRESHOLDS = Object.freeze([1, 5, 10, 25, 50]);

/** Every slot of the active catalogue, in display order. */
export const SLOTS = Object.freeze([...new Set(ACHIEVEMENTS.map((item) => item.slot))]);

export const isCategorySlot = (slot) => CATEGORY_SLOTS.includes(slot);

/** The levels of one slot, lowest first. */
export const levelsOf = (slot) => ACHIEVEMENTS.filter((item) => item.slot === slot).sort((a, b) => a.level - b.level);
