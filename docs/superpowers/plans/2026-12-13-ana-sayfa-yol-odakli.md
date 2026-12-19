# Yol odaklı ana sayfa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keşfet sekmesini, Albor Yolu'nda sıradaki rütbe için eksik olan şartı ve onu kapatan hikâyeyi gösteren bir sayfaya çevirmek.

**Architecture:** Sayfanın tüm kararları tek bir saf fonksiyonda (`buildHomePath`) toplanır; `HomeScreen` veriyi verir, `HomeHorizon` sonucu çizer. Yol kuralları değişmez; yalnızca "bugün yapıldı" bilgisinin görünüm modeline aktarımı düzeltilir. Kapaklar mevcut kategori renk ve çizimlerinden üretilir.

**Tech Stack:** Expo / React Native, JavaScript, Jest (`jest-expo`), `npm test` = `jest --runInBand`.

**Spec:** `docs/superpowers/specs/2026-12-13-ana-sayfa-yol-odakli-design.md`

## Global Constraints

- Rütbe şartları, kredi kuralları ve `RULE_VERSION` değişmez (`src/constants/careerPath.js`, `calculateCareerMetrics`).
- Favori ve ses kaydı ana sayfada önerilmez.
- `StoryDetailScreen`'e yeni route parametresi eklenmez. Kütüphane ve Yolum ekranlarına dokunulmaz.
- Yeni görsel dosyası eklenmez; kapak `getCategoryTheme` + `getCategoryImage` ile üretilir.
- Her yeni metin anahtarı dört dilde (tr, en, es, de) eklenir; `localeParity` testi geçmeli. Metinlerde süre iddiası yok.
- Kota, kilit, önizleme, haftalık bonus kararları `HomeScreen`'de kalır. Akıştaki reklam aralığı (her 5 kart) korunur.
- Açık ve koyu tema; genişlik < 380 için küçük telefon düzeni.
- Çalışma ağacı ilgisiz değişikliklerle dolu. Yeni bir dal açılır; her commit yalnızca o görevin adı geçen dosyalarını ekler (`git add <dosyalar>`, asla `git add -A`).
- Stil: mevcut dosyaların biçimine uyulur, komşu kod "iyileştirilmez".

## Review Focus

1. Yol verisi henüz yüklenmedi ya da bayrak kapalı (`career == null`): sayfa çökmemeli, önerilen okunmamış hikâyeyi göstermeli. → Task 2 testi.
2. Ücretsiz kullanıcının kotası doldu, açılabilir hikâye kalmadı: sıradaki adım kartı kilitli hikâye göstermemeli, Yolum'a yönlenmeli. → Task 2 testi.
3. Bugün 3 hikâye kredisi zaten yazıldı (günlük kredi sınırı): kart yolda ilerletmeyen dördüncü hikâyeyi "sıradaki adım" diye sunmamalı. → Task 2 testi.
4. Kullanıcı tüm ana kategorileri okudu ya da katalog boş: "Yeni kategori dene" ve "Aynı kategoriden devam" boş başlık bırakmadan kaybolmalı. → Task 2 ve Task 5 testleri.
5. Çevrimdışıyken eksik şart "uygulama": kart "Sohbette kullan" önermemeli, sıradaki eksik şarta geçmeli. → Task 2 testi.

---

### Task 1: "Bugün yapıldı" bilgisini görünüm modeline aktar

**Files:**
- Modify: `src/utils/careerProgress.js` (`buildCareerViewModel`)
- Modify: `src/utils/careerNextAction.js` (`buildCareerNextAction`)
- Test: `src/utils/__tests__/careerNextAction.test.js`

**Interfaces:**
- Produces: `career.nextNode.hasMeaningfulActivityToday` olaylardan doğru gelir; `career.nextAction.type === 'today_complete'` ortak rütbelerde de üretilir.

- [ ] **Step 1: Başarısız testleri yaz**

