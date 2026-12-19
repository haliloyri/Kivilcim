# Web hikâye sayfaları — uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** alborapp.com'a seçilmiş 100 hikâye ve 10 kategori için 4 dilde herkese açık, aranabilir sayfa eklemek.

**Architecture:** Bir seçim betiği 100 hikâyeyi belirler; bir aktarım betiği `Spark/assets/albor.db` dosyasından yalnız açık içeriği `public/content/` altına hikâye başına bir JSON dosyası olarak yazar. Sayfalar istek anında Worker'da üretilir; tek bir okuma modülü JSON'u `ASSETS` bağlantısından getirir.

**Tech Stack:** vinext 0.0.50 (Next 16 App Router API), React 19, TypeScript, Cloudflare Worker (`ASSETS`), Node ≥ 22.13 (`node:sqlite`, `node:test`). Yeni bağımlılık yok.

**Spec:** `/Users/hoyri/Documents/Projects/Spark/docs/superpowers/specs/2026-12-12-web-hikaye-sayfalari-design.md`

**Çalışma deposu:** `/Users/hoyri/Documents/Projects/Spark-Website`. Aşağıdaki tüm yollar bu depoya göredir. Uygulama deposu (`../Spark`) yalnız okunur.

## Global Constraints

- Uygulama deposunda (`../Spark`) hiçbir dosya değişmez.
- Dil başına tam 100 hikâye yayımlanır: 100 farklı kitap, kategori başına 10. Kitap sayfası yok.
- Kilitli içerik hiçbir çıktıda yer almaz: düşünme sorusu (`&&…&&`), sohbet kartları (`%%…%%`), ilk dersten sonraki derslerin gövdesi, `one_minute_summary`. Ne JSON dosyasında ne HTML'de.
- Süre iddiası yok: okuma süresi ve "dakika" içeren metin yazılmaz. `current_read_minutes` dışa aktarılmaz.
- Kitap kapağı görseli yok.
- Diller: `tr`, `en`, `es`, `de` (`app/translations.ts` → `locales`). `x-default` İngilizce.
- Adresler: `/{dil}/stories/{id}-{slug}`, `/{dil}/topics/{key}`. Yasal sayfa adreslerine (`/privacy/tr` vb.) dokunulmaz.
- Kategori anahtarları: `finance`, `psychology`, `leadership`, `health`, `growth`, `science`, `philosophy`, `communication`, `productivity`, `history`. Ana sayfa anahtarlarıyla (`app/home/data.ts`) eşleme: `psychology→psikoloji`, `philosophy→felsefe`, `finance→finans`, `leadership→liderlik`, `history→tarih`, `science→bilim`, `health→saglik`, `communication→iletisim`, `productivity→verimlilik`, `growth→gelisim`.
- Kitap eşleşmesi `stories.book_no = books.list_no`. Ana kategori: `books.category_id → subcategories.id → subcategories.categori_id → categories.id`; anahtar = `categories.category_name` küçük harf.
- Vaka hikâyeleri (`is_case = 1`), yazarı boş kitap kayıtları ve 4 dilin hepsinde P1 biçiminde olmayan hikâyeler seçilemez.
- Mevcut ana sayfa, yasal sayfalar ve bekleme listesi formu aynı çalışır.
- Yeni npm bağımlılığı eklenmez.
- Çalışma yeni bir dalda yapılır: `web-hikaye-sayfalari`. **Commit adımları yalnız kullanıcı yürütme başında izin verdiyse uygulanır.** Push ve yayına alma yapılmaz.

## Review Focus

1. **Seçim listesindeki bir hikâye bir dilde kurulamıyor** (P1 değil, mesaj ya da ders boş): aktarım hata verip durur ve hikâye numarasını söyler; 99 hikâyeyle eksik yayın yapmaz. → Task 2.
2. **Elle düzenlenmiş seçim listesi kuralı bozuyor** (aynı kitaptan iki hikâye, kategori 9 ya da 11, vitrin hikâyesi çıkarılmış, yinelenen numara): aktarım hangi kuralın bozulduğunu söyleyip durur. → Task 2.
3. **Yanlış ya da eski slug** (`/tr/stories/1701-eski-baslik`): doğru adrese 308 ile yönlenir, 404 vermez. → Task 3.
4. **Sayı olmayan, var olmayan ya da listede olmayan hikâye numarası** (`/tr/stories/abc`, `/tr/stories/999999`, `/tr/stories/1794`): 404 döner, 500 değil. → Task 3.
5. **`content` sütununun bayt dönmesi ve `\r\n` satır sonları:** betik UTF-8 çözer; Türkçe/Almanca harfler bozulmaz. → Task 2.

---

## Dosya yapısı

