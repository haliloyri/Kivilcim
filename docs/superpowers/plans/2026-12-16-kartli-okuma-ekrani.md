# Kartlı okuma ekranı: uygulama planı

**Hedef:** P1 hikâyeler, metne göre değişen sayıda karta bölünerek tek tek odaklanan kartlarla okunur.

**Spec:** `docs/superpowers/specs/2026-12-16-kartli-okuma-ekrani-design.md`

**Yürütme:** Bu oturumda, sırayla. Commit yok (kullanıcı istemedi; çalışma ağacında başka işler var).

**Mimari:** Kart bölme ve yakalama hesabı saf fonksiyonlardır (`src/utils/storyCards.js`). Görünüm `CardReader` bileşenindedir. `StoryDetailScreen` okundu, ses, paylaşım ve özet mantığını tutmaya devam eder; P1 olmayan hikâye eski görünümü kullanır.

## Değişmez kurallar

- Kart sınırı 450 karakter, paragraf bölünmez.
- Yazı en az 12 px, dokunma alanı en az 44 pt.
- Renkler `HOME_PALETTE`; arayüz metni `i18n.js` içinde 4 dilde.
- Veritabanına ve `storyCompletion.js` dosyasına dokunulmaz.

## Gözden kaçabilecekler

1. Yazı boyutu hikâye ortasında değişince okur aynı kartta kalır.
2. `[[open]]` bölümü yoksa görsel ve künye yine ilk kartta görünür.
3. Tek paragraf 450 karakteri aşınca boş kart oluşmaz.
4. Ekrandan uzun kartın alt satırlarına ulaşılır, ortasında durulabilir.
5. Uzun Almanca başlık üst düğmeleri ekrandan taşırmaz.

## Görev 1: Kart modeli

**Dosyalar:** `src/utils/storyCards.js`, `src/utils/__tests__/storyCards.test.js`

- `buildStoryCards(segments) -> { kind: 'open'|'story'|'lesson'|'apply', segments }[]`
- `getSnapOffsets(layouts: {y,height}[], viewport) -> { starts: number[], stops: number[] }`: `starts` her kartın başı, `stops` uzun kartlarda ara durakları da içerir.
- `getActiveCard(starts, offset, viewport) -> number`

- [x] Testler: sıra ve metin korunur, 450 sınırı, uzun tek paragraf, açılışsız hikâye, uzun kart ara durakları, aktif kart.
- [x] Testlerin kırıldığını gör, yaz, geçtiğini gör.

## Görev 2: Kart görünümü

**Dosyalar:** `src/components/story/CardReader.js`, testi, `StoryBody.js` (`carded` seçeneği), `theme.js` (`amberText`), `i18n.js`

- [x] Testler: "Bölüm 1 / N", ilk kartta geri pasif, son kartta "Hikâyeyi Tamamla", ileri düğmesi sonraki kartın başına kaydırır, yazı boyutu değişince aynı karta döner.
- [x] Bileşeni yaz, testleri geçir.

## Görev 3: Ekrana bağla, reklamı kaldır

**Dosyalar:** `StoryDetailScreen.js`, `StoryBody.js`, `adSlots.js` ve testleri, `EKRANLAR.md`

- [x] P1 için `CardReader` kullan; okundu ve ilerleme işleyicisini iki görünümde paylaş.
- [x] `NativeAdCard`, `pickReaderAdIndex` ve `StoryBody` reklam alanını testleriyle kaldır.

## Görev 4: Doğrula

- [x] `npx jest --runInBand`: yalnızca önceden kırık `r2-worker` paketi kalır.
- [x] iOS simülatörü: kısa ve uzun hikâye, açık ve koyu tema, küçük ve büyük iPhone, en büyük yazı, Almanca, eski biçimli hikâye.
