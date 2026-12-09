#!/usr/bin/env node
// Tests for the AI-tell scanner.
//   node scripts/p1/test-ai-tells.mjs
// Named test-*.mjs (not *.test.mjs) so Jest, which runs the app's tests, skips it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scanAiTells } from './ai-tells.mjs';

const warned = (text, lang, re) => scanAiTells(text, lang).warnings.some((w) => re.test(w));

test('tr: two "X değil, Y" constructions are flagged', () => {
  const text = 'Sorun kişide değil, sistemdeydi. Ekip hızı değil, yönü tartıştı.';
  assert.equal(warned(text, 'tr', /X değil, Y/), true);
});

test('tr: a single "X değil, Y" is allowed', () => {
  const text = 'Sorun kişide değil, sistemdeydi. Ekip yönü tartıştı.';
  assert.equal(warned(text, 'tr', /X değil, Y/), false);
});

test('tr: the split form "X değil. Y." counts as the same move', () => {
  const text = 'Hafıza yalnızca bir yetenek değil. Geliştirebileceğiniz bir beceri. Sorun kişide değil, sistemdeydi.';
  assert.equal(warned(text, 'tr', /X değil, Y/), true);
});

test('tr: more than two colons are flagged', () => {
  const text = 'Savı şuydu: erken bir tesadüf sonucu kilitler. Sonuç kayıtlarda duruyor: kusur azaldı. Değişen satış biçimiydi: teklif yöneticiye gitti.';
  assert.equal(warned(text, 'tr', /colons/), true);
});

test('tr: a colon before a quote, an italic line or inside a clock time is not counted', () => {
  const text = 'Şöyle dedi: "Gel." Sonra ekledi: “Otur.” Annesi derdi: *Bitmiş iş iyidir.* Toplantı 09:30 gibi başladı. Savı şuydu: erken tesadüf kilitler.';
  assert.equal(warned(text, 'tr', /colons/), false);
});

test('en: the colon limit is Turkish-only', () => {
  const text = 'His claim was this: luck locks in. The result is on record: defects fell. What changed was the pitch: it went upstairs.';
  assert.equal(warned(text, 'en', /colons/), false);
});

test('tr: the hedge "yayımlanmış anlatımlara göre" is flagged', () => {
  const text = 'Yayımlanmış anlatımlara göre ekip oraya 1998 yılında geldi.';
  assert.equal(warned(text, 'tr', /kaçamak atıf/), true);
});

test('tr: a rule ending in a Turkish letter matches a standalone phrase', () => {
  const text = 'Bu karar bir dönüm noktası. Sonra işler değişti.';
  assert.equal(warned(text, 'tr', /dönüm noktası/), true);
});

test('tr: a rule starting with a Turkish letter matches', () => {
  const text = 'Bu şüphesiz ki doğru bir karardı.';
  assert.equal(warned(text, 'tr', /şüphesiz ki/), true);
});

test('tr: a rule does not match inside a longer word', () => {
  const text = 'Pusulasız yola çıktı ve geri dönmedi.';
  assert.equal(warned(text, 'tr', /pusula/), false);
});

test('tr: "tek bir" three times is flagged', () => {
  const text = 'Tek bir adım attı. Tek bir kişi kaldı. Elinde tek bir not vardı.';
  assert.equal(warned(text, 'tr', /tek bir/), true);
});

test('tr: "tek bir" twice is allowed', () => {
  const text = 'Tek bir adım attı. Tek bir kişi kaldı. Elinde not vardı.';
  assert.equal(warned(text, 'tr', /tek bir/), false);
});
