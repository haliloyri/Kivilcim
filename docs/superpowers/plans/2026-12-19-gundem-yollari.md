# Gündem Yolu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Okuma Yolu'nun yanına, her ay Supabase'den uygulama güncellemesi olmadan yayınlanan 5–7 hikâyelik tematik "Gündem Yolu"nu eklemek.

**Architecture:** Yol tanımı üç Supabase tablosunda yaşar ve mevcut katalog eşitlemesiyle (`contentSync.js`) yerel SQLite'a iner. İlerleme, tamamlanma ve "gündemdeyken" işareti tek bir saf fonksiyonda (`buildAgendaPaths`) mevcut okuma kayıtları ve kariyer olaylarından türetilir; yeni kullanıcı tablosu, yeni olay türü ya da yeni eşitleme kuyruğu yoktur. Yolum'a bir bölüm, ana sayfaya bir kart, uygulama köküne bir sayfa kazanma ekranı eklenir.

**Tech Stack:** Expo / React Native, JavaScript, expo-sqlite, Supabase (Postgres + RLS), Jest (`jest-expo`), `npm test` = `jest --runInBand`.

**Spec:** `docs/superpowers/specs/2026-12-19-gundem-yollari-design.md`

## Global Constraints

- `RULE_VERSION`, 12 unvanın şartları ve kredi kuralları değişmez (`src/constants/careerPath.js`, `calculateCareerMetrics`).
- Yeni kariyer olay türü, yeni `user_*` tablosu, `USER_SCHEMA_VERSION` artışı yok.
- Gündem yolu unvan vermez; `career.displayedTitle` değişmez.
- Tema adı ve fikir cümlesi Supabase'den gelir, `i18n.js`'e yazılmaz. `i18n.js`'e yalnızca arayüz çerçeve metinleri girer; her anahtar dört dilde (tr, en, es, de), `localeParity` testi geçmeli. Metinlerde süre iddiası yok.
- Arayüzdeki ad Türkçede "Gündem Yolu". Diğer dillerdeki karşılık haber akışı çağrışımı yapmamalı.
- `StoryDetailScreen`'e yeni route parametresi eklenmez. Kota ve kilit kararları `HomeScreen`'de kalır.
- `EXPO_PUBLIC_STORIES_SOURCE=local` iken gündem yolu hiç çizilmez.
- Açık ve koyu tema; genişlik < 380 için küçük telefon düzeni.
- Çalışma ağacı ilgisiz değişikliklerle dolu. Yeni bir dal açılır; her commit yalnızca o görevin adı geçen dosyalarını ekler (`git add <dosyalar>`, asla `git add -A`).
- Stil: mevcut dosyaların biçimine uyulur, komşu kod "iyileştirilmez".

## Review Focus

1. Supabase'de gündem tabloları henüz yok (migration uygulanmadı) ya da sorgu hata verdi: katalog eşitlemesi bozulmamalı, hikâyeler yine inmeli, gündem bölümü boş kalmalı. → Task 2 testi.
2. Yol, cihazda bulunmayan bir hikâyeye işaret ediyor (eşitleme yarım, hikâye kaldırılmış): yol hiç gösterilmemeli, tamamlanamaz bir yol çizilmemeli. → Task 3 testi.
3. Hikâye kariyer özelliğinden önce okunmuş, H olayı yok (yalnızca `readCountsByStory`): okunmuş sayılmalı, tamamlanma tarihi hesabını bozmamalı. → Task 3 testi.
4. Yeni cihaza giriş ya da sunucu birleştirmesi eski olayları sonradan getiriyor: geçmişte tamamlanmış yollar için sayfa kazanma ekranı yeniden açılmamalı. → Task 3 testi (`detectNewAgendaPages`).
5. Bu ay için yayınlanmış yol yok ya da yalnızca gelecek ayların yolları inmiş: ana sayfa kartı ve "bu ayın yolu" boş başlık bırakmadan kaybolmalı; gelecek yol görünmemeli. → Task 3 ve Task 6 testleri.

---

## File Structure

