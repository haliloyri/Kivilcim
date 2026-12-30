import {
  DEFAULT_STORY_COLLECTIONS,
  getStoryCollectionId,
  splitStoryCollections,
  withLaterStoryCollections,
} from '../storyCollections';

describe('story collections', () => {
  it('maps case-story versions to the vaka collection', () => {
    expect(getStoryCollectionId('VAKA1')).toBe('vaka');
    expect(getStoryCollectionId('vaka2')).toBe('vaka');
    expect(getStoryCollectionId('SON55')).toBe('son55');
  });

  it('gives Argon and Opus55-3 their own collections', () => {
    expect(getStoryCollectionId('Argon')).toBe('argon');
    expect(getStoryCollectionId('Opus55-3')).toBe('opus55_3');
  });

  it('gives Opus56 its own collection', () => {
    expect(getStoryCollectionId('Opus56')).toBe('opus56');
  });

  it('gives Helium its own collection', () => {
    expect(getStoryCollectionId('Helium')).toBe('helium');
  });

  it('leaves a version with no collection unfiltered', () => {
    expect(getStoryCollectionId('X9')).toBeNull();
  });

  it('splits a saved Klasik Ek choice into Argon and Opus55-3', () => {
    expect(splitStoryCollections(['new', 'son55'])).toEqual(['argon', 'opus55_3', 'son55']);
  });

  it('switches vaka on by default for new installs', () => {
    expect(DEFAULT_STORY_COLLECTIONS).toContain('vaka');
  });

  it('adds vaka once to a saved choice that predates it', () => {
    expect(withLaterStoryCollections(['argon', 'son55'], undefined)).toEqual(['argon', 'son55', 'vaka', 'opus56', 'helium']);
  });

  it('keeps vaka off once the choice has already been offered it', () => {
    expect(withLaterStoryCollections(['argon', 'son55'], ['argon', 'son55', 'vaka', 'opus56', 'helium'])).toEqual(['argon', 'son55']);
  });

  it('adds opus56 and helium to a choice that already settled vaka', () => {
    expect(withLaterStoryCollections(['son55'], ['argon', 'son55', 'vaka'])).toEqual(['son55', 'opus56', 'helium']);
  });
});