| Dosya | Sorumluluk |
|---|---|
| `app/home/showcase.json` (yeni) | Vitrin görseli → hikâye numarası (`{ "/stories/19.webp": 1701 }`) |
| `scripts/db.mjs` (yeni) | Veritabanını açar, seçilebilir hikâyeleri kitap ve kategoriyle döndürür |
| `scripts/select-stories.mjs` (yeni) | Seçim kuralını uygular, `scripts/selection.json` yazar, tablo basar |
| `scripts/selection.json` (üretilir, elle düzenlenebilir, depoya işlenir) | 100 hikâye numarası |
| `scripts/export-lib.mjs` (yeni) | Saf işlevler: slug, hikâye kaydı kurma, liste ve kilitli içerik denetimi |
| `scripts/export-content.mjs` (yeni) | Listeyi okur, JSON yazar, özet basar |
| `public/content/{dil}/stories/{id}.json` (üretilir, depoya işlenir) | Bir hikâyenin açık içeriği |
| `public/content/{dil}/index.json` (üretilir) | Kategoriler + hikâye kartları, numara → slug |
| `app/content/types.ts` (yeni) | JSON biçimlerinin tipleri |
| `app/content/read.ts` (yeni) | Tek okuma katmanı (`ASSETS`) |
| `app/content/ui.ts`, `seo.ts` (yeni) | Sayfa metinleri (4 dil); `alternates`, JSON-LD |
| `app/content/shell.tsx`, `story-view.tsx`, `story-card.tsx`, `topic-view.tsx`, `content.css` (yeni) | Görünüm |
| `app/[locale]/stories/[slug]/page.tsx`, `app/[locale]/topics/[key]/page.tsx` (yeni) | Rotalar |
| `worker/index.ts` (değişir) | `ASSETS` bağlantısını okuma katmanına verir |
| `app/sitemap.ts`, `app/home/data.ts`, `app/home/topics.tsx`, `app/page.tsx`, `package.json` (değişir) | Site haritası, vitrin linkleri, komutlar |
| `tests/export.test.mjs` (yeni), `tests/rendered-html.test.mjs` (yeniden yazılır) | Testler |

## Ortak tipler (`app/content/types.ts`)

Aktarım betiği bu biçimi yazar, sayfalar bu biçimi okur. Task 2 dosyayı oluşturur.

```ts
import type { Locale } from "../translations";

export type Run = { text: string; bold?: boolean; italic?: boolean };
export type Block =
  | { type: "p" | "highlight" | "quote" | "bullet"; runs: Run[] }
  | { type: "contrast"; before: string; after: string };

export type StoryCardData = {
  id: number;
  slug: string;                 // o dildeki başlıktan
  title: string;
  summary: string;              // story_translations.description
  message: string;              // [[pocket]] @@…@@
  lessonTitle: string;          // ilk dersin başlığı
  book: string;                 // o dildeki kitap adı
  author: string;
  image?: string;               // yalnız vitrin hikâyesinde: "/stories/NN.webp"
};

export type StoryData = StoryCardData & {
  year: string;
  topic: string;                // kategori anahtarı
  topicName: string;            // o dildeki kategori adı
  lessonBody: Run[];            // ilk dersin gövdesi
  moreLessons: string[];        // diğer derslerin yalnız başlıkları
  blocks: Block[];              // [[open]] + [[story]]
  urls: Record<Locale, string>; // dört dilde tam yol
};

export type LocaleIndex = {
  topics: { key: string; name: string; stories: StoryCardData[] }[];   // categories.id sırasıyla; hikâyeler id sırasıyla
  slugs: Record<string, string>;                                       // hikâye numarası → slug
};
```

---

### Task 1: Vitrin eşlemesi ve 100 hikâyelik seçim

**Files:**
- Create: `app/home/showcase.json`, `scripts/db.mjs`, `scripts/select-stories.mjs`
- Üretilir: `scripts/selection.json`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: `../Spark/assets/albor.db`; `../Spark/src/utils/storyMarkup.js` → `isP1Content(text)`.
- Produces:
  - `scripts/db.mjs`: `openDb(appPath: string): DatabaseSync` (salt okunur); `decode(value: string | Uint8Array): string`; `loadCandidates(db, markup): Candidate[]` — `Candidate = { id: number; listNo: number; topic: string; viralScore: number; author: string; year: string; books: Record<Locale, string>; topicNames: Record<Locale, string>; rows: Record<Locale, { title: string; description: string; content: string }> }`. Yalnız seçilebilir hikâyeler döner (Global Constraints).
  - `scripts/selection.json`: `number[]`, artan sırada, 100 eleman.
  - `npm run select` = `node scripts/select-stories.mjs --app ../Spark`

- [ ] **Step 1: Vitrin eşlemesini çıkar.** Ana sayfadaki 30 kartın her biri için (`app/home/tr.ts` → kitap adı + özet, `app/home/data.ts` → yazar + görsel) veritabanında aynı kitabın aynı olayı anlatan hikâyesini bul ve `app/home/showcase.json` dosyasına `"/stories/NN.webp": hikâyeNo` olarak yaz. Bilinen: The Checklist Manifesto kartı → `1701`. Karşılığı olmayan ya da seçilemeyen (4 dilde P1 değil) kart yazılmaz; listesi tutulur.