| Dosya | Sorumluluk |
|---|---|
| `supabase/migrations/20261219000000_agenda_paths.sql` (yeni) | Üç tablo, RLS |
| `supabase/schema.sql` | Aynı tabloların bootstrap kopyası |
| `scripts/supabase/import-agenda-paths.mjs` (yeni) | `content/agenda-paths.json` → Supabase, katalog sürümünü artırır |
| `content/agenda-paths.json` (yeni) | Yolların kaynak dosyası (yazım yeri) |
| `src/db/db.js` | Yerel tablolar, `getAgendaPathsForLang` |
| `src/services/contentSync.js` | Üç tabloyu eşitlemeye ekler |
| `src/utils/agendaPath.js` (yeni) | Saf ilerleme mantığı |
| `src/context/StoriesContext.js` | `agendaPaths` değerini yayınlar |
| `src/hooks/useAgendaPaths.js` (yeni) | Bağlamları birleştirip görünüm modelini verir |
| `src/components/career/AgendaPathSection.js` (yeni) | Yolum'daki Gündem bölümü |
| `src/components/home/HomeAgendaCard.js` (yeni) | Ana sayfa kartı |
| `src/components/career/AgendaPageModal.js` (yeni) | Sayfa kazanma ekranı |
| `src/utils/careerShare.js` | `buildAgendaPageShare` |
| `docs/GUNDEM_YOLU_YAYIN_REHBERI.md` (yeni) | Aylık yayın ve bildirim adımları |

---

### Task 1: Supabase tabloları ve içe aktarma betiği

**Files:**
- Create: `supabase/migrations/20261219000000_agenda_paths.sql`
- Modify: `supabase/schema.sql` (içerik tablolarının yanına aynı tanımlar)
- Create: `scripts/supabase/import-agenda-paths.mjs`
- Create: `content/agenda-paths.json`
- Test: `scripts/supabase/__tests__/agendaPathsFile.test.js`

**Interfaces:**
- Produces (Postgres, `public` şeması):
  - `agenda_paths (id text primary key, publish_month text not null check (publish_month ~ '^\d{4}-\d{2}$'), created_at timestamptz default now())`
  - `agenda_path_translations (path_id text references agenda_paths(id) on delete cascade, lang_code text not null, title text not null, idea text not null, primary key (path_id, lang_code))`
  - `agenda_path_stories (path_id text references agenda_paths(id) on delete cascade, story_id bigint not null, position int not null, primary key (path_id, story_id))`
  - RLS açık; üçünde de `for select using (true)` (diğer içerik tablolarındaki politika biçimiyle aynı, bkz. `story_conversation_variants`). Yazma yalnızca service role.
- Produces (`content/agenda-paths.json`):

```json
{
  "paths": [
    {
      "id": "2027-01-yapay-zeka-ve-is",
      "publishMonth": "2027-01",
      "storyIds": [101, 202, 303, 404, 505],
      "translations": {
        "tr": { "title": "…", "idea": "…" },
        "en": { "title": "…", "idea": "…" },
        "es": { "title": "…", "idea": "…" },
        "de": { "title": "…", "idea": "…" }
      }
    }
  ]
}
```

  İlk commit'te `"paths": []` ile girer; içerik bu planın dışında hazırlanır.
- Produces: `validateAgendaPathsFile(data, { knownStoryIds }) → string[]` (hata listesi; boş dizi = geçerli), `scripts/supabase/import-agenda-paths.mjs` içinden `export` edilir.

- [ ] **Step 1: Başarısız testleri yaz** (`validateAgendaPathsFile`)

```js
const ok = { id: '2027-01-a', publishMonth: '2027-01', storyIds: [1, 2, 3, 4, 5],
  translations: { tr: { title: 'T', idea: 'I' }, en: { title: 'T', idea: 'I' }, es: { title: 'T', idea: 'I' }, de: { title: 'T', idea: 'I' } } };
const known = new Set([1, 2, 3, 4, 5, 6, 7, 8]);

test('geçerli dosya hata vermez', () => {
  expect(validateAgendaPathsFile({ paths: [ok] }, { knownStoryIds: known })).toEqual([]);
});
test('5’ten az ya da 7’den çok hikâye reddedilir', () => {
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4, 5, 6, 7, 8] }] }, { knownStoryIds: known })).toHaveLength(1);
});
test('eksik dil, bilinmeyen hikâye, yinelenen hikâye, bozuk ay, yinelenen id reddedilir', () => {
  const { de, ...threeLangs } = ok.translations;
  expect(validateAgendaPathsFile({ paths: [{ ...ok, translations: threeLangs }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 2, 3, 4, 99] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, storyIds: [1, 1, 2, 3, 4] }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [{ ...ok, publishMonth: '2027-1' }] }, { knownStoryIds: known })).toHaveLength(1);
  expect(validateAgendaPathsFile({ paths: [ok, ok] }, { knownStoryIds: known })).toHaveLength(1);
});
test('aynı aya iki yol reddedilir', () => {
  expect(validateAgendaPathsFile({ paths: [ok, { ...ok, id: '2027-01-b' }] }, { knownStoryIds: known })).toHaveLength(1);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx jest scripts/supabase/__tests__/agendaPathsFile.test.js`
Expected: FAIL (`validateAgendaPathsFile` tanımsız). Jest `scripts/` altını taramıyorsa `package.json` içindeki jest ayarına bu test yolu eklenir.

