// Story collections: one per `stories.version` family. The id is what the
// "Story Collection" setting stores; the icon marks the collection on the
// story detail header and on the setting's chips, so readers can match them.
export const STORY_COLLECTIONS = [
  { id: 'argon', label: 'storyCollectionArgon', icon: 'flask-outline' },
  { id: 'opus55', label: 'storyCollectionOpus55', icon: 'diamond-outline' },
  { id: 'opus55_2', label: 'storyCollectionOpus55_2', icon: 'prism-outline' },
  { id: 'opus55_3', label: 'storyCollectionOpus55_3', icon: 'triangle-outline' },
  { id: 'son55', label: 'storyCollectionSon55', icon: 'musical-notes-outline' },
  { id: 'vaka', label: 'storyCollectionVaka', icon: 'briefcase-outline' },
];

export const STORY_COLLECTION_IDS = STORY_COLLECTIONS.map((c) => c.id);
export const DEFAULT_STORY_COLLECTIONS = ['argon', 'opus55_3', 'son55', 'vaka'];

// The old "Klasik Ek" ('new') held Argon and Opus55-3 by fallback. A saved
// choice that had it keeps those stories under their own collections.
const SPLIT_STORY_COLLECTIONS = { new: ['argon', 'opus55_3'] };

export const splitStoryCollections = (selected) =>
  [...new Set(selected.flatMap((id) => SPLIT_STORY_COLLECTIONS[id] ?? [id]))];

// Collections added after users had already saved a choice. Each is switched on
// once for a saved choice that predates it; after that the user's choice stands.
const LATER_STORY_COLLECTIONS = ['vaka'];

export const withLaterStoryCollections = (selected, offered) => {
  const seen = Array.isArray(offered) ? offered : [];
  const added = LATER_STORY_COLLECTIONS.filter((id) => !seen.includes(id) && !selected.includes(id));
  return added.length ? [...selected, ...added] : selected;
};

export const getStoryCollectionId = (version) => {
  const value = String(version ?? '').trim().toUpperCase();
  if (value === 'ARGON') return 'argon';
  if (value === 'OPUS55') return 'opus55';
  if (value === 'OPUS55-2') return 'opus55_2';
  if (value === 'OPUS55-3') return 'opus55_3';
  if (value === 'SON55') return 'son55';
  if (/^VAKA\d+$/.test(value)) return 'vaka';
  // A version with no collection (e.g. a new server batch) is never filtered out.
  return null;
};

export const getStoryCollection = (version) => {
  const id = getStoryCollectionId(version);
  return STORY_COLLECTIONS.find((c) => c.id === id);
};
