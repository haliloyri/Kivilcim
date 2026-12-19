import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ShareCardCanvas, fitShareCardText, getShareCardArtReserve } from '../ShareCardCanvas';
import { ShareCardArtBackground, ShareCardArtTop, ShareCardArtBottom } from '../ShareCardArt';

jest.mock('../../constants/logos', () => ({ SHARE_CARD_ICON: { uri: 'icon' } }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const PLAIN = { bg: ['#14120E', '#211C14'], text: '#F2EAD8', accent: '#E5C27A', sub: '#A6977C' };
const LONG = 'İnsan zihni, gördüğünden çok daha fazlasını hisseder. '.repeat(8);

const render = (theme, format = 'story') => {
  let tree;
  act(() => {
    tree = TestRenderer.create(
      <ShareCardCanvas
        theme={theme}
        format={format}
        contentTypes={['quote']}
        getText={() => 'İnsan zihni, gördüğünden çok daha fazlasını hisseder.'}
        title="Ayna kutusu"
        sourceBook="Phantoms in the Brain"
        lang="tr"
        shareLabel="albor.app/tr"
      />,
    );
  });
  return tree;
};

test('plain themes render no art layers', () => {
  const tree = render(PLAIN);
  expect(tree.root.findAllByType(ShareCardArtBackground)).toHaveLength(0);
  expect(tree.root.findAllByType(ShareCardArtBottom)).toHaveLength(0);
  act(() => tree.unmount());
});

test.each([
  ['petrol', 1],
  ['paper', 1],
  ['dawn', 0],
])('%s theme renders background and book, lightbulb count %i', (art, bulbs) => {
  ['post', 'story'].forEach((format) => {
    const tree = render({ ...PLAIN, art }, format);
    expect(tree.root.findAllByType(ShareCardArtBackground)).toHaveLength(1);
    expect(tree.root.findAllByType(ShareCardArtBottom)).toHaveLength(1);
    expect(tree.root.findAllByType(ShareCardArtTop).filter((n) => n.children.length)).toHaveLength(bulbs);
    act(() => tree.unmount());
  });
});

test('art reserve shrinks the text to keep it clear of the drawings', () => {
  const blocks = [{ type: 'quote', label: 'Ayna kutusu', text: LONG }];
  const plain = fitShareCardText(blocks, 'post');
  const art = fitShareCardText(blocks, 'post', getShareCardArtReserve('petrol', 'post'));
  expect(art.available).toBe(plain.available - getShareCardArtReserve('petrol', 'post'));
  expect(art.quoteSize).toBeLessThan(plain.quoteSize);
  expect(getShareCardArtReserve('dawn', 'post')).toBeLessThan(getShareCardArtReserve('petrol', 'post'));
  expect(getShareCardArtReserve(undefined, 'post')).toBe(0);
});