- [ ] **Step 3: Migration'ı ve `schema.sql` kopyasını yaz** (yukarıdaki Interfaces tanımıyla)

- [ ] **Step 4: `import-agenda-paths.mjs`'i yaz**

`import-content.mjs` ile aynı kullanım: bayraksız çalışınca kuru koşu (yol ve satır sayıları, doğrulama hataları), `--apply` ile yükleme. `knownStoryIds` `assets/albor.db`'den okunur. Doğrulama hatası varsa `--apply` yazmadan çıkar (exit 1). Yükleme sırası: `agenda_paths` upsert, sonra dosyadaki her yol için `agenda_path_translations` ve `agenda_path_stories` satırları silinip yeniden yazılır (hikâye listesinden çıkarılan satır sunucuda kalmasın). Dosyada olmayan yollar sunucudan silinir. En sonda `content_seed_versions('catalog')` bir artırılır (`import-content.mjs:41-45` ile aynı). `createServiceClient` `./lib.mjs`'ten alınır.

- [ ] **Step 5: Testi çalıştır** — Expected: PASS.

- [ ] **Step 6: Kuru koşu**

Run: `node scripts/supabase/import-agenda-paths.mjs`
Expected: `0 paths`, doğrulama hatası yok, ağ çağrısı yok.

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20261219000000_agenda_paths.sql supabase/schema.sql scripts/supabase/import-agenda-paths.mjs scripts/supabase/__tests__/agendaPathsFile.test.js content/agenda-paths.json
git commit -m "Gündem Yolu: Supabase tabloları ve içe aktarma betiği"
```

Migration'ın canlı projeye uygulanması ve `--apply` bu planın adımı değildir; yayın rehberinde (Task 8) anlatılır ve kullanıcı onayı ister.

---

### Task 2: Yerel tablolar, eşitleme ve okuma

**Files:**
- Modify: `src/db/db.js` (tablo oluşturma `content_seed_versions` tanımının yanında, `:160` civarı; okuma fonksiyonu `getParentCategories` yakınında)
- Modify: `src/services/contentSync.js`
- Test: `src/services/__tests__/contentSync.test.js`, `src/db/__tests__/agendaPaths.test.js`

**Interfaces:**
- Consumes: Task 1'in tablo ve kolon adları.
- Produces (yerel SQLite, sunucuyla aynı adlar): `agenda_paths (id TEXT PRIMARY KEY, publish_month TEXT NOT NULL)`, `agenda_path_translations (path_id, lang_code, title, idea, PRIMARY KEY (path_id, lang_code))`, `agenda_path_stories (path_id, story_id INTEGER, position INTEGER, PRIMARY KEY (path_id, story_id))`.
- Produces: `getAgendaPathsForLang(lang = 'tr') → Promise<Array<{ id: string, publishMonth: string, title: string, idea: string, storyIds: string[] }>>` — `publishMonth` artan sırada; `storyIds` `position` sırasıyla, string. İstenen dilde çevirisi olmayan yol listede yer almaz (başka dile düşülmez). Tablolar yoksa ya da sorgu hata verirse `[]` döner.

- [ ] **Step 1: Başarısız testleri yaz**

`contentSync.test.js` içindeki mevcut sahte Supabase'i (`mockRemote`) kullanarak:

```js
test('gündem tabloları yerel tablolara yazılır ve sunucuda silinen yol yerelde de silinir', async () => {
  // mockRemote.agenda_paths = [{ id: 'p1', publish_month: '2027-01' }], translations ve stories satırlarıyla
  // sync → yerelde p1 var
  // mockRemote.agenda_paths = [], sürüm artır, sync → yerelde agenda_paths, _translations, _stories boş
});
test('gündem tablosu sorgusu hata verirse katalog yine eşitlenir', async () => {
  // mockRemote agenda_paths için { error: { message: 'relation does not exist' } } döndürür
  // sync → { changed: true }, hikâyeler yazılmış, yerel gündem tabloları olduğu gibi kalmış
});
```

`agendaPaths.test.js` (`getAgendaPathsForLang`): iki yol, `position` karışık sırada eklenmiş, birinin `de` çevirisi yok →
`getAgendaPathsForLang('tr')` iki yol, `storyIds` sıralı ve string; `getAgendaPathsForLang('de')` tek yol.

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/services/__tests__/contentSync.test.js src/db/__tests__/agendaPaths.test.js`
Expected: FAIL.

- [ ] **Step 3: Yerel tabloları ve `getAgendaPathsForLang`'i `db.js`'e ekle**

Tablolar `CREATE TABLE IF NOT EXISTS` ile, `content_seed_versions` ile aynı başlatma yolunda oluşturulur.

- [ ] **Step 4: `contentSync.js`'i genişlet**

