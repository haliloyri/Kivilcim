// Single source of truth for P1 story length targets, banned phrases and the
// per-language prompt settings (2026-10-29).
//
// Imported by:
//   scripts/p1/validate.mjs          (word ranges, banned phrases, hard limits)
//   scripts/p1/ai-tells.mjs          (Turkish colon limit)
//   scripts/p1/score-models.mjs      (model comparison report)
//   scripts/p1/check-docs.mjs        (doc/prompt drift guard)
//   batch/05-submit-stories.mjs      ({LEN_*} prompt placeholders)
//   batch/08-export-agent-inputs.mjs (same placeholders, same values)
//
// RULE: never copy these numbers into a prompt or a markdown doc by hand.
// Use the placeholders and let check-docs.mjs fail when a copy drifts.

export const LANGS = ['en', 'tr', 'es', 'de'];

// Reading time: ~200 wpm, 3–5 minutes. Turkish is agglutinative, so the same
// story needs ~15% fewer words.
export const TOTAL = {
  en: [600, 1000],
  tr: [480, 800],
  es: [650, 1070],
  de: [580, 960],
};

// p1v2 = reading-page redesign (2026-10-28): EXACTLY ONE lesson + ONE question.
// These are the targets every NEW story must hit.
export const RANGES = {
  en: { open: [40, 80], story: [340, 520], lessons: [95, 140], reflect: [15, 30], use: [70, 150], pocket: [4, 20] },
  tr: { open: [32, 64], story: [270, 415], lessons: [70, 100], reflect: [15, 30], use: [56, 120], pocket: [3, 20] },
  es: { open: [43, 86], story: [365, 555], lessons: [100, 150], reflect: [15, 30], use: [75, 160], pocket: [4, 20] },
  de: { open: [38, 77], story: [325, 500], lessons: [90, 135], reflect: [15, 30], use: [67, 144], pocket: [4, 20] },
};

// legacy = entries written before the redesign (2–3 lessons, bulleted reflect).
// Only the two sections the redesign changed are listed here; validate.mjs
// picks the matching set per file, so the existing catalogue keeps passing.
export const LEGACY_RANGES = {
  en: { lessons: [100, 180], reflect: [40, 90], pocket: [4, 22] },
  tr: { lessons: [80, 145], reflect: [32, 72], pocket: [3, 18] },
  es: { lessons: [107, 193], reflect: [43, 96], pocket: [4, 24] },
  de: { lessons: [96, 173], reflect: [38, 86], pocket: [4, 22] },
};

// Hard story limits (error). Deliberately wide: a short anecdote told
// faithfully beats padding.
export const STORY_HARD = {
  en: [280, 700],
  tr: [230, 560],
  es: [300, 740],
  de: [270, 680],
};

// The story must carry the entry; everything after it is short.
export const STORY_SHARE = 0.55;

// A lesson is 3–5 full sentences (principle, everyday example in one or two
// sentences, what it enables, and the limit when the brief has one).
export const LESSON_SENTENCES = [3, 5];

// Rhythm budget: every story paragraph needs one long and one short sentence.
// score-models.mjs measures it; the prompt states it as {VOICE_LONG}/{VOICE_SHORT}.
export const VOICE = { longMin: 18, shortMax: 8 };

// Turkish: at most two semicolons in the whole entry (see story-instructions).
export const SEMICOLON_MAX = 2;

// Turkish: at most two colons outside quotes. With em dashes capped, the colon
// reveal ("Savı şuydu: …") took their place.
export const COLON_MAX = 2;

// Phrases that make text read as machine-written or padded. Case-insensitive.
export const BANNED = {
  en: [
    'delve', 'tapestry', "in today's fast-paced world", 'in today’s fast-paced world', 'it is important to note',
    "it's important to note", 'it’s important to note', 'in conclusion', 'navigate the complexities', 'a testament to',
    'unlock the power', 'embark on a journey', 'let that sink in', 'game-changer', 'at the end of the day',
    'not a mechanical recipe', 'a single case does not prove',
  ],
  tr: [
    'günümüz dünyasında', 'unutmayın ki', 'unutmamak gerekir', 'sonuç olarak', 'mekanik bir reçete',
    'tek bir karakter özelliğiyle', 'tek bir kişilik özelliğiyle', 'kahramanı taklit etmek',
  ],
  es: ['en el mundo actual', 'en conclusión', 'es importante destacar', 'cabe destacar', 'sumergirnos'],
  de: ['in der heutigen schnelllebigen welt', 'zusammenfassend lässt sich sagen', 'es ist wichtig zu beachten', 'eintauchen'],
};