`careerNextAction.test.js` içine iki test. Olayları `src/fixtures/careerScenarios.js` içindeki mevcut olay üreticisiyle kur; `localDay` bugünün yerel günü olsun (`calculateCareerMetrics`'in kullandığı `toLocalDay(new Date())`).

```js
it('ortak rütbede tek eksik aktif günse ve bugün etkinlik varsa today_complete döner', () => {
  // Meraklı (stories 3, categories 2, deepInteractions 1, activeDays 3) için:
  // 3 H (2 farklı kategori) + 1 D olayı, hepsi 2 farklı günde; günlerden biri bugün.
  const vm = buildCareerViewModel({ events, earnedNodes: ['common_first_light'] });
  expect(vm.nextNode.hasMeaningfulActivityToday).toBe(true);
  expect(vm.nextAction).toMatchObject({ type: 'today_complete', targetNodeId: 'common_curious', missingRequirement: 'activeDays' });
});

it('bugün etkinlik yoksa advance döner', () => {
  // aynı olaylar, günlerin hiçbiri bugün değil
  expect(vm.nextNode.hasMeaningfulActivityToday).toBe(false);
  expect(vm.nextAction).toMatchObject({ type: 'advance', missingRequirement: 'activeDays' });
});
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/utils/__tests__/careerNextAction.test.js`
Expected: iki yeni test FAIL (`hasMeaningfulActivityToday` false, tür `advance`).

- [ ] **Step 3: Uygula**

- `buildCareerViewModel`: `events` verildiyse `meaningfulActivityToday` değeri `calculation.hasMeaningfulActivityToday` olur; `events` yoksa parametre olduğu gibi kullanılır.
- `buildCareerNextAction`: `today_complete` kuralı (`missingRequirement === 'activeDays' && node.hasMeaningfulActivityToday`) ortak düğüm için de uygulanır.

- [ ] **Step 4: Testleri çalıştır**

Run: `npx jest src/utils/__tests__/careerNextAction.test.js src/utils/__tests__/careerProgress.test.js src/components/career`
Expected: PASS. Mevcut bir Yolum testi `today_complete` yüzünden kırılırsa beklentiyi yeni davranışa göre güncelle ve commit mesajında belirt.

- [ ] **Step 5: Commit**

```bash
git add src/utils/careerProgress.js src/utils/careerNextAction.js src/utils/__tests__/careerNextAction.test.js
git commit -m "Yol: bugünkü etkinliği görünüm modeline aktar"
```

---

### Task 2: `buildHomePath` saf fonksiyonu

**Files:**
- Create: `src/utils/homePath.js`
- Test: `src/utils/__tests__/homePath.test.js`

**Interfaces:**
- Consumes: Task 1'in `career.nextNode.hasMeaningfulActivityToday` alanı; `career.nextNode.requirementRows[] = { type, current, target, remaining, completed }`; `career.displayedTitle` (i18n anahtarı ya da null); `career.activePath`; `career.nextAction.type`. Olay biçimi: `{ creditType: 'H'|'D'|'U', storyId, categoryId, localDay, occurredAt }` (artan zaman sıralı).
- Produces:

```js
buildHomePath({
  career,           // görünüm modeli ya da null
  careerEvents,     // []
  stories,          // koleksiyon/yayın filtresinden geçmiş TÜM hikâyeler (kategori seçimi uygulanmamış)
  recommended,      // sıralı öneri listesi: personalizedStories, ardından sortedStories (kategori seçimi uygulanmış)
  parentCategories, // [{ id }]
  readIds,          // Set<string> — tamamlanmış hikâye id'leri (sınırsız kaynak)
  canOpen,          // (storyId) => boolean — kullanıcı bu hikâyeyi şimdi açabilir mi
  isOnline,         // boolean
  today,            // yerel gün dizgisi, olaylardaki localDay ile aynı biçim
}) => ({
  header: { titleKey, progress },            // titleKey: string|null, progress: 0..1
  step: { kind, missingRequirement, remaining, story, route },
  sameCategory,                               // { categoryId, stories: Story[] } | null
  newCategories,                              // [{ categoryId, story }] en çok 3
  deepen,                                     // [{ story, action: 'insight'|'conversation' }] en çok 2
})
```

`step.kind` değerleri: `'story' | 'category' | 'insight' | 'conversation' | 'today_complete' | 'choose_path' | 'path_complete' | 'open_path'`. `step.story` hedef hikâye ya da null; `step.route` hikâye yoksa açılacak ekran: `'ProgressTab'` ya da `'CareerPathSelection'`, hikâye varsa null. Hikâyenin kategori kimliği `story.parent_cat_id`'dir.

**Kurallar (testlerle sabitlenir):**

- `header.progress`: `nextNode.requirementRows` üzerinde `min(current / target, 1)` ortalaması; `nextNode` yoksa 1; `career` null ise 0.
- `step` seçimi: `career` null → `kind: 'story'`, önerilen ilk okunmamış açılabilir hikâye. `nextAction.type` `choose_path` → `route: 'CareerPathSelection'`; `path_complete` → `route: 'ProgressTab'`. Aksi halde tamamlanmamış şartlar şu sırayla denenir ve hedefi bulunan ilk şart kazanır: `applications`, `deepInteractions`, `categories`, `stories`, `activeDays`.

| Şart | Atlanma koşulu | Hedef |
|---|---|---|
| `applications` | çevrimdışı, ya da `today` gününde bir U olayı var, ya da aday yok | H olayı olan, U olayı olmayan en son hikâye → `kind: 'conversation'` |
| `deepInteractions` | aday yok | H olayı olan, D olayı olmayan en son hikâye → `kind: 'insight'` |
| `categories` | `today` gününde 3 H olayı var, ya da aday yok | hiç H olayı olmayan bir ana kategoriden, `stories` içinden ilk okunmamış açılabilir hikâye → `kind: 'category'` |
| `stories` | `today` gününde 3 H olayı var, ya da aday yok | `recommended` içinden ilk okunmamış açılabilir hikâye → `kind: 'story'` |
| `activeDays` | — | `nextNode.hasMeaningfulActivityToday` ise `kind: 'today_complete'`, `route: 'ProgressTab'`; değilse `stories` satırının hedefi, `kind: 'story'` |

  Hiçbiri hedef bulamazsa `kind: 'open_path'`, `route: 'ProgressTab'`. `remaining` kazanan şartın `remaining` değeridir. `step.story` her zaman `canOpen` true olan bir hikâyedir.
- `sameCategory`: kategori = son H olayının `categoryId`'si; H olayı yoksa `recommended` içindeki ilk okunmamış hikâyenin kategorisi. Hikâyeler `recommended` içinden o kategorinin okunmamışları, açılabilirler önce, en çok 4. İlk hikâye açılabilir değilse ya da liste boşsa `null`.
- `newCategories`: `parentCategories` sırasıyla, hiç H olayı olmayan ve `readIds`'teki hiçbir hikâyenin kategorisi olmayan kategoriler; her biri için `stories` içinden o kategorinin ilk açılabilir okunmamış hikâyesi. Hikâyesi olmayan kategori atlanır. En çok 3. `recommended`'ın kategori seçimine bağlı değildir.
- `deepen`: H olayı olan hikâyeler, en yeniden eskiye, en çok 2 sonuç. D olayı yoksa `action: 'insight'`. D var ama U yoksa ve `career.activePath` dolu ve `isOnline` ise `action: 'conversation'`. İkisi de varsa atlanır. `step.story` ile aynı hikâye listeye girmez.

- [ ] **Step 1: Başarısız testleri yaz**

`homePath.test.js`. Küçük yardımcılar: `story(id, cat)`, `ev(type, storyId, cat, day)`. Her madde bir `it`:

```js
// header
expect(buildHomePath({ ...base, career: null }).header).toEqual({ titleKey: null, progress: 0 });
// rows: stories 2/3, categories 2/2  → (2/3 + 1) / 2
expect(result.header.progress).toBeCloseTo(0.8333, 3);

// step — spec tablosundaki her durum
expect(step).toMatchObject({ kind: 'story', missingRequirement: 'stories', remaining: 1, route: null });
expect(step.story.story_id).toBe('s3');                       // önerilen ilk okunmamış
expect(step).toMatchObject({ kind: 'category' });  expect(step.story.parent_cat_id).toBe(5);   // okunmamış kategori, seçim dışı
expect(step).toMatchObject({ kind: 'insight' });   expect(step.story.story_id).toBe('s2');     // H var, D yok, en son
expect(step).toMatchObject({ kind: 'conversation' });                                         // yol seçili, çevrimiçi
expect(step).toMatchObject({ kind: 'today_complete', story: null, route: 'ProgressTab' });
expect(step).toMatchObject({ kind: 'choose_path', route: 'CareerPathSelection' });
expect(step).toMatchObject({ kind: 'path_complete', route: 'ProgressTab' });

// Review Focus
it('career null iken önerilen okunmamış hikâyeyi verir', ...);           // kind 'story', story s1
it('açılabilir hikâye yoksa open_path döner, kilitli hikâye vermez', ...); // canOpen: () => false → kind 'open_path', story null
it('bugün 3 H kredisi varsa stories ve categories atlanır', ...);        // eksik: stories + activeDays, bugün aktif → today_complete
it('çevrimdışıyken applications atlanır, sıradaki şarta geçer', ...);    // eksik: applications + stories → kind 'story'
it('bugün U kredisi varsa applications atlanır', ...);

// raflar
expect(sameCategory).toEqual({ categoryId: 3, stories: [s4, s5] });      // son H kategorisi, okunmuşlar hariç
expect(buildHomePath({ ...noEvents }).sameCategory.categoryId).toBe(1);  // önerilen ilk hikâyenin kategorisi
expect(sameCategoryWhenFirstLocked).toBeNull();
expect(newCategories.map((c) => c.categoryId)).toEqual([4, 5, 6]);       // en çok 3, parentCategories sırası
expect(allCategoriesRead.newCategories).toEqual([]);
expect(emptyCatalogue).toMatchObject({ sameCategory: null, newCategories: [], deepen: [] });
expect(deepen).toEqual([{ story: s2, action: 'insight' }, { story: s1, action: 'conversation' }]);
expect(deepenOffline.map((d) => d.action)).toEqual(['insight']);         // conversation çevrimdışı önerilmez
expect(deepen.some((d) => d.story.story_id === step.story.story_id)).toBe(false);
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/utils/__tests__/homePath.test.js`
Expected: FAIL, "Cannot find module '../homePath'".

- [ ] **Step 3: `src/utils/homePath.js` içinde `buildHomePath`'i uygula**

Saf fonksiyon: React, bağlam, tarih çağrısı yok (`today` parametre). `export const buildHomePath`.

- [ ] **Step 4: Testleri çalıştır**

Run: `npx jest src/utils/__tests__/homePath.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/homePath.js src/utils/__tests__/homePath.test.js
git commit -m "Ana sayfa: yol odaklı sayfa modelini hesaplayan buildHomePath"
```

---

### Task 3: Metin anahtarları (dört dil)

**Files:**
- Modify: `src/locales/i18n.js`
- Test: `src/locales/__tests__/localeParity.test.js` (mevcut; değişmez)

**Interfaces:**
- Produces: aşağıdaki anahtarlar tr, en, es, de bloklarında. Yer tutucu biçimi `home_daily_strip_title` anahtarındakiyle aynıdır.

| Anahtar | tr | en |
|---|---|---|
| `homePath.header.start` | Yolun başlıyor | Your path begins |
| `homePath.header.open` | Yolumu aç | Open my path |
| `homePath.step.label` | Sıradaki adım | Next step |
| `homePath.step.stories` | {{rank}} için {{count}} hikâye kaldı | {{count}} more stories to {{rank}} |
| `homePath.step.categories` | {{rank}} için {{count}} yeni kategori kaldı | {{count}} new categories to {{rank}} |
| `homePath.step.insight` | {{rank}} için {{count}} içgörü kaldı | {{count}} more insights to {{rank}} |
| `homePath.step.conversation` | {{rank}} için {{count}} kez sohbette kullan | Use {{count}} more in conversation to reach {{rank}} |
| `homePath.step.activeDay` | Bugün bir hikâye yeterli | One story is enough today |
| `homePath.step.todayComplete` | Bugünkü adım tamam, yarın devam | Today's step is done. Back tomorrow |
| `homePath.step.openPath` | Yolunda sıradaki şartlara bak | See what your path needs next |
| `homePath.step.ctaRead` | Oku | Read |
| `homePath.step.ctaInsight` | İçgörünü kaydet | Save your insight |
| `homePath.step.ctaConversation` | Sohbette kullan | Use in conversation |
| `homePath.daily` | Bugün {{done}}/{{total}} | Today {{done}}/{{total}} |
| `homePath.sameCategory.title` | {{category}} içinde devam et | More in {{category}} |
| `homePath.newCategory.title` | Yeni bir kategori dene | Try a new category |
| `homePath.deepen.title` | Bir hikâyeyi derinleştir | Go deeper on a story |
| `homePath.feed.title` | Tüm kategoriler | All categories |

`choose_path` ve `path_complete` için mevcut `careerAction.choosePath.*` ve `careerAction.pathComplete.*` anahtarları kullanılır; yenisi eklenmez. es ve de metinlerini aynı anlamla yaz.

- [ ] **Step 1: Anahtarları dört dil bloğuna ekle**
- [ ] **Step 2: Testi çalıştır**

Run: `npx jest src/locales`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/locales/i18n.js
git commit -m "Ana sayfa: yol odaklı sayfa metinleri (tr/en/es/de)"
```

---

### Task 4: `StoryCover` bileşeni

**Files:**
- Create: `src/components/home/StoryCover.js`
- Test: `src/components/home/__tests__/StoryCover.test.js`

**Interfaces:**
- Produces: `<StoryCover story={story} categoryLabel={string} width={number} height={number} locked={boolean} showTitle={boolean} />`. Varsayılanlar: `locked=false`, `showTitle=true`.

Zemin `getCategoryTheme(story.parent_cat || story.cat, isDark).strongBackgroundColor`; çizim `getCategoryImage(...)` (kaynak null ise yalnızca zemin); `showTitle` ise başlık en çok 3 satır, renk `getCategoryTheme(...).textColor`. `locked` ise sağ üstte `lock-closed` ikonu; kapak soluklaştırılmaz. Bileşen dokunma almaz, erişilebilirlik ağacından gizlidir (etiketi saran kart taşır).

- [ ] **Step 1: Başarısız testi yaz**

`react-test-renderer` ile, `ThemeProvider` içinde (mevcut `NativeAdCard.test.js` kurulumunu örnek al):

```js
it('başlığı ve kilit işaretini çizer', () => {
  // locked → içinde name="lock-closed" olan bir Ionicons var; başlık metni ağaçta
});
it('kilitsizken kilit işareti yok', ...);
it('kategori çizimi olmayan hikâyede çökmeden zemini çizer', ...);   // parent_cat: 'bilinmeyen'
it('showTitle=false iken başlık metni ağaçta yok', ...);
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx jest src/components/home`
Expected: FAIL, modül yok.

- [ ] **Step 3: `StoryCover`'ı uygula**
- [ ] **Step 4: Testi çalıştır** — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/components/home/StoryCover.js src/components/home/__tests__/StoryCover.test.js
git commit -m "Ana sayfa: kategoriden üretilen hikâye kapağı"
```

---

### Task 5: `HomeHorizon`'u yeni yapıya çevir ve `HomeScreen`'e bağla

**Files:**
- Modify: `src/screens/HomeHorizon.js`
- Create: `src/components/home/HomePathSections.js` (başlık, sıradaki adım kartı, devam şeridi, raflar)
- Modify: `src/screens/HomeScreen.js` (`HomeHorizon`'a verilen prop'lar, `openPrimaryHomeAction` yerine geçen işleyici)
- Test: `src/screens/__tests__/HomeHorizon.test.js`

**Interfaces:**
- Consumes: `buildHomePath` (Task 2), `StoryCover` (Task 4), Task 3 anahtarları.
- Produces: `HomeHorizon` prop'ları:
  - Kalkar: `greeting`, `primaryAction`, `onPrimaryAction`.
  - Eklenir: `homePath` (`buildHomePath` sonucu), `nextRankTitle` (string — `t(career.nextNode.titleKey)` ya da `''`), `onOpenPath` (`() => void`, Yolum'u açar), `onStepPress` (`() => void`), `isLocked` (`(storyId) => boolean`).
  - Aynen kalır: `navigation, streak, loading, isOffline, resumeItem, openStory, getCategoryLabel, doneCount, dailyTarget, defaultMinutes, categories, activeFilter, onSelectFilter, entries, hasStories, checkIfRead, onLockedPress, onLoadMore, isFetchingMore`.

**`HomeScreen` tarafı:**
- `const { careerEvents } = useCareerPath()` ve `readCountsByStory` (`useUserData`) okunur.
- `homePath = useMemo(() => buildHomePath({ career: careerHomeEnabled ? career : null, careerEvents, stories: <kategori seçimi uygulanmadan önceki filtrelenmiş liste>, recommended: [...personalizedStories, ...sortedStories] (tekrarsız), parentCategories, readIds: readCountsByStory'de sayısı > 0 olanlar + history, canOpen: (id) => isPremium || canOpenStoryFree(id), isOnline: !isOffline, today: toLocalDay(new Date()) }))`.
- `onStepPress`: `step.story` varsa `openStory(step.story, { source: 'home_path_step' })`; yoksa `navigation.navigate(step.route)`. `route === 'ProgressTab'` ve `career.nextAction.targetNodeId` doluysa önce `requestConditions(targetNodeId)`.
- Raflardan açılan hikâyelerin `source` değerleri: `home_path_same_category`, `home_path_new_category`, `home_path_deepen`. Kilitli karta dokunmak `onLockedPress('home_path_shelf', storyId)` çağırır.
- `primaryHomeAction` ve `openPrimaryHomeAction` yalnızca eski (çizilmeyen) dal tarafından kullanılıyorsa yerinde bırakılır; silinmez.

**`HomeHorizon` düzeni (yukarıdan aşağıya; verisi olmayan bölüm çizilmez):**

1. Başlık: solda rütbe adı (`t(homePath.header.titleKey)`, null ise `homePath.header.start`) ve altında `header.progress` genişliğinde çizgi; tümü `onOpenPath`'e basılabilir, erişilebilirlik etiketi `homePath.header.open`. Sağda arama düğmesi (`navigation.navigate('Search')`, etiket `searchInputAccessibility`) ve seri hapı (yalnızca `streak > 0`). Marka işareti, "Albor" yazısı, selamlama, `homeStudioTitle`, `homeStudioSubtitle` ve arama çubuğu kalkar.
2. Çevrimdışı notu (mevcut).
3. Sıradaki adım kartı: etiket `homePath.step.label`; metin `step.kind`'e göre Task 3 anahtarı (`rank` = `nextRankTitle`, `count` = `step.remaining`); `step.story` varsa `StoryCover` + başlık + kategori + süre; düğme metni `story|category` → `ctaRead`, `insight` → `ctaInsight`, `conversation` → `ctaConversation`, hikâyesiz durumlarda `homePath.header.open` (`choose_path` için `careerAction.choosePath.cta`). Kartın altında `homePath.daily` satırı. Yüklenirken mevcut iskelet.
4. Devam şeridi: `resumeItem` varsa başlık, kalan süre, ilerleme çizgisi; `openStory(story, { source: 'home_resume' })`.
5. Aynı kategoriden devam: `homePath.sameCategory` varsa yatay raf, kart = `StoryCover` + süre.
6. Yeni kategori dene: `homePath.newCategories.length > 0` ise her biri kategori adı + tek hikâye kartı.
7. Bir hikâyeyi derinleştir: `homePath.deepen.length > 0` ise satırlar; her satırda `action`'a göre `ctaInsight` ya da `ctaConversation`.
8. Kategori hapları ve akış: bölüm başlığı `homePath.feed.title`; `renderStory` içindeki ikon kutusu (`storyMark`) yerine `StoryCover` (`showTitle={false}`, küçük), kilitli türlerde `locked`. Durum hapı, destek metni, reklam yerleşimi ve dokunma davranışı aynen kalır.

Ayrı "bugün" ilerleme kartı (`progressCard`) kalkar. Kullanılmayan stiller ve i18n çağrıları `HomeHorizon.js`'ten silinir (i18n anahtarlarının kendisi kalır).

- [ ] **Step 1: Başarısız testleri yaz**

`HomeHorizon.test.js`: `react-test-renderer`, `ThemeProvider` + `SafeAreaProvider` + bir navigator sarmalayıcı (`useIsFocused` için); `NativeAdCard` mock'lanır. `homePath` nesneleri elle kurulur.

```js
it('selamlama ve arama çubuğu yok, rütbe adı ve arama düğmesi var', ...);
it('hikâyeli adımda karta basınca onStepPress çağrılır', ...);
it('today_complete adımında kapak yok, düğme Yolum metnini taşır', ...);
it('sameCategory null, newCategories ve deepen boşken bölüm başlıkları ağaçta yok', ...);   // Review Focus 4
it('resumeItem varken devam şeridi ve sıradaki adım kartı birlikte görünür', ...);
it('raftaki kilitli karta basınca onLockedPress çağrılır, openStory çağrılmaz', ...);
it('akışta her 5 karttan sonra reklam yuvası kalır', ...);   // entries içinde reklam yuvası olan girdiyle
```

- [ ] **Step 2: Testleri çalıştır, başarısız olduğunu gör**

Run: `npx jest src/screens/__tests__/HomeHorizon.test.js`
Expected: FAIL.

- [ ] **Step 3: `HomePathSections.js` bileşenlerini ve `HomeHorizon` düzenini uygula**
- [ ] **Step 4: `HomeScreen` bağlantısını uygula**
- [ ] **Step 5: Tüm testleri çalıştır**

Run: `npm test`
Expected: PASS, kırılan test yok.

- [ ] **Step 6: Commit**

```bash
git add src/screens/HomeHorizon.js src/screens/HomeScreen.js src/components/home/HomePathSections.js src/screens/__tests__/HomeHorizon.test.js
git commit -m "Ana sayfa: yol odaklı düzen"
```

---

### Task 6: Görsel doğrulama

**Files:**
- Create (geçici, commit edilmez): `preview-home/entry.js`
- Modify (geçici, geri alınır): `.claude/launch.json`

Tam uygulama Expo web'de paketlenmez. `HomeHorizon` tek başına paketlenir.

- [ ] **Step 1: Geçici giriş dosyası**

`preview-home/entry.js`: `SafeAreaProvider` + `ThemeProvider` + navigator içinde `HomeHorizon`'u örnek prop'larla çizer. Sorgu parametresi `?state=` şu durumları seçer: `new` (hiç okumamış, `career` null olmayan ilk rütbe), `choose_path`, `quota_full` (ücretsiz, raflarda kilitli kartlar), `premium`, `offline`, `today_complete`. Dil ve tema `localStorage.lang`, `localStorage.themeMode` ile.

- [ ] **Step 2: Metro'yu boş bir portta başlat, her durumu aç**

Her durum için açık ve koyu tema, 375 genişlik ve 430 genişlik. Bakılacaklar: boş bölüm başlığı yok; metin taşması yok (de en uzun dil); kapak üstündeki başlık okunaklı; kilitli kart soluk değil.

- [ ] **Step 3: Bulunan sorunları düzelt, `npm test` yeniden PASS**
- [ ] **Step 4: Geçici dosyaları sil, `launch.json` değişikliğini geri al**

Run: `git status --short preview-home .claude/launch.json`
Expected: bu işe ait satır yok.

- [ ] **Step 5: Düzeltme yapıldıysa commit**

```bash
git add src/screens/HomeHorizon.js src/components/home
git commit -m "Ana sayfa: görsel doğrulama düzeltmeleri"
```

Not: tam uygulama içinde (gerçek veri, kota, reklam) kontrol bir simülatör ya da cihaz derlemesi ister; bu plan onu kapsamaz.
