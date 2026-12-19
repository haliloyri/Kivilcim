#!/usr/bin/env node
// Print every number and phrase list a writer needs for ONE language, straight
// from lang-config.mjs, so no skill or prompt has to copy them.
//   node scripts/p1/print-lang.mjs <en|tr|es|de>
import {
  LEN, LANGS, LANG_CONFIG, RANGES, TOTAL, STORY_HARD, STORY_SHARE, LESSON_SENTENCES,
  SEMICOLON_MAX, COLON_MAX, SOFT_BANNED, META_IN_STORY, USE_CARD_MAX_WORDS,
  HIGHLIGHT_POS, MID_HOOK_POS, LESSON_EXAMPLE_OPENERS, VARIANT_WORDS,
  LESSON_SENTENCE_MAX_WORDS, LESSON_EXAMPLE_SUBJECT_OPENERS, LESSON_TEMPLATE_PHRASES, REFLECT_STEMS, LESSON_OFFICE_WORDS, REFLECT_BANNED,
} from './lang-config.mjs';
import { WARN_RULES } from './ai-tells.mjs';

const lang = process.argv[2];
if (!LANGS.includes(lang)) { console.error(`usage: node scripts/p1/print-lang.mjs <${LANGS.join('|')}>`); process.exit(2); }
const c = LANG_CONFIG[lang];
const pct = ([a, b]) => `${Math.round(a * 100)}–${Math.round(b * 100)}%`;
console.log(JSON.stringify({
  lang,
  language: c.name,
  address_form: c.address,
  words: { ...c.len, pocket: `${RANGES[lang].pocket[0]}–${RANGES[lang].pocket[1]}`, total: `${TOTAL[lang][0]}–${TOTAL[lang][1]}` },
  story_hard_limits: `${STORY_HARD[lang][0]}–${STORY_HARD[lang][1]}`,
  story_min_share_of_entry: `${Math.round(STORY_SHARE * 100)}%`,
  lesson_sentences: `${LESSON_SENTENCES[0]}–${LESSON_SENTENCES[1]}`,
  voice: { long_sentence_min_words: c.voice.long, short_sentence_max_words: c.voice.short },
  use_card_line_max_words: USE_CARD_MAX_WORDS,
  variant_words: { thirty_sec: LEN(VARIANT_WORDS.thirty_sec), key_contrast: LEN(VARIANT_WORDS.key_contrast) },
  highlight_position_in_story: pct(HIGHLIGHT_POS),
  mid_hook_position_in_story: pct(MID_HOOK_POS),
  ...(lang === 'tr' ? { semicolon_max: SEMICOLON_MAX, colon_max: COLON_MAX } : {}),
  banned_phrases: c.banned,
  announcer_phrases: SOFT_BANNED[lang],
  never_in_story: META_IN_STORY[lang],
  lesson_must_not_open_with: LESSON_EXAMPLE_OPENERS[lang],
  lesson_sentence_max_words: LESSON_SENTENCE_MAX_WORDS[lang],
  lesson_example_must_not_open_with: LESSON_EXAMPLE_SUBJECT_OPENERS[lang],
  lesson_template_phrases: LESSON_TEMPLATE_PHRASES[lang],
  lesson_office_words: LESSON_OFFICE_WORDS[lang],
  reflect_must_not_open_with: REFLECT_STEMS[lang],
  reflect_banned_phrases: REFLECT_BANNED[lang],
  // Regex sources the scanner flags (ai-tells.mjs). Avoid the phrase and its flavour.
  ai_tell_patterns: Object.fromEntries((WARN_RULES[lang] || []).map(([label, , pats]) => [label, pats])),
}, null, 2));
