let mockDark = false;

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../../context/ThemeContext', () => ({ useTheme: () => ({ colors: {}, isDark: mockDark, lang: 'tr' }) }));

import React from 'react';
import { Image, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { CelebrationButton, CelebrationCard, celebrationBackdrop } from '../CelebrationCard';
import { albiFor, sceneFor } from '../../../features/achievements/visuals';

const flat = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const render = async (props = {}) => {
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <CelebrationCard
        scene={sceneFor('history')}
        pose="raise"
        emblem={<View testID="emblem" />}
        kicker="Yeni kilometre taşı"
        title="İlk Tarih fikrin"
        description="Yeni bir alan açtın."
        onClose={jest.fn()}
        actions={<CelebrationButton label="Devam et" onPress={jest.fn()} />}
        {...props}
      />
    );
  });
  return tree;
};

beforeEach(() => { mockDark = false; });

describe('shared CelebrationCard', () => {
  test('draws the scene and Albi, puts the emblem in the medal disk, and has no band or sun', async () => {
    const tree = await render();
    const sources = tree.root.findAllByType(Image).map((node) => node.props.source);
    expect(sources).toEqual(expect.arrayContaining([sceneFor('history'), albiFor('raise')]));
    expect(tree.root.findAll((node) => node.type === 'View' && node.props.testID === 'emblem')).toHaveLength(1);
    expect(tree.root.findAll((node) => node.type === 'RNSVGSvgView')).toHaveLength(0);
    const shown = tree.root.findAllByType(Text).map((node) => node.props.children);
    expect(shown).toEqual(expect.arrayContaining(['YENİ KİLOMETRE TAŞI', 'İlk Tarih fikrin', 'Devam et']));
    expect(tree.root.findAll((node) => node.props.accessibilityLabel === 'Kapat' && node.props.onPress)).not.toHaveLength(0);
  });

  test('surface and primary button follow the theme', async () => {
    const surface = (tree) => flat(tree.root.findAllByType(View)[0].props.style).backgroundColor;
    const button = (tree) => flat(tree.root.findAll((node) => node.props.accessibilityLabel === 'Devam et' && node.props.style)[0].props.style).backgroundColor;
    let tree = await render();
    expect(surface(tree)).toBe('#FFF9EF');
    expect(button(tree)).toBe('#172B44');
    mockDark = true;
    tree = await render();
    expect(surface(tree)).toBe('#1E3046');
    expect(button(tree)).toBe('#FFC085');
  });

  test('without a scene the top stays a plain surface', async () => {
    const tree = await render({ scene: null });
    expect(tree.root.findAllByType(Image).map((node) => node.props.source)).toEqual([albiFor('raise')]);
  });

  test('backdrop uses the design scrim', () => {
    expect(celebrationBackdrop().backgroundColor).toBe('rgba(3, 13, 32, 0.67)');
  });
});
