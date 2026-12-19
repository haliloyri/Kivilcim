// iPhone Duo ekran görüntüsü setini üretir (dış ekran 1398×2034, iç ekran 2007×2853).
// Kullanım: node scripts/store-shots/duo.mjs <tr|en|es|de>
// Önce `npm run store:shots -- <dil>` çalışmış olmalı: build/<dil>-data.js'i o yazar.
// Kareler iPhone çekimlerinden kurulur (Duo simülatörü yok); telefon alttan taşar.
// Çıktı: docs/app-store/screenshots/<dil>/duo-outer/01..06.png, duo-inner/01..06.png
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1398, FRAMES = 6;
// İç ekran aynı tasarımın 2007/1398 ölçekli hâli; 1988 px tasarım yüksekliği 2854 px verir, 1 px kırpılır.
const SETS = [
  { dir: 'duo-outer', h: 2034, scale: 1, outW: 1398, outH: 2034 },
  { dir: 'duo-inner', h: 1988, scale: 2007 / 1398, outW: 2007, outH: 2853 },
];

const lang = process.argv[2];
const data = path.join(ROOT, 'docs/app-store/build', `${lang}-data.js`);
if (!fs.existsSync(data)) {
  console.error(`store:duo: ${path.relative(ROOT, data)} yok; önce npm run store:shots -- ${lang}`);
  process.exit(1);
}

for (const s of SETS) {
  const strip = path.join(ROOT, 'docs/app-store/build', `${lang}-${s.dir}-strip.png`);
  const page = `${pathToFileURL(path.join(ROOT, 'scripts/store-shots/strip.html')).href}?lang=${lang}&w=${W}&h=${s.h}`;
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    `--force-device-scale-factor=${s.scale}`, `--window-size=${FRAMES * W},${s.h}`,
    '--virtual-time-budget=8000', `--screenshot=${strip}`, page,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  const out = path.join(ROOT, 'docs/app-store/screenshots', lang, s.dir);
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < FRAMES; i++) {
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', strip, '-vf', `crop=${s.outW}:${s.outH}:${i * s.outW}:0`,
      '-frames:v', '1', '-update', '1', '-pix_fmt', 'rgb24', path.join(out, `${String(i + 1).padStart(2, '0')}.png`)]);
  }
}
console.log(`store:duo: ${lang} → docs/app-store/screenshots/${lang}/{duo-outer,duo-inner} (her biri 6 PNG)`);