// Announcer-style transitions and story-internal bookkeeping. Warning only for
// legacy entries, error for p1v2 (the redesign moved examples into the lesson).
export const SOFT_BANNED = {
  en: ['here is the catch', "here's the catch", 'then something striking happened', 'what happened next surprised',
    // defensive hedges, explained quotes, rhythm tails (2026-12-13)
    'by one account', 'by his account', 'by her account', 'the figures are his', 'in a world where', "here's the thing", 'here is the thing', 'remember:', 'but the real question', 'the real question is', 'in other words', 'he means', 'she means', 'again and again', 'step by step'],
  tr: ['başka bir deyişle', 'tekrar tekrar', 'adım adım'],
  es: ['en otras palabras', 'una y otra vez', 'paso a paso'],
  de: ['mit anderen worten', 'schritt für schritt'],
};

// Talking about the writing instead of telling the story ("let's look at an
// example", "this example is not from the book"). In p1v2 this is an error in
// [[story]]: illustrations belong in the lesson.
export const META_IN_STORY = {
  en: ["let's look at an example", 'let us look at an example', 'this example is not from the book', 'for example, imagine'],
  tr: ['bir örnekle görelim', 'bir örneğe bakalım', 'bu örnek kitapta geçmez', 'örneğin şunu düşünün'],
  es: ['veamos un ejemplo', 'este ejemplo no aparece en el libro'],
  de: ['sehen wir uns ein beispiel an', 'dieses beispiel steht nicht im buch'],
};

// Prompt-facing settings. `len` strings are what {LEN_*} placeholders expand to.
export const LEN = ([min, max]) => `${min}–${max}`;

export const LANG_CONFIG = Object.fromEntries(LANGS.map((lang) => {
  const address = { en: '"you"', tr: '"siz"', es: '"tú"', de: '"du"' }[lang];
  const name = {
    en: 'English',
    tr: 'Turkish',
    es: 'Spanish (neutral, avoid regional slang)',
    de: 'German',
  }[lang];
  return [lang, {
    name,
    address,
    banned: BANNED[lang],
    voice: { long: VOICE.longMin, short: VOICE.shortMax },
    len: {
      open: LEN(RANGES[lang].open),
      story: LEN(RANGES[lang].story),
      lessons: LEN(RANGES[lang].lessons),
      reflect: LEN(RANGES[lang].reflect),
      use: LEN(RANGES[lang].use),
      total: LEN(TOTAL[lang]),
    },
  }];
}));

// ── Skill writing line (2026-12-13): .claude/skills/hikaye-* ────────────────
// Read by validate.mjs (strict mode), validate-brief.mjs, print-lang.mjs and
// check-docs.mjs. The skills never repeat these values; writers get them from
// `node scripts/p1/print-lang.mjs <lang>`.

// A use card's line to say: at most this many words.
export const USE_CARD_MAX_WORDS = 35;

// Conversation variants: word ranges, same in every language.
export const VARIANT_WORDS = { thirty_sec: [50, 90], key_contrast: [2, 4] };

// Where the ##highlight## may sit, as a share of [[story]] words.
export const HIGHLIGHT_POS = [0.35, 0.75];

// Where the mid-story hook paragraph ends, as a share of [[story]] words.
export const MID_HOOK_POS = [0.40, 0.60];

// Opening moves. A brief assigns one per language; all four must differ.
export const OPENING_MOVES = ['object', 'action', 'number', 'place', 'quote', 'oddfact'];

export const KINDS = ['anecdote', 'concept'];

// One profile file per entry: .claude/skills/hikaye-yaz/references/kat-<slug>.md
export const CATEGORY_PROFILES = [
  'psikoloji', 'is-finans', 'gelisim-verimlilik', 'liderlik',
  'bilim-saglik', 'felsefe', 'toplum-tarih', 'iletisim',
];

// Brief gate: below these counts the story is not written and the title is
// marked "ikinci kaynak gerek".
export const BRIEF_MIN = {
  anecdote: { facts: 6, scene_details: 2 },
  concept: { facts: 4, scene_details: 1 },
};

