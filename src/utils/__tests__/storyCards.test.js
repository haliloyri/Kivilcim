import { buildStoryCards, CARD_CHAR_LIMIT, getActiveCard, getSnapOffsets } from '../storyCards';
import { parseStoryMarkup } from '../storyMarkup';

const p = (letter, length) => letter.repeat(length);
const cardsOf = (body) => buildStoryCards(parseStoryMarkup(body).segments);

const FULL = `[[open]]
Açılış.

[[story]]
${p('a', 200)}

${p('b', 200)}

##Vurgu##

${p('c', 100)}

[[lessons]]
$$**Başlık.** Ders.$$

[[reflect]]
&&Soru?&&

[[use]]
%%context:self | Durum :: "Söz"%%

[[pocket]]
@@Cep.@@`;

describe('buildStoryCards', () => {
  it('orders cards as open, story, lesson, apply', () => {
    expect(cardsOf(FULL).map((card) => card.kind)).toEqual(['open', 'story', 'story', 'lesson', 'apply']);
  });

  it('stacks reflect, use and pocket on one apply card', () => {
    const apply = cardsOf(FULL).find((card) => card.kind === 'apply');
    expect([...new Set(apply.segments.map((s) => s.section))]).toEqual(['reflect', 'use', 'pocket']);
  });

  it('keeps every block once and in the original order', () => {
    const { segments } = parseStoryMarkup(FULL);
    expect(cardsOf(FULL).flatMap((card) => card.segments)).toEqual(segments);
  });

  it('starts a new card before the text passes the limit', () => {
    const story = cardsOf(FULL).filter((card) => card.kind === 'story');
    const lengths = story.map((card) => card.segments.reduce((sum, s) => sum + s.content.length, 0));
    expect(lengths).toEqual([405, 100]);
    lengths.forEach((length) => expect(length).toBeLessThanOrEqual(CARD_CHAR_LIMIT));
  });

  it('gives an overlong paragraph its own card and adds no empty card', () => {
    const cards = cardsOf(`[[story]]\n${p('a', 900)}\n\n${p('b', 50)}`);
    expect(cards.map((card) => card.segments.filter((s) => s.type === 'text').length)).toEqual([1, 1]);
  });

  it('spreads several lessons over separate cards', () => {
    const lesson = `$$**Başlık.** ${p('d', 400)}$$`;
    const cards = cardsOf(`[[lessons]]\n${lesson}\n\n${lesson}\n\n${lesson}`);
    expect(cards.map((card) => card.kind)).toEqual(['lesson', 'lesson', 'lesson']);
    expect(cards.every((card) => card.segments.filter((s) => s.type === 'lesson').length === 1)).toBe(true);
  });

  const LAYERED = `[[lessons]]
$$**Başlık.** Ders.$$

[[reflect]]
**Günlük hayat**
- Bir?
- İki?

**Dönüş**
- Üç?

&&Son soru?&&

[[use]]
%%context:self | Durum :: "Söz"%%`;

  it('gives labelled question layers a card of their own, before the closing card', () => {
    const cards = cardsOf(LAYERED);
    expect(cards.map((card) => card.kind)).toEqual(['lesson', 'questions', 'apply']);
    expect(cards[1].segments.map((s) => s.type)).toEqual(['section', 'text', 'bullet', 'bullet', 'text', 'bullet']);
    expect(cards[2].segments.map((s) => s.type)).toEqual(['reflection', 'section', 'usecase']);
    expect(cards.flatMap((card) => card.segments)).toEqual(parseStoryMarkup(LAYERED).segments);
  });

  it('keeps unlabelled reflect bullets on the apply card', () => {
    const cards = cardsOf('[[reflect]]\n- Bir?\n- İki?\n\n&&Son soru?&&');
    expect(cards.map((card) => card.kind)).toEqual(['apply']);
  });

  it('adds no questions card for a label with no question under it', () => {
    const cards = cardsOf('[[reflect]]\n**Kendinize sorun**\n\n&&Son soru?&&');
    expect(cards.map((card) => card.kind)).toEqual(['apply']);
  });

  it('works without an opening section and with no segments', () => {
    expect(cardsOf('[[story]]\nBir.').map((card) => card.kind)).toEqual(['story']);
    expect(buildStoryCards([])).toEqual([]);
  });
});

describe('getSnapOffsets', () => {
  it('stops once per card that fits the viewport', () => {
    const { starts, stops } = getSnapOffsets([{ y: 16, height: 468 }, { y: 500, height: 468 }], 500);
    expect(starts).toEqual([0, 484]);
    expect(stops).toEqual([0, 484]);
  });

  it('lets a card taller than the viewport rest midway and at its end', () => {
    const { starts, stops } = getSnapOffsets([{ y: 16, height: 700 }, { y: 732, height: 468 }], 500);
    expect(starts).toEqual([0, 716]);
    expect(stops).toContain(232); // bottom edge of the tall card in view
    expect(stops.filter((s) => s > 0 && s < 232).length).toBeGreaterThan(1);
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
  });
});

describe('getActiveCard', () => {
  it('switches when the next card reaches the middle of the viewport', () => {
    expect(getActiveCard([0, 484], 0, 500)).toBe(0);
    expect(getActiveCard([0, 484], 233, 500)).toBe(0);
    expect(getActiveCard([0, 484], 234, 500)).toBe(1);
    expect(getActiveCard([], 0, 500)).toBe(0);
  });
});
