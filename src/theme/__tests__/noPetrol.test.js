const fs = require('fs');
const path = require('path');

// Petrol green was the old brand colour. This keeps it from coming back.
const ROOT = path.resolve(__dirname, '../../..');
// Category pictures' own hues (finance green, health lake), not brand colours.
const ALLOWED = ['src/constants/categoryCovers.js'];
const COLOR = /#([0-9a-f]{6})(?:[0-9a-f]{2})?\b|#([0-9a-f]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi;

const listFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === '__tests__' ? [] : listFiles(full);
  return /\.(js|jsx|ts|tsx|json)$/.test(entry.name) ? [full] : [];
});

const isPetrol = (r, g, b) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sum = (max + min) / 255;
  const delta = max - min;
  if (!delta || delta / 255 / (1 - Math.abs(sum - 1)) <= 0.12) return false;
  const hue = max === r ? ((g - b) / delta) * 60 : max === g ? 120 + ((b - r) / delta) * 60 : 240 + ((r - g) / delta) * 60;
  return hue >= 156 && hue < 195;
};

const petrolColors = (text) => [...text.matchAll(COLOR)].filter(([, hex6, hex3, r, g, b]) => {
  const hex = hex6 || (hex3 && [...hex3].map((x) => x + x).join(''));
  const rgb = hex ? [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) : [r, g, b].map(Number);
  return isPetrol(...rgb);
}).map(([match]) => match);

it('recognises the old petrol tones', () => {
  expect(petrolColors('#1F5F5B #134E5E #7CC0B6 #1D4A47 rgba(31, 95, 91, 0.14)')).toHaveLength(5);
  expect(petrolColors('#172B44 #FFC085 #A4431E #2F7D5B #1F7FA8')).toEqual([]);
});

it('keeps petrol green out of the app', () => {
  const files = [
    ...listFiles(path.join(ROOT, 'src')),
    path.join(ROOT, 'App.js'),
    path.join(ROOT, 'app.json'),
    path.join(ROOT, 'android/app/src/main/res/values/colors.xml'),
  ];
  const found = files
    .map((file) => [path.relative(ROOT, file), petrolColors(fs.readFileSync(file, 'utf8'))])
    .filter(([file, hits]) => hits.length && !ALLOWED.includes(file));
  expect(found).toEqual([]);
});
