import { isPublishedByYear } from '../publishYear';

describe('isPublishedByYear', () => {
  it.each(['49', '65', '180', '-500', 'c. 375 BCE', '2018', 2018, '2018-01-01', '2026', '', null])('shows %p', (value) => {
    expect(isPublishedByYear(value, 2026)).toBe(true);
  });

  it.each(['2027', 2027, '2027-01-01'])('hides future %p', (value) => {
    expect(isPublishedByYear(value, 2026)).toBe(false);
  });
});
