import { storyCaseFields } from '../storyCaseFields';

describe('storyCaseFields', () => {
  it('parses a case story row', () => {
    expect(storyCaseFields({
      is_case: 1,
      brand_tags: '["netflix","blockbuster"]',
      sources: '["https://a.example","https://b.example"]',
    })).toEqual({
      is_case: true,
      brand_tags: ['netflix', 'blockbuster'],
      sources: ['https://a.example', 'https://b.example'],
    });
  });

  it('treats a book story row as not a case', () => {
    expect(storyCaseFields({ is_case: 0, brand_tags: null, sources: null })).toEqual({
      is_case: false,
      brand_tags: [],
      sources: [],
    });
  });

  it('survives a DB without the columns', () => {
    expect(storyCaseFields({})).toEqual({ is_case: false, brand_tags: [], sources: [] });
  });

  it('returns empty lists for broken or non-list JSON', () => {
    expect(storyCaseFields({ is_case: 1, brand_tags: '{bad', sources: '"x"' })).toEqual({
      is_case: true,
      brand_tags: [],
      sources: [],
    });
  });
});
