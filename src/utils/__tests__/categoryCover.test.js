import { getCategoryCover, getCategoryCoverColor, getCategoryCoverId } from '../categoryImages';
import { CATEGORY_COVERS, coverPlan } from '../../constants/categoryCovers';

// WCAG relative luminance + 0.05, as in AlborUX 2 · check.cjs.
const lum = (hex) => {
  const rgb = hex.slice(1).match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.05 + rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
};

describe('category covers', () => {
  it('has eleven categories whose label colours read on the page (4.5:1)', () => {
    expect(Object.keys(CATEGORY_COVERS)).toHaveLength(11);
    for (const row of Object.values(CATEGORY_COVERS)) {
      expect(row.source).toBeTruthy();
      for (const [color, page] of [[row.light, '#FFF9EF'], [row.dark, '#101E30']]) {
        const ratio = lum(color) / lum(page);
        expect(Math.max(ratio, 1 / ratio)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('gives every story of a category the same single cover', () => {
    expect(getCategoryCover('Finance', 1001)).toBe(getCategoryCover('Finance', 2002));
    expect(getCategoryCover('Finans')).toBe(CATEGORY_COVERS.finance.source);
  });

  it('maps localized names and sub-categories through the existing aliases', () => {
    expect(getCategoryCoverId('Finans')).toBe('finance');
    expect(getCategoryCoverId('Psikoloji')).toBe('psychology');
    expect(getCategoryCoverId('Tarih')).toBe('history');
    expect(getCategoryCoverId('Kariyer')).toBe('finance');
  });

  it('falls back to the general cover for an unknown or missing category', () => {
    expect(getCategoryCoverId('Bilinmeyen')).toBe('general');
    expect(getCategoryCoverId(undefined)).toBe('general');
    expect(getCategoryCover('toString')).toBe(CATEGORY_COVERS.general.source);
  });

  it('uses the light or dark label colour by theme', () => {
    expect(getCategoryCoverColor('Psikoloji', false)).toBe('#704191');
    expect(getCategoryCoverColor('Psikoloji', true)).toBe('#DAB9FF');
  });
});

describe('coverPlan', () => {
  it('lists the story image, then the category cover, then the general cover', () => {
    expect(coverPlan({ storyUri: ' x ', categoryId: 'psychology' }).sources).toEqual([
      { uri: 'x' },
      CATEGORY_COVERS.psychology.source,
      CATEGORY_COVERS.general.source,
    ]);
  });

  it('lists the general cover once for an unknown category without a story image', () => {
    const plan = coverPlan({ categoryId: 'missing' });
    expect(plan.key).toBe('general');
    expect(plan.sources).toEqual([CATEGORY_COVERS.general.source]);
  });
});
