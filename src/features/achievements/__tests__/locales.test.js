import { ACHIEVEMENT_STRINGS } from '../locales';
import { ACHIEVEMENTS, SLOTS, CATEGORY_SLOTS, GROUP_ORDER, isCategorySlot } from '../catalog';
import { t } from '../../../locales/i18n';
import { titleOf, lockedOf, earnedOf, groupOf } from '../copy';

const LANGS = ['tr', 'en', 'es', 'de'];
// Turkish puts the category name mid-sentence in lower case; the other
// languages use the proper name. copy.js passes both.
const vars = (text) => (text.match(/\{\{\w+\}\}/g) || []).map((v) => v.replace('categoryLower', 'category')).sort();

describe('achievement strings', () => {
  test('every language has the same keys and placeholders', () => {
    const keys = Object.keys(ACHIEVEMENT_STRINGS.tr).sort();
    LANGS.forEach((lang) => {
      expect(Object.keys(ACHIEVEMENT_STRINGS[lang]).sort()).toEqual(keys);
      keys.forEach((key) => {
        expect(ACHIEVEMENT_STRINGS[lang][key].trim()).not.toBe('');
        expect(vars(ACHIEVEMENT_STRINGS[lang][key])).toEqual(vars(ACHIEVEMENT_STRINGS.tr[key]));
      });
    });
  });

  test('every standalone slot and category has its copy in every language', () => {
    LANGS.forEach((lang) => {
      const strings = ACHIEVEMENT_STRINGS[lang];
      SLOTS.filter((slot) => !isCategorySlot(slot)).forEach((slot) => {
        ['title', 'locked', 'earned'].forEach((kind) => expect(strings[`ach.${kind}.${slot}`]).toBeTruthy());
      });
      CATEGORY_SLOTS.forEach((slot) => expect(strings[`ach.cat.${slot}`]).toBeTruthy());
      GROUP_ORDER.forEach((group) => expect(groupOf(group, lang)).toBeTruthy());
    });
  });

  test('copy helpers resolve every definition without leaking keys', () => {
    LANGS.forEach((lang) => {
      ACHIEVEMENTS.forEach((def) => {
        [titleOf(def, lang), lockedOf(def, lang), earnedOf(def, lang)].forEach((text) => {
          expect(text).toBeTruthy();
          expect(text).not.toMatch(/ach\.|\{\{/);
        });
      });
    });
  });

  test('strings are merged into the app dictionary', () => {
    expect(t('ach.seeAllLong', 'tr')).toBe(ACHIEVEMENT_STRINGS.tr['ach.seeAllLong']);
    expect(t('yolum.pickTitle', 'de')).toBe(ACHIEVEMENT_STRINGS.de['yolum.pickTitle']);
  });
});