- [ ] **Step 2: `scripts/db.mjs` ve `scripts/select-stories.mjs` betiklerini yaz.**

Seçim kuralı, kategori başına:
1. Vitrin hikâyeleri alınır.
2. Kalan kitaplar (vitrinde hikâyesi olmayan) için her kitabın en yüksek `viral_score` değerli seçilebilir hikâyesi aday olur; eşitlikte küçük numara.
3. Adaylar puana göre azalan, eşitlikte küçük numara sırasıyla dizilir; kategori 10 olana dek eklenir.

Betik `scripts/selection.json` yazar ve kategoriye göre gruplu tablo basar: kategori, kitap (tr), yazar, hikâye başlığı (tr), puan, `vitrin`/`puan`. Bir kategoride 10 seçilebilir kitap yoksa hata verir.

- [ ] **Step 3: Çalıştır ve doğrula.**

Run: `npm run select`
Expected: 10 kategori × 10 satır; `scripts/selection.json` 100 eleman.

Run: `node -e "const s=require('./scripts/selection.json');console.log(s.length,new Set(s).size,s.includes(1701))"`
Expected: `100 100 true`

İkinci çalıştırmada `git diff scripts/selection.json` boş (kararlı).

- [ ] **Step 4: Dur; tabloyu ve eşleşmeyen vitrin kartlarını kullanıcıya göster.** Kullanıcı değişiklik isterse `scripts/selection.json` elle düzenlenir (kural: Global Constraints). Onaydan sonra devam.

- [ ] **Step 5: Commit**

```bash
git add app/home/showcase.json scripts/db.mjs scripts/select-stories.mjs scripts/selection.json package.json
git commit -m "Select the 100 stories to publish"
```

---

### Task 2: Dışa aktarım betiği

**Files:**
- Create: `scripts/export-lib.mjs`, `scripts/export-content.mjs`, `app/content/types.ts`, `tests/export.test.mjs`
- Modify: `package.json` (scripts)
- Üretilir: `public/content/**`

**Interfaces:**
- Consumes: `openDb`, `loadCandidates`, `decode` (Task 1); `scripts/selection.json`; `app/home/showcase.json`; `../Spark/src/utils/storyMarkup.js` → `parseStoryMarkup(text)` (`{ format: 'p1'|'legacy', segments }`; segment: `{ type: 'section'|'text'|'highlight'|'lesson'|'reflection'|'usecase'|'pocket'|'contrast'|'bullet'|'quote', section, content, title?, body?, before?, after? }`), `parseInline(text)` (`{ text, bold, italic }[]`). Ayrıştırıcı `--app` yolundan dinamik `import()` ile yüklenir; kopyalanmaz.
- Produces:
  - `slugify(text: string): string` — küçük harf, ASCII, tire ayraçlı, en çok 80 karakter; `ı→i ğ→g ü→u ş→s ö→o ç→c ä→a ß→ss ñ→n`, diğer aksanlar NFD ile atılır.
  - `buildStory(row: { id: number; title: string; description: string; content: string | Uint8Array }, markup): { id, slug, title, summary, message, lessonTitle, lessonBody, moreLessons, blocks } | null` — P1 değilse ya da mesaj, ilk ders başlığı, anlatı boşsa `null`.
  - `validateSelection(ids: number[], candidates: { id: number; listNo: number; topic: string }[], showcaseIds: number[]): string[]` — bozulan her kural için bir hata cümlesi; boş dizi = geçerli. Kurallar: 100 eleman, yineleme yok, hepsi adaylarda var, kitap başına bir, kategori başına 10, vitrin numaralarının hepsi içinde.
  - `assertNoLocked(json: string, content: string, markup): void` — `content` içindeki her `reflection` ve `usecase` segmentinin metni ile 2. ve sonraki derslerin gövdesi `json` içinde geçiyorsa hata fırlatır.
  - `npm run export` = `node scripts/export-content.mjs --app ../Spark`
  - `npm run test:export` = `node --test tests/export.test.mjs`

- [ ] **Step 1: `app/content/types.ts` dosyasını "Ortak tipler" bölümünden oluştur.**

- [ ] **Step 2: Başarısız testleri yaz** (`tests/export.test.mjs`, `node:test`). `markup` = `await import("../../Spark/src/utils/storyMarkup.js")`.

