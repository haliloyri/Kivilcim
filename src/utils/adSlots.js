// adSlots — where native ads go inside lists.
// Pure helpers, no native modules, so they can be tested without AdMob.

/**
 * Adds an ad slot after every `every`-th item, at most `max` slots. No slot goes
 * after the last item: an ad belongs between content, never at the very end.
 * Slots are `{ adSlot: true, key: 'ad-1' }`, `'ad-2'`, … in order.
 */
export const insertAdSlots = (items, every, max) => {
  if (!Array.isArray(items) || every < 1 || max < 1) return items;
  const out = [];
  let slots = 0;
  items.forEach((item, i) => {
    out.push(item);
    const isLast = i === items.length - 1;
    if ((i + 1) % every === 0 && !isLast && slots < max) {
      slots += 1;
      out.push({ adSlot: true, key: `ad-${slots}` });
    }
  });
  return out;
};

export const isAdSlot = (entry) => entry?.adSlot === true;
