// content/agenda-paths.json biçim denetimi.
// CommonJS: hem Jest testi hem import-agenda-paths.mjs (default import) kullanır.
const LANGS = ['tr', 'en', 'es', 'de'];
const MIN_STORIES = 5;
const MAX_STORIES = 7;
const MONTH_RE = /^\d{4}-\d{2}$/;

function validateAgendaPathsFile(data, { knownStoryIds }) {
  const errors = [];
  const paths = data && Array.isArray(data.paths) ? data.paths : null;
  if (!paths) return ['paths dizisi eksik'];

  const seenIds = new Set();
  const seenMonths = new Set();
  paths.forEach((p, i) => {
    const label = p && p.id ? p.id : `#${i}`;
    if (!p || typeof p.id !== 'string' || !p.id) { errors.push(`${label}: id eksik`); return; }
    if (seenIds.has(p.id)) { errors.push(`${label}: id yineleniyor`); return; }
    seenIds.add(p.id);

    if (typeof p.publishMonth !== 'string' || !MONTH_RE.test(p.publishMonth)) {
      errors.push(`${label}: publishMonth YYYY-MM olmalı`);
    } else if (seenMonths.has(p.publishMonth)) {
      errors.push(`${label}: ${p.publishMonth} ayında başka yol var`);
    } else {
      seenMonths.add(p.publishMonth);
    }

    const ids = Array.isArray(p.storyIds) ? p.storyIds : [];
    if (ids.length < MIN_STORIES || ids.length > MAX_STORIES) {
      errors.push(`${label}: ${MIN_STORIES}-${MAX_STORIES} hikâye gerekli, ${ids.length} var`);
    }
    if (new Set(ids).size !== ids.length) errors.push(`${label}: hikâye yineleniyor`);
    const unknown = ids.filter((id) => !Number.isInteger(id) || !knownStoryIds.has(id));
    if (unknown.length) errors.push(`${label}: bilinmeyen hikâye ${unknown.join(', ')}`);

    for (const lang of LANGS) {
      const t = p.translations && p.translations[lang];
      if (!t) { errors.push(`${label}: ${lang} dili eksik`); continue; }
      if (!t.title || !t.idea) errors.push(`${label}: ${lang} title/idea boş`);
    }
  });
  return errors;
}

module.exports = { validateAgendaPathsFile, LANGS };