```js
test("slugify: Türkçe ve Almanca harfler", () => {
  assert.equal(slugify("Basit Bir Kontrol Listesi Kaç Hayat Kurtarabilir?"), "basit-bir-kontrol-listesi-kac-hayat-kurtarabilir");
  assert.equal(slugify("Größe & Straße — İIığ"), "grosse-strasse-iiig");
  assert.ok(slugify("a".repeat(200)).length <= 80);
});

const P1 = [
  "[[open]]", "Açılış cümlesi.", "",
  "[[story]]", "Birinci paragraf **kalın** sözle.", "", "##Vurgulu cümle.##", "", "~~Önce :: Sonra~~", "",
  "[[lessons]]", "$$**İlk ders.** İlk gövde.$$", "", "$$**İkinci ders.** GIZLI_GOVDE$$", "",
  "[[reflect]]", "&&GIZLI_SORU&&", "",
  "[[use]]", '%%context:meeting | Durum. :: "GIZLI_REPLIK"%%', "",
  "[[pocket]]", "@@Cep cümlesi.@@",
].join("\r\n");

test("buildStory: açık alanlar ve blok sırası", () => {
  const s = buildStory({ id: 5, title: "Başlık", description: "Özet.", content: P1 }, markup);
  assert.equal(s.slug, "baslik");
  assert.equal(s.summary, "Özet.");
  assert.equal(s.message, "Cep cümlesi.");
  assert.equal(s.lessonTitle, "İlk ders.");
  assert.deepEqual(s.lessonBody, [{ text: "İlk gövde." }]);
  assert.deepEqual(s.moreLessons, ["İkinci ders."]);
  assert.deepEqual(s.blocks.map((b) => b.type), ["p", "p", "highlight", "contrast"]);
  assert.deepEqual(s.blocks[1].runs, [{ text: "Birinci paragraf " }, { text: "kalın", bold: true }, { text: " sözle." }]);
  assert.deepEqual(s.blocks[3], { type: "contrast", before: "Önce", after: "Sonra" });
});

test("buildStory: kilitli içerik çıktıda yok", () => {
  const json = JSON.stringify(buildStory({ id: 5, title: "B", description: "Ö", content: P1 }, markup));
  for (const secret of ["GIZLI_GOVDE", "GIZLI_SORU", "GIZLI_REPLIK"]) assert.ok(!json.includes(secret));
  assert.doesNotThrow(() => assertNoLocked(json, P1, markup));
  assert.throws(() => assertNoLocked(json + "GIZLI_SORU", P1, markup));
});

test("buildStory: P1 olmayan ya da eksik hikâye null", () => {
  assert.equal(buildStory({ id: 1, title: "B", description: "Ö", content: "Düz metin ##vurgu##" }, markup), null);
  assert.equal(buildStory({ id: 1, title: "B", description: "Ö", content: P1.replace("@@Cep cümlesi.@@", "") }, markup), null);
});

test("buildStory: bayt içerik UTF-8 çözülür", () => {
  const s = buildStory({ id: 5, title: "B", description: "Ö", content: Buffer.from(P1, "utf8") }, markup);
  assert.equal(s.lessonTitle, "İlk ders.");
});

test("validateSelection: geçerli liste ve bozulan kurallar", () => {
  const topics = ["finance", "psychology", "leadership", "health", "growth", "science", "philosophy", "communication", "productivity", "history"];
  const candidates = topics.flatMap((topic, t) => Array.from({ length: 11 }, (_, i) => ({ id: t * 100 + i, listNo: t * 100 + i, topic })));
  candidates.push({ id: 5000, listNo: 0, topic: "finance" });            // 0 numaralı kitabın ikinci hikâyesi
  const good = topics.flatMap((_, t) => Array.from({ length: 10 }, (_, i) => t * 100 + i));
  assert.deepEqual(validateSelection(good, candidates, [0, 100]), []);
  assert.equal(validateSelection(good.slice(1), candidates, []).length > 0, true);                    // 99 eleman
  assert.equal(validateSelection([...good.slice(1), good[1]], candidates, []).length > 0, true);       // yineleme
  assert.equal(validateSelection([good[0], ...good.slice(2), 5000], candidates, []).length > 0, true); // aynı kitaptan iki
  assert.equal(validateSelection([...good.slice(1), 110], candidates, []).length > 0, true);           // kategori 9 / 11
  assert.equal(validateSelection([...good.slice(1), 777777], candidates, []).length > 0, true);        // aday değil
  assert.equal(validateSelection(good, candidates, [10]).length > 0, true);                            // vitrin dışarıda
});
```

- [ ] **Step 3: Testi çalıştır, başarısız olduğunu gör.**

Run: `node --test tests/export.test.mjs`
Expected: FAIL (`scripts/export-lib.mjs` yok)

- [ ] **Step 4: `scripts/export-lib.mjs` içindeki dört işlevi yaz.**

`Run` nesnesinde `bold`/`italic` yalnız `true` iken yazılır. `[[open]]` ve `[[story]]` bölümlerindeki `text → p`, `highlight`, `quote`, `bullet`, `contrast` segmentleri sırayla `blocks` olur; diğer bölümlerin segmentleri `blocks`'a girmez.

- [ ] **Step 5: Testi çalıştır, geçtiğini gör.**

Run: `node --test tests/export.test.mjs`
Expected: 6 test PASS

