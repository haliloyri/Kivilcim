// Category covers for stories without artwork of their own: one picture per
// category, the same in both themes (AlborUX 2 · categories.json). `light` and
// `dark` are the category label colours on the page background (4.5:1 or more).
export const CATEGORY_COVERS = {
  finance: { hue: '#16836D', light: '#106653', dark: '#72DFBE', source: require('../../assets/categories/covers/finance.webp') },
  psychology: { hue: '#9064B1', light: '#704191', dark: '#DAB9FF', source: require('../../assets/categories/covers/psychology.webp') },
  leadership: { hue: '#C54738', light: '#A32C27', dark: '#FF978C', source: require('../../assets/categories/covers/leadership.webp') },
  health: { hue: '#29ADBD', light: '#006971', dark: '#76E7F0', source: require('../../assets/categories/covers/health.webp') },
  growth: { hue: '#85A83E', light: '#466621', dark: '#C1E67B', source: require('../../assets/categories/covers/growth.webp') },
  science: { hue: '#384EB6', light: '#3348A4', dark: '#ACB9FF', source: require('../../assets/categories/covers/science.webp') },
  philosophy: { hue: '#557E99', light: '#395E76', dark: '#A9D1EA', source: require('../../assets/categories/covers/philosophy.webp') },
  communication: { hue: '#D45784', light: '#9F2E59', dark: '#FFA1C8', source: require('../../assets/categories/covers/communication.webp') },
  productivity: { hue: '#E9AF30', light: '#795100', dark: '#FFDA73', source: require('../../assets/categories/covers/productivity.webp') },
  history: { hue: '#AA6037', light: '#884423', dark: '#EFB596', source: require('../../assets/categories/covers/history.webp') },
  general: { hue: '#FFA447', light: '#A4431E', dark: '#FFBE82', source: require('../../assets/categories/covers/general.webp') },
};

/**
 * Ordered picture sources for a story cover: the story's own artwork, then its
 * book's cover, its category cover and the general Albor cover. Callers try them in order and
 * move to the next one when an image fails to load.
 */
export const coverPlan = ({ storyUri, bookUri, categoryId, isDark = false } = {}) => {
  const id = String(categoryId ?? '').trim();
  const key = Object.prototype.hasOwnProperty.call(CATEGORY_COVERS, id) ? id : 'general';
  const sources = [];
  if (typeof storyUri === 'string' && storyUri.trim()) sources.push({ uri: storyUri.trim() });
  if (bookUri) sources.push({ uri: bookUri });
  if (key !== 'general') sources.push(CATEGORY_COVERS[key].source);
  sources.push(CATEGORY_COVERS.general.source);
  return { key, color: CATEGORY_COVERS[key][isDark ? 'dark' : 'light'], sources };
};
