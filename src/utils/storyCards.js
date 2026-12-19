// storyCards — splits a parsed P1 story into the cards of the reader and works
// out where the card scroll may rest. Pure helpers, no views.

export const CARD_CHAR_LIMIT = 450;
/** Space above the first card, between cards and below the last one. */
export const CARD_GAP = 16;
// Distance between resting points inside a card taller than the screen.
const FREE_SCROLL_STEP = 24;

const KIND_BY_SECTION = {
  open: 'open', story: 'story', lessons: 'lesson', reflect: 'apply', use: 'apply', pocket: 'apply',
};

const textLength = (seg) => (
  seg.type === 'contrast' ? seg.before.length + seg.after.length : String(seg.content || '').length
);

/**
 * @param {object[]} segments from parseStoryMarkup(...).segments (format 'p1')
 * @returns {{kind: 'open'|'story'|'lesson'|'apply', segments: object[]}[]}
 */
export const buildStoryCards = (segments) => {
  const cards = [];
  let length = 0;
  segments.forEach((seg) => {
    const kind = KIND_BY_SECTION[seg.section] || 'open';
    const size = textLength(seg);
    const current = cards[cards.length - 1];
    const splits = kind === 'story' || kind === 'lesson';
    const overflows = splits && length > 0 && length + size > CARD_CHAR_LIMIT;
    if (!current || current.kind !== kind || overflows) {
      cards.push({ kind, segments: [seg] });
      length = size;
    } else {
      current.segments.push(seg);
      length += size;
    }
  });
  return cards;
};

/**
 * @param {{y: number, height: number}[]} layouts measured cards, top to bottom
 * @returns {{starts: number[], stops: number[]}} scroll offset of each card, and
 *   every offset the scroll may rest at (tall cards get extra ones).
 */
export const getSnapOffsets = (layouts, viewport) => {
  const starts = layouts.map(({ y }) => Math.max(0, y - CARD_GAP));
  const stops = [];
  layouts.forEach(({ y, height }, i) => {
    const end = y + height + CARD_GAP - viewport;
    for (let stop = starts[i]; stop < end; stop += FREE_SCROLL_STEP) stops.push(stop);
    stops.push(Math.max(starts[i], end));
  });
  return { starts, stops };
};

/** Index of the card that holds the middle of the viewport. */
export const getActiveCard = (starts, offset, viewport) => {
  let active = 0;
  starts.forEach((start, i) => { if (start <= offset + viewport / 2) active = i; });
  return active;
};
