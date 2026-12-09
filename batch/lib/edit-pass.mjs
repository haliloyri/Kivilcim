// Pure helpers for the edit pass (09-submit-edits.mjs, 10-fetch-edits.mjs).
// The edit pass fixes machine-writing tells in an existing story; it does not
// rewrite the story from a brief.
import { scanAiTells, FACT_RULES } from '../../scripts/p1/ai-tells.mjs';
import { validateP1 } from '../../scripts/p1/validate.mjs';

/** The rules under "## Keep the prose human" in story-instructions.md, so the
 *  editor and the writer can never be told different things. */
export const humanRulesFrom = (instructions) => {
  const m = /(?:^|\n)## Keep the prose human[^\n]*\n([\s\S]*?)(?=\n## |$)/.exec(instructions);
  if (!m) throw new Error('story-instructions.md has no "## Keep the prose human" section');
  return m[1].trim();
};

export const buildSystem = (template, { langName, humanRules }) => {
  const out = template.replaceAll('{LANG_NAME}', langName).replaceAll('{HUMAN_RULES}', humanRules);
  const leftover = [...new Set(out.match(/\{[A-Z_]+\}/g) || [])];
  if (leftover.length) throw new Error(`edit prompt has unfilled placeholders: ${leftover.join(', ')}`);
  return out;
};

export const buildUserMessage = (findings, story) => [
  'Scanner findings for this story:',
  ...(findings.length ? findings.map((f) => `- ${f}`) : ['- none']),
  '',
  'Story:',
  '```story',
  story.trim(),
  '```',
].join('\n');

/** The edited story from a model reply, or null when the reply has no story fence. */
export const parseEdit = (reply) => {
  const m = /```story\s*([\s\S]*?)```/.exec(reply || '');
  return m ? m[1].trim() : null;
};

/** n items spread over the whole list, so a pilot sees mild cases as well as the worst. */
export const sampleEvenly = (list, n) => (list.length <= n
  ? [...list]
  : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

/** Fidelity guard: digits the edit dropped or introduced. Numbers written as
 *  words are not seen. Returns null when the two texts carry the same numbers. */
export const numbersChanged = (before, after) => {
  const tally = (s) => (s.match(/\d+(?:[.,]\d+)*/g) || []).reduce((m, n) => m.set(n, (m.get(n) || 0) + 1), new Map());
  const a = tally(before);
  const b = tally(after);
  const minus = (x, y) => [...x].flatMap(([n, c]) => Array(Math.max(0, c - (y.get(n) || 0))).fill(n));
  const missing = minus(a, b);
  const added = minus(b, a);
  return missing.length || added.length ? { missing, added } : null;
};

const sentences = (s) => s.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+/).filter(Boolean);

/** Share of the edited story's sentences that are not in the original, 0–1. */
export const changedShare = (before, after) => {
  const old = new Set(sentences(before));
  const now = sentences(after);
  return now.length ? now.filter((s) => !old.has(s)).length / now.length : 0;
};

/** The scanner's warnings for a story, without its one-line score summary. */
export const tellFindings = (text, lang) => scanAiTells(text, lang).warnings.filter((w) => !w.startsWith('AI-tell score'));

const wordCount = (s) => s.split(/\s+/).filter(Boolean).length;

/** Before/after numbers for one edited story: what the review table prints. */
export const compareEdit = (before, after, lang) => {
  const oldErrors = new Set(validateP1(before, lang).errors);
  return {
    scoreBefore: scanAiTells(before, lang).per100,
    scoreAfter: scanAiTells(after, lang).per100,
    tellsBefore: tellFindings(before, lang).length,
    tellsAfter: tellFindings(after, lang).length,
    newErrors: validateP1(after, lang).errors.filter((e) => !oldErrors.has(e)),
    wordsBefore: wordCount(before),
    wordsAfter: wordCount(after),
    changed: changedShare(before, after),
    numbers: numbersChanged(before, after),
  };
};

/** The findings an editor can act on: prose tells only. A finding about a
 *  share, a motive or a reception claim is a fact question; sending it would
 *  invite the editor to delete the number. */
export const editorFindings = (text, lang) => tellFindings(text, lang).filter((f) => !FACT_RULES.has(f.split(':')[0]));