- [ ] **Step 6: `scripts/export-content.mjs` betiğini yaz.**

Akış:
1. `loadCandidates`; `scripts/selection.json` ve `app/home/showcase.json` okunur.
2. `validateSelection`; hata varsa cümleler basılır, çıkış kodu 1.
3. Seçilen her hikâye × 4 dil için `buildStory`; `null` dönerse `hikâye {id} {dil} dilinde kurulamadı` basılır, çıkış kodu 1, hiçbir dosya yazılmaz.
4. `StoryData` tamamlanır: kitap adı, yazar, yıl, `topic`, `topicName`, `urls` (`/{dil}/stories/{id}-{slug}`), vitrin hikâyesinde `image`.
5. Her kayıt için `assertNoLocked`.
6. Çıktı klasörü (`public/content`) silinip yeniden yazılır: `{dil}/stories/{id}.json` ve `{dil}/index.json`. Anahtarlar ve listeler sıralı; JSON girintisiz.
7. Özet basılır: dil başına hikâye sayısı, kategori başına sayı.

`package.json` scripts'e `export` ve `test:export` eklenir.

- [ ] **Step 7: Gerçek veritabanıyla çalıştır ve doğrula.**

Run: `npm run export`
Expected: her dilde 100 hikâye, her kategoride 10.

Run: `find public/content -name '*.json' | wc -l` → `404`
Run: `grep -rlE 'GIZLI|one_minute|read_minutes' public/content | wc -l` → `0`
Run: `grep -c 'Kendi işinizde hangi pahalı' public/content/tr/stories/1701.json` → `0`
Run: `node -e "const s=require('./public/content/tr/stories/1701.json');console.log(s.topic,s.book,s.author,s.urls.en)"`
Expected: `health The Checklist Manifesto Atul Gawande /en/stories/1701-how-many-lives-can-a-simple-checklist-save`

İkinci çalıştırmada `git status public/content` değişiklik göstermez.

Bozuk liste denemesi: `scripts/selection.json` içinden bir numarayı geçici olarak sil → `npm run export` çıkış kodu 1 ve kural cümlesi; dosyayı geri al.

- [ ] **Step 8: Commit**

```bash
git add scripts/export-lib.mjs scripts/export-content.mjs app/content/types.ts tests/export.test.mjs package.json public/content
git commit -m "Add content export from the app database"
```

---

### Task 3: Okuma katmanı, test düzeneği ve hikâye sayfası

**Files:**
- Create: `app/content/read.ts`, `app/content/ui.ts`, `app/content/seo.ts`, `app/content/shell.tsx`, `app/content/story-view.tsx`, `app/content/content.css`, `app/[locale]/stories/[slug]/page.tsx`
- Modify: `worker/index.ts`, `package.json` (`test` komutu)
- Rewrite: `tests/rendered-html.test.mjs`