- Üç tablo ayrı bir çağrıda çekilir ve hata yutulur: hata olursa gündem adımı atlanır, katalog eşitlemesi sürer (Review Focus 1). `Promise.all` içindeki mevcut on sorguya eklenmez.
- `fetchAll` bugün `id`'ye göre sıralıyor; `agenda_path_translations` ve `agenda_path_stories` için sıralama kolonu `path_id` olur (`story_conversation_variants` istisnasıyla aynı yerde).
- Yazma mevcut transaction'ın içinde: üç yerel tablo silinir, gelen satırlar `replaceRows` ile yazılır (tablolar tümüyle sunucuya aittir). Gündem çekimi hata verdiyse yerel tablolara dokunulmaz.

- [ ] **Step 5: Testleri çalıştır** — Expected: PASS. Ardından `npm test` — Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/db/db.js src/services/contentSync.js src/services/__tests__/contentSync.test.js src/db/__tests__/agendaPaths.test.js
git commit -m "Gündem Yolu: yerel tablolar ve katalog eşitlemesi"
```

---

### Task 3: `buildAgendaPaths` saf fonksiyonu

**Files:**
- Create: `src/utils/agendaPath.js`
- Test: `src/utils/__tests__/agendaPath.test.js`

**Interfaces:**
- Consumes: Task 2'nin yol biçimi (`{ id, publishMonth, title, idea, storyIds }`); kariyer olayı biçimi (`creditType`/`credit_type`, `storyId`/`story_id`, `localDay`/`local_day`; `homePath.js` içindeki `normalizeEvent` ile aynı alanlar).
- Produces:

```js
/**
 * @param {{ paths: Array, stories: Array, readIds: Set<string>|string[], careerEvents: Array,
 *           canOpen?: (storyId) => boolean, today: string }} input   today: 'YYYY-MM-DD' yerel gün
 * @returns {{ current: AgendaPathView|null, archive: AgendaPathView[], pages: AgendaPathView[] }}
 */
export const buildAgendaPaths = ({ paths = [], stories = [], readIds = new Set(), careerEvents = [], canOpen = () => true, today } = {}) => …

// AgendaPathView:
// { id, title, idea, publishMonth,
//   total: number, readCount: number,
//   stories: Array<{ story, read: boolean }>,   // yol sırasıyla
//   nextStory: story|null,                      // ilk okunmamış ve açılabilir; yoksa ilk okunmamış; hepsi okunduysa null
//   hasDeep: boolean, completed: boolean,
//   completedDay: string|null,                  // 'YYYY-MM-DD'
//   inWindow: boolean }

/** Yeni kazanılan sayfalar: önceki tamamlanmış kümede olmayan VE bugün tamamlanan yollar. */
export const detectNewAgendaPages = (previousCompletedIds, pages, today) → AgendaPathView[]
```

**Kurallar (spec'ten):**
- Okunmuş: hikâye kimliği `readIds` içinde ya da hikâye için H olayı var (kredili olup olmadığına bakılmaz; günlük 3 kredi sınırı okumayı yok saymaz).
- `hasDeep`: yolun herhangi bir hikâyesi için `creditType === 'D'` olayı var.
- `completed`: `readCount === total && hasDeep`.
- `completedDay`: yolun hikâyelerinin her biri için en erken H olayının `localDay`'i ile yol hikâyelerindeki en erken D olayının `localDay`'i arasından en geç olan. H olayı olmayan okunmuş hikâye hesaba katılmaz. `completed` değilse `null`.
- `inWindow`: `completed && completedDay.slice(0, 7) <= publishMonth`.
- Görünürlük: `publishMonth <= today.slice(0, 7)` olmayan (gelecek) yol hiçbir listede yer almaz. Hikâyelerinden biri `stories` içinde bulunmayan yol hiçbir listede yer almaz.
- `current`: `publishMonth === today.slice(0, 7)` olan yol; yoksa `null`.
- `archive`: `publishMonth < today.slice(0, 7)` olan görünür yollar, yeniden eskiye.
- `pages`: görünür ve `completed` yollar (bu ayınki dahil), `completedDay` yeniden eskiye.
- Hikâye kimlikleri string'e çevrilerek karşılaştırılır (`story.story_id`).

- [ ] **Step 1: Başarısız testleri yaz**

Ortak fikstür: `today = '2027-01-15'`; yol `p1` (`publishMonth: '2027-01'`, `storyIds: ['1','2','3','4','5']`); `stories` 1–6 kimlikli; olay üretici `ev(type, storyId, localDay)`.

```js
test('hiç okunmamış: readCount 0, nextStory ilk hikâye, completed false', …);
test('kısmen okunmuş: nextStory ilk okunmamış hikâye', …);
test('açılamayan hikâye atlanır; hepsi kilitliyse ilk okunmamış döner', …);       // canOpen
test('hepsi okunmuş ama D yok: completed false, hasDeep false, nextStory null', …);
test('tamamlanmış, pencere içinde: completedDay son gerekli olayın günü, inWindow true', () => {
  // H: 1..5 → '2027-01-10'..'2027-01-14', D: hikâye 2 → '2027-01-20'
  // beklenen completedDay '2027-01-20', inWindow true
});
test('tamamlanmış, pencere dışında: completedDay 2027-02-03 → inWindow false', …);  // today '2027-02-10', archive'da
test('yayından önce okunmuş hikâyeler sayılır', …);                                  // H olayları 2026-11
test('H olayı olmayan okunmuş hikâye (yalnızca readIds) sayılır ve completedDay’i bozmaz', …);
test('kredi sınırına takılmış H olayı da okuma sayılır', …);                         // aynı gün 4. H
test('eksik hikâyeye işaret eden yol hiçbir listede yok', …);                        // storyIds içinde '99'
test('gelecek ayın yolu görünmez; bu ay yol yoksa current null', …);
test('archive ve pages sıralaması', …);
test('paths boş, careerEvents null, today eksik: çökmez, boş sonuç', …);

