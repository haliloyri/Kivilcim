jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ isDark: false }) }));

import React from 'react';
import { Image } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import StoryCover from '../StoryCover';
import { CATEGORY_COVERS } from '../../../constants/categoryCovers';

let tree;
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
});

const mount = (props = {}) => {
  act(() => {
    tree = TestRenderer.create(
      <StoryCover story={{ story_id: '10', parent_cat: 'Psikoloji' }} width={180} height={90} {...props} />
    );
  });
};
const image = () => tree.root.findAllByType(Image)[0];
const fail = () => act(() => image().props.onError());

describe('StoryCover', () => {
  it('shows the category cover for a story without its own image', () => {
    mount();
    expect(image().props.source).toBe(CATEGORY_COVERS.psychology.source);
  });

  it('shows the general cover when the category is unknown', () => {
    mount({ story: { story_id: '10', parent_cat: 'Bilinmeyen' } });
    expect(image().props.source).toBe(CATEGORY_COVERS.general.source);
  });

  it.each([
    [82, 84, '1456-1x1.webp'],
    [62, 46, '1456-4x3.webp'],
    [170, 84, '1456-16x9.webp'],
    [undefined, 150, '1456-16x9.webp'],
  ])('shows the story image cropped for a %s x %s box', (width, height, file) => {
    mount({ story: { story_id: '1456', parent_cat: 'Growth' }, width, height });
    expect(image().props.source.uri).toContain(file);
  });

  it('moves to the category cover, then the general cover, then the plain surface on errors', () => {
    mount({ story: { story_id: '1456', parent_cat: 'Psikoloji' } });
    expect(image().props.source.uri).toContain('1456');
    fail();
    expect(image().props.source).toBe(CATEGORY_COVERS.psychology.source);
    fail();
    expect(image().props.source).toBe(CATEGORY_COVERS.general.source);
    fail();
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
  });

  it('shows the book cover for a story without its own image, then the category cover on error', () => {
    mount({ story: { story_id: '10', book_no: 381, parent_cat: 'Psikoloji' }, width: 72, height: 72 });
    expect(image().props.source.uri).toBe('https://img.alborapp.com/books/381/381-1x1.webp');
    fail();
    expect(image().props.source).toBe(CATEGORY_COVERS.psychology.source);
  });

  it('prefers the story image over the book cover', () => {
    mount({ story: { story_id: '1456', book_no: 381, parent_cat: 'Psikoloji' } });
    expect(image().props.source.uri).toContain('/stories/1456/');
  });

  it('starts again from the first source for a new story and ignores a late error from the old one', () => {
    mount({ story: { story_id: '1456', parent_cat: 'Psikoloji' } });
    const staleError = image().props.onError;
    fail();
    act(() => tree.update(
      <StoryCover story={{ story_id: '1463', parent_cat: 'Psikoloji' }} width={180} height={90} />
    ));
    expect(image().props.source.uri).toContain('1463');
    act(() => staleError());
    expect(image().props.source.uri).toContain('1463');
  });
});
