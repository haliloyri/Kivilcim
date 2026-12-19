import { buildPalette, layout, typography } from '../theme';

test.each(['light', 'dark'])('%s palette carries the on-hero and on-dawn text roles', (mode) => {
  const colors = buildPalette(mode);
  expect(colors.onHero).toBe('#F5F1E8');
  expect(colors.onHeroSoft).toBe('rgba(245,241,232,0.78)');
  expect(colors.onDawn).toBe('#2A1E08');
});

test('type scale and radius scale are defined', () => {
  expect(typography.scale).toEqual({ caption: 12, label: 14, body: 16, title: 20, display: 26 });
  expect(layout.radius.thumb).toBe(8);
  expect(layout.radius.full).toBe(999);
  // Existing values stay as they were.
  expect(layout.radius.button).toBe(14);
  expect(layout.radius.card).toBe(22);
});