**Interfaces:**
- Consumes: `StoryData`, `LocaleIndex` (Task 2); `public/content/**`.
- Produces:
  - `worker/index.ts`: `handler.fetch` çağrısından önce `globalThis.__ALBOR_ASSETS = env.ASSETS`. (`cloudflare:workers` içe aktarılmaz: test düz Node'da çalışır.)
  - `app/content/read.ts`:
    - `getIndex(locale: Locale): Promise<LocaleIndex | null>`
    - `getStory(locale: Locale, id: number): Promise<StoryData | null>`
    - İkisi de `globalThis.__ALBOR_ASSETS.fetch(new Request("https://assets.local/content/..."))` kullanır; 200 dışı yanıtta `null`.
  - `app/content/seo.ts`:
    - `siteUrl = "https://alborapp.com"`
    - `alternatesFor(urls: Record<Locale, string>, self: Locale): Metadata["alternates"]` — `canonical` = `urls[self]`; `languages` dört dil + `x-default` (`urls.en`). Tüm adresler mutlak.
    - `JsonLd({ data }: { data: object })` — `<script type="application/ld+json">`
  - `app/content/ui.ts`: `contentUi: Record<Locale, { home, message, lesson, story, inApp, lockedReflect, lockedUse, lockedListen, lockedLesson, join, moreInTopic }>`. Türkçe değerler sırayla: `Ana sayfa`, `Mesaj`, `Ders`, `Hikâye`, `Uygulamada bu hikâyeyle`, `Düşünme sorusu`, `Sohbette kullan`, `Sesli dinleme`, `Ders`, `Bekleme listesine katıl`, `Bu konudaki diğer hikâyeler`. Diğer üç dilin karşılıkları yazılır; hiçbirinde süre ifadesi yok.
  - `app/content/shell.tsx`: `ContentShell({ locale, color, children })` — logo (`/albor-brand-mark-v2.png`, `/{locale}` linki), alt bilgi; kök öğede `--c: color`. Sunucu bileşeni. `topicColor(topic: string): string` — `app/home/data.ts` → `categories[].color` (Global Constraints'teki eşlemeyle).
  - `app/content/story-view.tsx`: `StoryView({ locale, story })`, `Runs({ runs })`, `Blocks({ blocks })`.
  - Test yardımcısı (`tests/rendered-html.test.mjs`): `get(path): Promise<Response>` — `dist/server/index.js` içe aktarılır; `ASSETS.fetch` `dist/client` klasöründen diskten okur (yoksa 404); yönlendirme izlenmez. `follow(path): Promise<string>` — 308 ise `location` yolunu bir kez izler, HTML döner.

Hikâye sayfasının DOM sırası (testler buna bağlı): `nav.crumbs` (Ana sayfa › kategori) → `p.src` (kitap · yazar; kategori sayfasına link) → `h1` → `p.oz` → `section.takeaway` (içinde `.mesaj`, `.ders`) → `section.narrative` → `section.in-app` (kilitli satırlar `li.locked`: düşünme sorusu, sohbette kullan, sesli dinleme, her `moreLessons` başlığı; ardından `/{locale}#download` linki) → `/{locale}/topics/{topic}` linki.

- [ ] **Step 1: Test dosyasını yeniden yaz: önce mevcut sayfaların tabanı.**

```js
test("ana sayfa ve yasal sayfalar çalışır", async () => {
  for (const path of ["/", "/tr", "/en", "/privacy/tr", "/terms/en", "/refund/de", "/support/es"]) {
    assert.equal((await get(path)).status, 200, path);
  }
  assert.match(await (await get("/tr")).text(), /Albor/);
});
```

`package.json`: `"test": "npm run build && node --test tests/"`.

- [ ] **Step 2: Çalıştır, tabanın geçtiğini gör.**

Run: `npm test`
Expected: `ana sayfa ve yasal sayfalar çalışır` PASS (export testleri de PASS)

- [ ] **Step 3: Hikâye sayfası için başarısız testleri ekle.**

```js
const TR = "/tr/stories/1701-basit-bir-kontrol-listesi-kac-hayat-kurtarabilir";
const EN = "/en/stories/1701-how-many-lives-can-a-simple-checklist-save";

test("hikâye sayfası: açık içerik ve sıra", async () => {
  const res = await get(TR);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<h1[^>]*>Basit Bir Kontrol Listesi Kaç Hayat Kurtarabilir\?<\/h1>/);
  assert.ok(html.includes("The Checklist Manifesto"));
  assert.ok(html.includes("Atul Gawande"));
  assert.ok(html.includes("On dokuz maddelik bir liste"));
  const message = html.indexOf("unutulunca en pahalıya patlayan adımları yazın");
  const lesson = html.indexOf("Kritik adımları hafızaya bırakmayın, görünür kılın.");
  const narrative = html.indexOf("ilk kesiden önce ekibin herkesi");
  assert.ok(message > 0 && lesson > message && narrative > lesson, "mesaj → ders → anlatı");
  assert.ok(html.includes('href="/tr/topics/health"'));
  assert.ok(html.includes('href="/tr#download"'));
});

test("hikâye sayfası: kilitli içerik ve süre yok", async () => {
  const html = await (await get(TR)).text();
  assert.ok(!html.includes("Kendi işinizde hangi pahalı"));                              // düşünme sorusu
  assert.ok(!html.includes("Aynı teslim öncesi hata iki kez"));                          // sohbet kartı
  assert.ok(!html.includes("Dünya Sağlık Örgütü ekibi, ameliyathanelerde unutulan"));    // 1 dk özet
  assert.ok(!/\d+\s*(dk|dakika|min)\b/i.test(html));
});

test("hikâye sayfası: canonical, hreflang, başlık, JSON-LD", async () => {
  const html = await (await get(EN)).text();
  assert.ok(html.includes(`<link rel="canonical" href="https://alborapp.com${EN}"`));
  for (const lang of ["tr", "en", "es", "de", "x-default"]) assert.match(html, new RegExp(`hreflang="${lang}"`, "i"));
  assert.ok(html.includes(`href="https://alborapp.com${TR}"`));
  const xDefault = html.match(/<link[^>]+hreflang="x-default"[^>]*>/i)?.[0] ?? "";
  assert.ok(xDefault.includes(`https://alborapp.com${EN}`));
  assert.match(html, /<title>How Many Lives Can a Simple Checklist Save\? — The Checklist Manifesto \| Albor<\/title>/);
  assert.ok(html.includes('"@type":"Article"'));
  assert.ok(html.includes('"@type":"Book"'));
});

test("hikâye sayfası: dört dilde açılır", async () => {
  for (const lang of ["tr", "en", "es", "de"]) {
    const res = await get(`/${lang}/stories/1701`);
    assert.equal(res.status, 308, lang);
    assert.equal((await get(new URL(res.headers.get("location"), "https://alborapp.com").pathname)).status, 200, lang);
  }
});

