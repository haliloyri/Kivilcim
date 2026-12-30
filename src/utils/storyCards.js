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

// A line of [[reflect]] that is bold from end to end names a layer of questions.
export const isLayerLabel = (seg) => (
  seg.section === 'reflect' && seg.type === 'text' && /^\*\*[^*]+\*\*$/.test(seg.content)
);

const textLength = (seg) => (
  seg.type === 'contrast' ? seg.before.length + seg.after.length : String(seg.content || '').length
);

/**
 * @param {object[]} segments from parseStoryMarkup(...).segments (format 'p1')
 * @returns {{kind: 'open'|'story'|'lesson'|'questions'|'apply', segments: object[]}[]}
 *   'questions' holds the labelled layers of [[reflect]]; its closing &&question&&
 *   stays on the 'apply' card.
 */
export const buildStoryCards = (segments) => {
  const cards = [];
  let length = 0;
  // Layered only when a label has a question under it, so no card is left empty.
  const layered = segments.some((seg, i) => isLayerLabel(seg) && segments[i + 1]?.type === 'bullet');
  segments.forEach((seg) => {
    const kind = layered && seg.section === 'reflect' && seg.type !== 'reflection'
      ? 'questions'
      : KIND_BY_SECTION[seg.section] || 'open';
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