test('detectNewAgendaPages: bugün tamamlanan ve önceki kümede olmayan yol döner', …);
test('detectNewAgendaPages: geçmişte tamamlanmış yol sonradan belirse dönmez', …);   // completedDay !== today
test('detectNewAgendaPages: önceki kümede olan yol dönmez', …);
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/utils/__tests__/agendaPath.test.js`
Expected: FAIL.

- [ ] **Step 3: `src/utils/agendaPath.js`'i uygula**

Uygulama ve tarih durumu okumaz; `today` dışarıdan gelir (`buildHomePath` ile aynı sözleşme).

- [ ] **Step 4: Testleri çalıştır** — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/agendaPath.js src/utils/__tests__/agendaPath.test.js
git commit -m "Gündem Yolu: ilerlemeyi hesaplayan buildAgendaPaths"
```

---

### Task 4: Veriyi bağlama ve metin anahtarları

**Files:**
- Modify: `src/context/StoriesContext.js`
- Create: `src/hooks/useAgendaPaths.js`
- Modify: `src/locales/i18n.js` (dört dil bloğu)
- Test: `src/locales/__tests__/localeParity.test.js` (mevcut, değişmez)

**Interfaces:**
- Consumes: `getAgendaPathsForLang` (Task 2), `buildAgendaPaths` (Task 3).
- Produces: `useStories()` değerinde `agendaPaths: Array` — hikâyelerle aynı anda, eşitlemeden sonra yeniden yüklenir; `STORIES_SOURCE !== 'supabase'` iken hep `[]`.
- Produces: `useAgendaPaths({ canOpen } = {}) → { current, archive, pages }` — `useStories` (`agendaPaths`, hikâyeler), `useUserData` (`readCountsByStory`), `useCareerPath` (`enabled`, `careerEvents`) ve `toLocalDay(new Date())` ile `buildAgendaPaths`'i çağırır, `useMemo` ile. Kariyer `enabled` değilse `{ current: null, archive: [], pages: [] }` döner.
- Produces (i18n anahtarları, Türkçe metinler; en/es/de uygulayıcı tarafından aynı anlamla yazılır):

| Anahtar | tr |
|---|---|
| `agenda.title` | `Gündem Yolu` |
| `agenda.thisMonth` | `Bu ayın yolu` |
| `agenda.progress` | `{{read}}/{{total}} hikâye` |
| `agenda.continue` | `Sıradaki hikâyeyi oku` |
| `agenda.needsDeep` | `Bir hikâyede içgörünü kaydet, sayfa senin olsun.` |
| `agenda.completed` | `Sayfa defterinde` |
| `agenda.inWindow` | `Gündemdeyken tamamlandı` |
| `agenda.notebook` | `Defter` |
| `agenda.archive` | `Önceki yollar` |
| `agenda.page.title` | `Deftere yeni bir sayfa` |
| `agenda.page.share` | `Sayfayı paylaş` |
| `agenda.share.text` | `"{{title}}" yolunu tamamladım.` |

- [ ] **Step 1: Anahtarları dört dil bloğuna ekle**

- [ ] **Step 2: `StoriesContext`'e `agendaPaths`'i, ardından `useAgendaPaths`'i ekle**

- [ ] **Step 3: Testleri çalıştır**

Run: `npm test`
Expected: PASS (`localeParity` dahil).

- [ ] **Step 4: Commit**

