import { t } from '../../locales/i18n';
import { isCategorySlot } from './catalog';

// Copy for one achievement in the reader's language. Category medals are
// always named together with their category.

const categoryVars = (def, lang) => ({
  category: t(`ach.cat.${def.slot}`, lang),
  categoryLower: t(`ach.catLower.${def.slot}`, lang),
});

export const titleOf = (def, lang) => {
  if (!def) return '';
  if (!isCategorySlot(def.slot)) return t(`ach.title.${def.id}`, lang);
  return def.level === 0 ? t('ach.catFirst', lang, categoryVars(def, lang)) : t(`ach.catLevel.${def.level}`, lang);
};

/** Title with its category, for lists where the category is not shown separately. */
export const fullTitleOf = (def, lang) => (def && isCategorySlot(def.slot) && def.level > 0
  ? `${t(`ach.cat.${def.slot}`, lang)} · ${titleOf(def, lang)}`
  : titleOf(def, lang));

export const lockedOf = (def, lang) => {
  if (!isCategorySlot(def.slot)) return t(`ach.locked.${def.id}`, lang);
  return t(def.level === 0 ? 'ach.catLockedFirst' : 'ach.catLocked', lang, { ...categoryVars(def, lang), count: def.target });
};

export const earnedOf = (def, lang) => {
  if (!isCategorySlot(def.slot)) return t(`ach.earned.${def.id}`, lang);
  return t(def.level === 0 ? 'ach.catEarnedFirst' : 'ach.catEarned', lang, { ...categoryVars(def, lang), count: def.target });
};

export const groupOf = (def, lang) => t(`ach.group.${def.group}`, lang);
export const metalOf = (def, lang) => t(`ach.metal.${def.metal}`, lang);
export const categoryOf = (def, lang) => (isCategorySlot(def.slot) ? t(`ach.cat.${def.slot}`, lang) : null);

/** Small line above the title: category and metal for category medals, otherwise the group. */
export const eyebrowOf = (def, lang) => (isCategorySlot(def.slot)
  ? `${categoryOf(def, lang)} · ${metalOf(def, lang)}`
  : groupOf(def, lang));

export const progressLabel = (def, current, lang) => t(`ach.progress.${def.metric}`, lang, {
  current, target: def.target, ...(isCategorySlot(def.slot) ? categoryVars(def, lang) : {}),
});

export const remainingLabel = (def, current, lang) => {
  const count = Math.max(0, def.target - current);
  return t(count === 1 ? `ach.remainOne.${def.metric}` : `ach.remain.${def.metric}`, lang, {
    count, ...(isCategorySlot(def.slot) ? categoryVars(def, lang) : {}),
  });
};

export const kickerOf = (def, lang) => {
  if (def.group === 'legendary') return t('ach.kickerSpecial', lang);
  if (isCategorySlot(def.slot)) return t('ach.kickerCategory', lang, { category: categoryOf(def, lang), metal: metalOf(def, lang) });
  return t('ach.kickerMilestone', lang);
};

const LOCALES = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', de: 'de-DE' };

/** "Bugün", "Dün" or a local date. Null when the award has no recorded date. */
export const dayLabel = (iso, lang, now = new Date()) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const startOf = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / 86400000);
  if (days === 0) return t('ach.today', lang);
  if (days === 1) return t('ach.yesterday', lang);
  try {
    return date.toLocaleDateString(LOCALES[lang] || lang, {
      day: 'numeric', month: 'long', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    });
  } catch (_) {
    return date.toISOString().slice(0, 10);
  }
};