// The lesson's first sentence states the principle. It must not open like an
// example. Lowercase prefixes, matched at the start of the sentence.
export const LESSON_EXAMPLE_OPENERS = {
  en: ['for example', 'for instance', 'imagine', 'picture', 'think of', 'suppose', 'take a', 'say you'],
  tr: ['örneğin', 'mesela', 'söz gelimi', 'diyelim ki', 'düşünün'],
  es: ['por ejemplo', 'imagina', 'piensa en', 'supón', 'pongamos'],
  de: ['zum beispiel', 'stell dir vor', 'angenommen', 'nehmen wir', 'denk an'],
};

// ── Template breakers for the lesson and the question (2026-12-13) ──────────
// Five pilot stories came back with the same lesson skeleton ("A <role> does…",
// "Once you notice…, you can…") and the same question stem. Strict mode
// rejects these; check-group.mjs catches what repeats across one group.

// A lesson sentence longer than this reads as a lecture.
export const LESSON_SENTENCE_MAX_WORDS = { en: 28, es: 30, tr: 22, de: 26 };

// The lesson's example sentence must not open with a bare "a <role>" subject.
export const LESSON_EXAMPLE_SUBJECT_OPENERS = {
  en: ['a ', 'an ', 'someone ', 'somebody '],
  es: ['un ', 'una ', 'alguien '],
  tr: ['bir ', 'birisi ', 'biri '],
  de: ['ein ', 'eine ', 'jemand '],
};

// Coaching frames that turn every lesson into the same sentence. Lowercase.
export const LESSON_TEMPLATE_PHRASES = {
  en: ['once you notice', 'once you see', 'the way the ', 'so when a ', 'as information', 'allowed to feel', 'hold space', 'the mistake is', 'as he did', 'as she did', 'as they did'],
  es: ['una vez que notas', 'una vez que lo notas', 'cuando lo notas', 'tal como hizo', 'como información', 'tienes permiso', 'el error está en', 'el error es'],
  tr: ['bunu fark ettiğinizde', 'fark ettiğiniz anda', 'tıpkı onun yaptığı gibi', 'bir bilgi olarak', 'hissetmenize izin', 'asıl hata'],
  de: ['sobald du das bemerkst', 'sobald du merkst', 'so wie der ', 'als information', 'du darfst fühlen', 'der fehler liegt', 'der fehler ist'],
};

// Question stems every model reaches for first. Matched at the start.
export const REFLECT_STEMS = {
  en: ['the last time', 'in the last', 'think of the last', 'when was the last time'],
  es: ['la última vez', 'en la última', 'piensa en la última', 'cuándo fue la última vez'],
  tr: ['en son ne zaman', 'son seferinde', 'geçen sefer'],
  de: ['wann hast du zuletzt', 'beim letzten mal', 'als du das letzte mal'],
};

// The lesson's example is a tactile everyday moment, never a generic office
// scene. Checked in the example's first sentence. Lowercase substrings.
export const LESSON_OFFICE_WORDS = {
  en: ['colleague', 'coworker', 'co-worker', 'manager', 'boss', 'team lead', 'project lead', 'meeting', 'report', 'launch', 'deadline', 'office', 'check-in', 'client', 'presentation', 'stakeholder', 'at work'],
  es: ['colega', 'compañero de trabajo', 'jefe', 'jefa', 'gerente', 'reunión', 'informe', 'lanzamiento', 'fecha de entrega', 'oficina', 'cliente', 'presentación', 'en el trabajo'],
  tr: ['iş arkadaşı', 'meslektaş', 'yönetici', 'müdür', 'patron', 'toplantı', 'rapor', 'lansman', 'teslim tarihi', 'ofis', 'müşteri', 'sunum', 'iş yerinde'],
  de: ['kollege', 'kollegin', 'chef', 'vorgesetzte', 'teamleiter', 'meeting', 'besprechung', 'bericht', 'launch', 'deadline', 'büro', 'kunde', 'präsentation', 'bei der arbeit'],
};

// Phrases a reflection question must not contain, anywhere in it.
export const REFLECT_BANNED = {
  en: ['the one thing', 'what is the one', 'what was the one', "what's the one"],
  es: ['la única cosa', 'cuál es la única'],
  tr: ['tek şey ne', 'o tek şey'],
  de: ['die eine sache', 'das eine ding'],
};