```bash
git add src/context/StoriesContext.js src/hooks/useAgendaPaths.js src/locales/i18n.js
git commit -m "Gündem Yolu: veriyi bağla, metinleri dört dilde ekle"
```

---

### Task 5: Yolum'da Gündem bölümü

**Files:**
- Create: `src/components/career/AgendaPathSection.js`
- Modify: `src/components/career/CareerPathExperience.js` (yol sekmesinde `CareerMap`'in altına, `:391` civarı)
- Test: `src/components/career/__tests__/AgendaPathSection.test.js`

**Interfaces:**
- Consumes: `useAgendaPaths()` sonucu; `openStoryById` (`CareerPathExperience.js:117`); `CareerSectionHeading`.
- Produces: `<AgendaPathSection agenda={{ current, archive, pages }} onOpenStory={(storyId) => void} onSharePage={(pathView) => void} p={p} />` — sunum bileşeni, bağlam okumaz. `current`, `archive` ve `pages` üçü de boşsa `null` döner.

Bölüm düzeni (spec "Yerleşim > Yolum sekmesi"):
- Başlık: `agenda.title`.
- Bu ayın yolu: tema adı, fikir cümlesi, `agenda.progress`, hikâye satırları (okunmuş işaretli), `agenda.continue` düğmesi → `onOpenStory(nextStory.story_id)`. Hepsi okunmuş ama `hasDeep` değilse `agenda.needsDeep`. Tamamlanmışsa `agenda.completed`, `inWindow` ise `agenda.inWindow`.
- Defter (`agenda.notebook`): `pages` listesi; yalnızca kazanılan sayfalar, boş yuva yok. Sayfaya dokunmak `onSharePage` çağırır.
- Önceki yollar (`agenda.archive`): `archive` içindeki yollar; dokununca yol açılır ve hikâyeleri görünür. Tamamlanmamış arşiv yolu da açılabilir.
- Önizleme modunda (`isPreviewing`) bölüm çizilmez.
- Hikâye açma analitiği: mevcut `source` adlandırmasıyla `career_agenda_path`.

- [ ] **Step 1: Başarısız testleri yaz**

```js
test('üç liste de boşsa hiçbir şey çizmez', …);                      // toJSON() null
test('bu ayın yolu: başlık, ilerleme ve sıradaki hikâye düğmesi; basınca onOpenStory(nextStory kimliği)', …);
test('hepsi okunmuş, D yok: needsDeep metni görünür, düğme yok', …);
test('tamamlanmış ve inWindow: iki işaret de görünür', …);
test('defterde yalnızca kazanılan sayfalar listelenir', …);
test('current null, archive dolu: bu ayın yolu başlığı çizilmez', …);
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/components/career/__tests__/AgendaPathSection.test.js`
Expected: FAIL.

- [ ] **Step 3: `AgendaPathSection`'ı uygula ve `CareerPathExperience`'a bağla**

`onSharePage` Task 7'ye kadar `undefined` geçilir; bileşen bu durumda sayfayı dokunulmaz çizer.

- [ ] **Step 4: Testleri çalıştır**

Run: `npm test`
Expected: PASS (`CareerPathExperience.smoke.test.js` dahil).

- [ ] **Step 5: Commit**

```bash
git add src/components/career/AgendaPathSection.js src/components/career/CareerPathExperience.js src/components/career/__tests__/AgendaPathSection.test.js
git commit -m "Gündem Yolu: Yolum'da Gündem bölümü"
```

---

### Task 6: Ana sayfa kartı

**Files:**
- Create: `src/components/home/HomeAgendaCard.js`
- Modify: `src/screens/HomeHorizon.js` (sıradaki adım kartının hemen altına)
- Modify: `src/screens/HomeScreen.js` (`useAgendaPaths` çağrısı, `HomeHorizon`'a prop)
- Test: `src/components/home/__tests__/HomeAgendaCard.test.js`

**Interfaces:**
- Consumes: `useAgendaPaths({ canOpen })`; `canOpen` `HomeScreen.js:993`'teki ile aynı ifade (`isPremium || canOpenStoryFree(storyId)`); `StoryCover` (`src/components/home/StoryCover.js`); ana sayfanın mevcut hikâye basma işleyicisi (`pressFrom`).
- Produces: `<HomeAgendaCard path={current} onPress={(story) => void} />` — `path` yoksa, `path.completed` ise ya da `path.nextStory` yoksa `null` döner.
- `HomeHorizon` yeni prop: `agendaPath` (`current` ya da `null`).

Kurallar (spec "Yerleşim > Ana sayfa"):
- Tek satırlık kart: `agenda.thisMonth`, tema adı, `agenda.progress`, sıradaki hikâyenin kapağı.
- Dokununca sıradaki hikâye ana sayfanın mevcut işleyicisiyle açılır (`source: 'home_agenda_path'`); kota ve kilit kararı o işleyicide kalır.
- Hiç hikâye okumamış kullanıcıda (`readIds` boş) kart çizilmez; bu koşul `HomeScreen`'de uygulanır (`agendaPath` `null` geçilir).
- Sıradaki adım kartının yerini almaz, ondan sonra gelir.

- [ ] **Step 1: Başarısız testleri yaz**

```js
test('path null: hiçbir şey çizmez', …);
test('path tamamlanmış: hiçbir şey çizmez', …);
test('nextStory yok (hepsi okunmuş, D eksik): hiçbir şey çizmez', …);
test('tema adı ve ilerleme görünür; basınca onPress(nextStory)', …);
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/components/home/__tests__/HomeAgendaCard.test.js`
Expected: FAIL.

- [ ] **Step 3: Kartı uygula, `HomeHorizon` ve `HomeScreen`'e bağla**

- [ ] **Step 4: Testleri çalıştır**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/home/HomeAgendaCard.js src/components/home/__tests__/HomeAgendaCard.test.js src/screens/HomeHorizon.js src/screens/HomeScreen.js
git commit -m "Gündem Yolu: ana sayfa kartı"
```

---

### Task 7: Sayfa kazanma ekranı ve paylaşım

**Files:**
- Create: `src/components/career/AgendaPageModal.js`
- Modify: `src/utils/careerShare.js`
- Modify: `App.js` (`CareerPromotionModal`'ın yanına, `:285`)
- Modify: `src/components/career/CareerPathExperience.js` (`onSharePage` bağlantısı)
- Test: `src/utils/__tests__/careerShare.test.js`, `src/components/career/__tests__/AgendaPageModal.test.js`

**Interfaces:**
- Consumes: `useAgendaPaths()`, `detectNewAgendaPages` (Task 3), `BadgeShareSheet` (Yolum'un mevcut paylaşım yüzeyi), `useUserData().careerTakeaways`.
- Produces: `buildAgendaPageShare({ path, takeaway = null, name, lang }) → achievement` — `buildRankShare`'in döndürdüğü biçimle aynı alanlar, `BadgeShareSheet`'e olduğu gibi verilebilir. Başlık tema adı; metin `agenda.share.text`; `path.inWindow` ise `agenda.inWindow` etiketi; `takeaway` verilmişse kartta gösterilir. Süre iddiası içermez.
- Produces: `<AgendaPageModal />` — prop almaz, `App.js`'e bağlanır.

Davranış:
- İlk hesaplanan `pages` kimlikleri başlangıç kümesi olarak bir `ref`'te tutulur; ekran açılmaz.
- Sonraki her değişimde `detectNewAgendaPages(öncekiKüme, pages, today)` çağrılır. Dönen ilk yol için ekran açılır; küme güncellenir.
- İçerik: `agenda.page.title`, tema adı, fikir cümlesi, okuyucunun o yolun hikâyelerinden birinde kaydettiği içgörü (varsa, en son kaydedilen), `inWindow` işareti, `agenda.page.share` düğmesi, kapat.
- Unvan kazanma ekranı (`unseenPromotions.length > 0`) açıkken beklenir; ikisi üst üste açılmaz.
- Reduce Motion ve ilk odak, `CareerPromotionModal`'daki mevcut kalıpla aynı.
- Yolum'daki defter sayfasına dokunmak (`onSharePage`) aynı `buildAgendaPageShare` çıktısıyla `BadgeShareSheet`'i açar.

- [ ] **Step 1: Başarısız testleri yaz**

```js
// careerShare.test.js
test('buildAgendaPageShare: tema adı başlıkta, inWindow etiketi yalnızca pencere içinde', …);
test('buildAgendaPageShare: takeaway verilirse kartta yer alır, verilmezse alan yok', …);
test('buildAgendaPageShare: dört dilde metin döner', …);

// AgendaPageModal.test.js  (useAgendaPaths sahtelenir)
test('ilk yüklemede tamamlanmış yol varsa ekran açılmaz', …);
test('pages bugün tamamlanan yeni bir yol kazanınca ekran açılır', …);
test('sonradan beliren eski tamamlanma için ekran açılmaz', …);
test('paylaş düğmesi paylaşım yüzeyini açar', …);
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/utils/__tests__/careerShare.test.js src/components/career/__tests__/AgendaPageModal.test.js`
Expected: FAIL.

- [ ] **Step 3: `buildAgendaPageShare`'i, `AgendaPageModal`'ı uygula; `App.js` ve `CareerPathExperience`'a bağla**

- [ ] **Step 4: Testleri çalıştır**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/career/AgendaPageModal.js src/components/career/__tests__/AgendaPageModal.test.js src/utils/careerShare.js src/utils/__tests__/careerShare.test.js src/components/career/CareerPathExperience.js App.js
git commit -m "Gündem Yolu: sayfa kazanma ekranı ve paylaşım"
```

---

### Task 8: Yayın rehberi

**Files:**
- Create: `docs/GUNDEM_YOLU_YAYIN_REHBERI.md`

Rehberin içeriği (hepsi yazılır, yer tutucu bırakılmaz):

1. **Bir kez:** `supabase/migrations/20261219000000_agenda_paths.sql` canlı projeye uygulanır.
2. **Tema seçimi:** spec'teki "Tema seçim kuralları" (sonucu belli olay, fikir olarak söylenebilir, altı ay sonra anlamlı, en az üç ana kategori, dört dilde yayında).
3. **Seçki:** 5–7 hikâye; kota dışında kilitli hikâye alınmaz. `content/agenda-paths.json`'a yol eklenir. `id` biçimi `YYYY-MM-kisa-ad`; bir aya tek yol.
4. **Yeni vaka hikâyesi varsa:** önce hikâye yayınlanır (`import-content.mjs --apply`), sonra yol.
5. **Kuru koşu ve yükleme:** `node scripts/supabase/import-agenda-paths.mjs`, hata yoksa `--apply`. Betik katalog sürümünü artırır; cihazlar sonraki açılışta yolu alır.
6. **Erken yükleme:** gelecek ayın yolu önceden yüklenebilir; `publishMonth` gelene kadar uygulamada görünmez. İlk yayından önce en az üç yol yüklenmiş olur.
7. **Bildirim:** yayın ayının ilk günü, dil başına bir kez, mevcut `notify-new-story` Edge Function'ı elle çağrılır (`supabase/functions/notify-new-story/index.ts` başındaki `curl`). Başlık "Gündem Yolu" karşılığı, gövde tema adı. Hatırlatma bildirimi gönderilmez.
8. **Düzeltme:** yayınlanmış yolun hikâye listesi değiştirilirse okuyucuların ilerlemesi ve "gündemdeyken" işareti yeniden hesaplanır; yayından sonra hikâye çıkarmak ya da eklemek tamamlanmış sayfaları geri alabilir. Yayından sonra yalnızca metin düzeltilir.

- [ ] **Step 1: Rehberi yaz**
- [ ] **Step 2: Commit**

```bash
git add docs/GUNDEM_YOLU_YAYIN_REHBERI.md
git commit -m "Gündem Yolu: yayın rehberi"
```

---

### Task 9: Görsel doğrulama

Tam uygulama Expo web'de paketlenmiyor (reklam kütüphanesi). Önizleme tek ekranlık geçici girişle yapılır; ana sayfa planındaki (2026-12-13) Task 6 ile aynı yöntem.

**Files:** geçici giriş dosyası ve `.claude/launch.json` değişikliği; ikisi de adım 4'te geri alınır, commit edilmez.

- [ ] **Step 1: Geçici giriş dosyası** — `AgendaPathSection`, `HomeAgendaCard` ve `AgendaPageModal`'ın içeriğini sabit fikstürlerle çizen tek ekran.

- [ ] **Step 2: Metro'yu boş bir portta başlat, her durumu aç**

Durumlar: yeni kullanıcı (kart yok), yol başlanmamış, yarıda, hepsi okunmuş ama içgörü yok, tamamlanmış (gündemdeyken), tamamlanmış (pencere dışı), bu ay yol yok ama arşiv dolu, uzun Almanca tema adı. Her biri açık ve koyu temada, genişlik 375 ve < 380.

Kontrol: boş başlık yok; defterde boş yuva yok; ana sayfa kartı sıradaki adım kartından küçük ve ondan sonra; metin taşması yok.

- [ ] **Step 3: Bulunan sorunları düzelt, `npm test` yeniden PASS**

- [ ] **Step 4: Geçici dosyaları sil, `launch.json` değişikliğini geri al**

Run: `git status --short .claude/launch.json` ve geçici dosya yolu
Expected: bu görevden kalan değişiklik yok.

- [ ] **Step 5: Düzeltme yapıldıysa commit** (yalnızca düzeltilen bileşen dosyaları)

---

## Bu planın dışında

- İlk üç temanın (yapay zekâ ve iş, kriz ve güven, dikkat ve odak) hikâye seçkileri ve dört dildeki tema metinleri. İçerik işidir; Task 8'deki rehberle yapılır.
- Migration'ın canlı Supabase'e uygulanması, `--apply` ve bildirim gönderimi. Dışa dönük adımlardır, kullanıcı onayıyla yapılır.
- Fiziksel cihazda QA ve bildirimin gerçek cihazda denenmesi.
- Fener ve defter anlatısı.