test("hikâye adresi: slug'sız ve yanlış slug 308 ile yönlenir", async () => {
  for (const path of ["/tr/stories/1701", "/tr/stories/1701-eski-baslik"]) {
    const res = await get(path);
    assert.equal(res.status, 308, path);
    assert.equal(new URL(res.headers.get("location"), "https://alborapp.com").pathname, TR);
  }
});

test("hikâye adresi: geçersiz numara, listede olmayan hikâye ve dil 404", async () => {
  for (const path of ["/tr/stories/abc", "/tr/stories/999999", "/tr/stories/1794", "/fr/stories/1701"]) {
    assert.equal((await get(path)).status, 404, path);
  }
});
```

(1794 hiçbir zaman seçilemez: İngilizcesi P1 değil.)

- [ ] **Step 4: Çalıştır, yeni testlerin başarısız olduğunu gör.**

Run: `npm test`
Expected: yeni 6 test FAIL (404)

- [ ] **Step 5: `worker/index.ts` satırını ve `app/content/read.ts` modülünü yaz.**

- [ ] **Step 6: `app/content/ui.ts` ve `app/content/seo.ts` dosyalarını yaz.**

- [ ] **Step 7: `shell.tsx`, `story-view.tsx`, `content.css` dosyalarını yaz.**

Görsel kurallar (spec "Hikâye sayfası düzeni"):
- Renk ve yazı tipi belirteçleri `app/globals.css` / `app/home.css` içindekilerdir: `--cream`, `--paper`, `--wine-dark`, `--gold`, `--ink`, `--muted`, `--line`, `--display`.
- `.mesaj`: zemin `color-mix(in srgb, var(--c) 9%, var(--paper))`, sol kenar `5px solid var(--c)`, metin `italic 500 28px/1.25 var(--display)` (dar ekranda en az 24px).
- `.ders`: zemin `var(--wine-dark)`, metin `#fdf3da`, etiket `var(--gold)`, başlık 19px, köşe 8px; başlığın altında `lessonBody`.
- `.takeaway` sayfanın en baskın bloğudur ve anlatıdan önce gelir.
- `story.image` varsa başlık alanında gösterilir (`width`/`height` verilir, `alt` = hikâye başlığı); yoksa görsel alanı hiç çizilmez.
- `highlight` bloğu `<mark>`, `contrast` iki sütunlu `before → after`, `quote` `<blockquote>`, ardışık `bullet` blokları tek `<ul>`.

- [ ] **Step 8: `app/[locale]/stories/[slug]/page.tsx` rotasını yaz.**

`slug` → `/^(\d+)(?:-.*)?$/`; eşleşmezse `notFound()`. `isLocale` değilse `notFound()`. `getStory` `null` ise `notFound()`. `slug !== \`${id}-${story.slug}\`` ise `permanentRedirect(story.urls[locale])`. `generateMetadata`: `title` = `{story.title} — {story.book} | Albor`, `description` = `story.summary`, `alternates` = `alternatesFor(story.urls, locale)`, `openGraph.images` = `story.image ?? (locale === "en" ? "/og-en.png" : "/og.png")`. JSON-LD `Article`: `headline`, `description`, `inLanguage`, `isPartOf: { "@type": "Book", name, author: { "@type": "Person", name }, datePublished: year }`.

- [ ] **Step 9: Testleri çalıştır, hepsinin geçtiğini gör.**

Run: `npm test`
Expected: tüm testler PASS

- [ ] **Step 10: Tarayıcıda bak.**

Run: `npm run dev`, sonra `/tr/stories/1701` ve `/en/stories/1701` aç (masaüstü + 375px).
Expected: mesaj ve ders anlatının üstünde ve sayfadaki en büyük blok; yatay taşma yok; konsolda hata yok.

- [ ] **Step 11: Commit**

```bash
git add worker/index.ts app/content "app/[locale]/stories" tests/rendered-html.test.mjs package.json
git commit -m "Add public story pages"
```

---

### Task 4: Kategori sayfası, site haritası ve vitrin linkleri

**Files:**
- Create: `app/content/story-card.tsx`, `app/content/topic-view.tsx`, `app/[locale]/topics/[key]/page.tsx`
- Modify: `app/content/content.css`, `app/sitemap.ts`, `app/home/data.ts`, `app/home/topics.tsx`, `app/page.tsx`, `tests/rendered-html.test.mjs`

**Interfaces:**
- Consumes: `getIndex`, `alternatesFor`, `contentUi`, `ContentShell`, `topicColor` (Task 3); `app/home/showcase.json` (Task 1).
- Produces:
  - `StoryCard({ locale, story }: { locale: Locale; story: StoryCardData })` — `article.st`: `p.src` (kitap · yazar), `h3` (hikâye adresine link `/{locale}/stories/{id}-{slug}`), `p.oz`, `.mesaj`, `.ders` (yalnız ders başlığı); `image` varsa görsel. Sınıf adları ana sayfadaki `Story` bileşeniyle aynı.
  - `TopicView({ locale, topic, description })`.
  - `app/home/data.ts`: `categories[].topic: string` (kategori anahtarı); `categories[].stories[].storyId?: number` (`showcase.json`'dan görsel yoluna göre).

Kategori açıklaması ana sayfa metninden gelir: `homeLocales[locale].categories[i].desc`.

- [ ] **Step 1: Başarısız testleri ekle.**

```js
test("kategori sayfası: 10 hikâye kartı", async () => {
  const res = await get("/tr/topics/health");
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<h1[^>]*>Sağlık<\/h1>/);
  assert.equal((html.match(/<article class="st/g) ?? []).length, 10);
  assert.ok(html.includes(`href="${TR}"`));
  assert.ok(html.includes('<link rel="canonical" href="https://alborapp.com/tr/topics/health"'));
  assert.ok(!/\d+\s*(dk|dakika|min)\b/i.test(html));
});

test("kategori sayfası: bilinmeyen anahtar 404, on kategori dört dilde 200", async () => {
  assert.equal((await get("/tr/topics/yok")).status, 404);
  for (const key of ["finance", "psychology", "leadership", "health", "growth", "science", "philosophy", "communication", "productivity", "history"]) {
    for (const lang of ["tr", "en", "es", "de"]) assert.equal((await get(`/${lang}/topics/${key}`)).status, 200, `${lang}/${key}`);
  }
});

test("site haritası: mevcut 9 + 400 hikâye + 40 kategori", async () => {
  const xml = await (await get("/sitemap.xml")).text();
  for (const path of [TR, EN, "/de/topics/health", "/privacy", "/tr"]) assert.ok(xml.includes(`<loc>https://alborapp.com${path}</loc>`), path);
  assert.equal((xml.match(/<loc>/g) ?? []).length, 449);
  assert.ok(!xml.includes("/stories/1794"));
});

test("ana sayfa: vitrin kartı ve kategori linkleri", async () => {
  const html = await (await get("/tr")).text();
  assert.ok(html.includes('href="/tr/stories/1701"'));
  assert.ok(html.includes('href="/tr/topics/health"'));
});

test("vitrin hikâyesi: sayfada kart görseli", async () => {
  assert.match(await follow("/tr/stories/1701"), /<img[^>]+src="[^"]*\/stories\/\d\d\.webp/);
});
```

- [ ] **Step 2: Çalıştır, başarısız olduğunu gör.**

Run: `npm test`
Expected: ilk 4 yeni test FAIL; beşincisi Task 3'ten dolayı geçebilir.

- [ ] **Step 3: `story-card.tsx`, `topic-view.tsx` ve kategori rotasını yaz.**

Rota: `isLocale` değilse ya da `getIndex(locale).topics` içinde `key` yoksa `notFound()`. `<title>`: `{kategori adı} — Albor`. `alternates`: dört dil + `x-default` (en).

- [ ] **Step 4: `app/sitemap.ts` dosyasını eşzamansız yap.** Mevcut 9 adres korunur. Dört dil için `getIndex`: her hikâye (`/{dil}/stories/{id}-{slug}`, `priority` 0.7) ve her kategori (`/{dil}/topics/{key}`, `priority` 0.6) eklenir; `changeFrequency: "monthly"`.

- [ ] **Step 5: `data.ts`, `topics.tsx`, `page.tsx` dosyalarını güncelle.** `data.ts`: her kategoriye `topic`; her hikâyeye `showcase.json`'dan `storyId`. `topics.tsx`: `Story` ve `Topics` bileşenlerine `locale` verilir; `storyId` varsa `h3` içeriği `/{locale}/stories/{storyId}` linki olur, yoksa düz metin kalır; kategori başlığının yanına `/{locale}/topics/{topic}` linki eklenir. Kartın mevcut görünümü değişmez. `app/page.tsx` içindeki `Topics` çağrısına `locale` eklenir.

- [ ] **Step 6: Testleri ve lint'i çalıştır.**

Run: `npm test`
Expected: tüm testler PASS

Run: `npm run lint`
Expected: hata yok

- [ ] **Step 7: Tarayıcıda bak:** `/tr/topics/health` (masaüstü + 375px); `/tr` ana sayfasında bir vitrin kartının başlığına tıkla → hikâye sayfası açılır, görsel görünür. Ana sayfanın görünümü öncekiyle aynı; konsol hatası yok.

- [ ] **Step 8: Commit**

```bash
git add app/content "app/[locale]/topics" app/sitemap.ts app/home app/page.tsx tests/rendered-html.test.mjs
git commit -m "Add topic pages, sitemap entries and showcase links"
```

- [ ] **Step 9: Kullanıcıya raporla:** yayımlanan 100 hikâyenin listesi, eşleşmeyen vitrin kartları, test sonucu. Yayına alma kullanıcının işidir.
