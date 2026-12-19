# Web hikâye ve kitap sayfaları — tasarım

Tarih: 2026-12-12
Durum: onaylandı (2026-12-12). Aynı gün kapsam kullanıcı kararıyla dil başına 100 hikâyeye indirildi; aşağısı güncel hâlidir.

## Amaç ve neden

alborapp.com bugün tek sayfalık bir tanıtım sitesi: 10 kategori × 3 elle yazılmış hikâye kartı ve bekleme listesi formu. Uygulamadaki 1.323 hikâyenin ve 408 kitabın web'de hiçbir karşılığı yok.

Deepstash incelemesinden çıkan en büyük açık bu: onlar her kitap ve fikir için herkese açık, aranabilir sayfa açıyor ve "kitap adı + özet" aramalarından ziyaretçi alıyor.

Sitenin iki işi var ve ikisi de isteniyor:

1. **İkna.** Siteye gelen kişi uygulamanın faydasını görsün. Kullanıcının sözüyle: ziyaretçi mesaj ve ders sayesinde uygulamayı faydalı görür.
2. **Arama.** Kitap ve hikâye adlarıyla arama yapan kişi siteye gelsin.

## Hedefler

- Seçilmiş **100 hikâye** için, 4 dilde (tr, en, es, de), herkese açık ve aranabilir birer sayfa (400 sayfa).
- 10 kategori için, 4 dilde bir kategori sayfası; o kategorinin yayımlanan 10 hikâyesini listeler.
- Ana sayfadaki 30 vitrin kartı kendi hikâye sayfasına bağlanır.
- İçerik elle yazılmaz; uygulamanın veritabanından (`Spark/assets/albor.db`) bir betikle aktarılır.
- Hikâye adresi dil + hikâye numarasından türetilebilir olur (ileride paylaş linki bunu kullanacak).
- Yayımlanan hikâye sayısı sonradan yalnız seçim listesi büyütülerek artırılabilir.

## Hedef dışı

- Tüm kataloğun yayımlanması ve kitap sayfaları. Kitap başına tek hikâye yayımlandığı için kitap sayfası şimdilik anlamsız; katalog genişlerse ayrı iş olarak eklenir.
- Uygulamada değişiklik yok. Paylaş linkinin hikâye sayfasına gitmesi (`src/utils/share.js`) ve universal link (AASA, `assetlinks.json`, `associatedDomains`) ayrı bir iştir ve yeni uygulama sürümü ister.
- Tematik koleksiyon sayfaları, yazar sayfaları, site içi arama.
- Otomatik sayfalar için görsel üretimi.
- Kitap satın alma (affiliate) linkleri.
- Hesap, yorum, okunma sayacı.

## Olmaması gerekenler

- **Kilitli içerik sayfada yer almaz.** Düşünme sorusu, sohbet kartları, ilk dersten sonraki derslerin gövdesi ve 1 dakikalık özet HTML'e ve dışa aktarılan dosyalara hiç yazılmaz. CSS ile gizlemek yetmez.
- **Süre iddiası yok.** "3 dakika" gibi ifade ya da okuma süresi gösterilmez.
- **Kitap kapağı görseli yok.** Telif riski.
- Mevcut ana sayfa, yasal sayfalar ve bekleme listesi formu bozulmaz.

## Kısıtlar

- Site ayrı depoda: `/Users/hoyri/Documents/Projects/Spark-Website`. vinext 0.0.50 (Next 16 App Router API, Vite 8), React 19, Tailwind 4. OpenAI Sites barındırması üzerinde Cloudflare Worker olarak çalışır. `wrangler.jsonc` yok; ayar `vite.config.ts` ve `.openai/hosting.json` içinde.
- **Site derlemede HTML üretmiyor.** `dist/client` içinde hazır HTML yok; her sayfa istek anında Worker'da üretilir. `generateStaticParams` yalnız geçerli parametreleri sınırlar.
- İçerik ham hâliyle dil başına yaklaşık 5 MB, toplam 21 MB. Worker paketine gömülemez (bugünkü `dist/server` 1,5 MB).
- Worker'da `ASSETS` (statik dosyalar) ve `DB` (D1, bekleme listesi) bağlantıları var.
- Supabase uygulamada kapalı (`app.json` → `extra.supabase.enabled: false`); kaynak olarak kullanılamaz.
- Mağaza linkleri henüz yok (`app/site-config.ts` → `storeLinks` ikisi de `null`). Çağrı düğmesi bekleme listesi formudur.

## Veritabanı olguları

Kaynak: `Spark/assets/albor.db` (2026-12-12 ölçümü).

- `stories`: 1.323 satır. 1.313 kitap hikâyesi, 10 vaka (`is_case = 1`).
- `story_translations(story_id, lang_code, title, description, content, …)`: her hikâye 4 dilde var. `content` bayt olarak dönebilir; UTF-8 çözülmeli.
- Kitap eşleşmesi: `stories.book_no = books.list_no`. (`books.id` ile değil.)
- `book_translations(book_id → books.id, lang_code, title, category_name)`: 408 kitap × 4 dil. 180 kitabın adı dile göre değişiyor.
- `books.author` 8 kayıtta boş. Bunlar gerçek kitap değil, vaka grupları (örnek: `list_no = 405`, "Markaların Dersleri").
- Kategoriler: `categories` (10 satır) + `categories_translations(category_id, language, translation)`. **`books.category_id` alt kategori numarasıdır (1–43), ana kategori değil.** Ana kategori `subcategories.categori_id` üzerinden bulunur (uygulamada `src/db/db.js` böyle yapar). Örnek: kitap 210 → alt kategori 16 → kategori 4 (Sağlık).
- Kitap başına hikâye: 76 kitapta 1, 33'te 2, 130'da 3, 40'ta 4, 108'de 5, kalanında 6–12.
- P1 biçiminde olmayan hikâye: tr'de 10, en/es/de'de 25'er. Bunlarda `[[open]]`, `[[story]]`, `[[lessons]]`, `[[pocket]]` bölümleri yok. Türkçedeki 10'u tam olarak 10 vaka hikâyesidir (2401–2410) ve hiçbir dilde P1 değildir. Diğer 15'i (1794–1808; kitap 274, 275, 276) yalnız Türkçede P1'dir.
- Türkçede 197 hikâyenin birden çok dersi var.
- `sensitive = 1` olan 80 hikâye var; uygulama bu alanı kullanmıyor.

İçerik işaretleri (ayrıştırıcı: `Spark/src/utils/storyMarkup.js`, testleri `src/utils/__tests__/storyMarkup.test.js`; kural tablosu `Spark/docs/website-demo-hikayeler.md`):

| İşaret | Anlamı | Web'de |
|---|---|---|
| `[[open]]`, `[[story]]` | Açılış ve anlatı | Açık, tam metin |
| `[[lessons]]` → `$$**Başlık.** gövde$$` | Dersler | İlki açık; diğerlerinin yalnız başlığı |
| `[[pocket]]` → `@@cümle@@` | Cep cümlesi | Açık: "Mesaj" |
| `[[reflect]]` → `&&soru&&` | Düşünme sorusu | Yok |
| `[[use]]` → `%%…%%` | Sohbette kullan | Yok |
| `##…##` | Vurgu | Anlatıda vurgulu gösterilir |
| `~~a :: b~~` | Karşıtlık | Anlatıda karşıtlık olarak gösterilir |

## Yaklaşımlar

**A. Derlemede dışa aktarım, dosyadan okuma (seçilen).** Bir betik veritabanını okur ve yalnız açık kısmı JSON dosyalarına yazar. Dosyalar sitenin statik varlıkları olur. Sayfa, istek anında kendi JSON dosyasını `ASSETS` bağlantısından okuyup üretir.
- Artı: çalışma anında veritabanı yok, en az parça, içerik sürüm denetiminde görünür.
- Eksi: yeni hikâye için yeniden aktarım + deploy gerekir.

**B. D1 veritabanı.** Aynı betik içeriği D1'e yükler; sayfa istek anında sorgular.
- Artı: içerik deploy olmadan güncellenir, dosya sayısı sorunu yok.
- Eksi: şema, migrasyon ve yükleme adımı eklenir; `DB` bugün yalnız bekleme listesi için.

**C. Supabase.** Elendi: uygulamada kapalı, ilk sürüm çevrimdışı.

Kullanıcı A'yı seçti. Konuşmada A "sayfalar derlemede statik üretilir" diye anlatılmıştı; depo incelenince sitenin derlemede HTML üretmediği görüldü. A'nın özü aynı kaldı (veritabanı yok, aktarım + deploy), ama HTML istek anında üretilir. A barındırma sınırına takılırsa B'ye geçilir; aktarım betiği ve sayfa bileşenleri aynı kalır, yalnız okuma katmanı değişir.

## Kullanıcının karar verdikleri

### Hikâye sayfası düzeni

Sıra kullanıcının kararıdır: mesaj ve ders anlatının **üstünde**, vurgulu.

```
Ana sayfa › Sağlık › The Checklist Manifesto

The Checklist Manifesto · Atul Gawande
Basit Bir Kontrol Listesi Kaç Hayat Kurtarabilir?
[özet]

MESAJ  (büyük, italik, kategori renginde şerit)
DERS   (koyu zemin, altın etiket: başlık + gövde)

── HİKÂYE ──
[açılış + anlatı, tam metin]

── UYGULAMADA BU HİKÂYEYLE ──
🔒 Düşünme sorusu
🔒 Sohbette kullan
🔒 Sesli dinleme
[ Bekleme listesine katıl ]
Bu konudaki diğer hikâyeler →
```

Alan eşlemesi:

| Sayfadaki alan | Kaynak |
|---|---|
| Başlık | `story_translations.title` |
| Kitap · yazar | `book_translations.title` · `books.author` |
| Özet | `story_translations.description` |
| Mesaj | `[[pocket]]` içindeki `@@…@@` cümlesi |
| Ders | `[[lessons]]` içindeki ilk `$$…$$`: kalın kısım başlık, kalanı gövde |
| Hikâye | `[[open]]` + `[[story]]` |

Görsel dil ana sayfadaki kartla aynıdır (`app/home/topics.tsx` içindeki `Story` bileşeni, `app/home.css` içindeki `.st .mesaj` ve `.st .ders`). Boyutlar öne çıkan kart (`.feat`) düzeyinde ya da üstünde olur: mesaj en az 27 px, ders başlığı en az 18 px. Mesaj ve ders sayfanın en baskın bloğudur.

Örnek için: hikâye 1701, "Basit Bir Kontrol Listesi Kaç Hayat Kurtarabilir?", The Checklist Manifesto (`list_no = 210`), Atul Gawande, Sağlık.

### Kapsam

Dil başına **100 hikâye** yayımlanır. Kullanıcının gerekçesi: 1.000'den fazla sayfa çok; aramada çıkmak için 100 yeter. Ek gerekçeler: yeni alan adında binlerce otomatik sayfa toplu üretim gibi görünebilir; kataloğun büyük kısmı uygulamaya özel kalır; hangi sayfanın trafik getirdiği görülüp sonra genişletilir.

Seçim kuralı (kullanıcı onayladı):

- 100 farklı kitaptan birer hikâye.
- Her kategoriden 10.
- Ana sayfadaki 30 vitrin hikâyesi listenin içindedir (veritabanında karşılığı bulunanlar).
- Kalanı: kategori içinde, vitrinde olmayan kitaplardan, her kitabın `viral_score` değeri en yüksek hikâyesi alınır; kitaplar bu puana göre sıralanır ve kategori 10'a tamamlanır.
- Seçilen hikâye 4 dilde de P1 biçiminde olmalıdır.
- **Liste yayımlanmadan önce kullanıcıya gösterilir;** kullanıcı değiştirebilir.

`viral_score` 1.313 kitap hikâyesinin hepsinde dolu (24–90).

## Benim kararlarım (kullanıcı görmeli)

Bunlar konuşmada sorulmadı; gerekçesiyle öneriyorum.

1. **Adresler.** Dil ön ekte, yol parçaları İngilizce:
   - Hikâye: `/{dil}/stories/{id}-{slug}`. Slug o dildeki başlıktan türetilir.
   - Kategori: `/{dil}/topics/{anahtar}`. Anahtar İngilizce kategori adından (`finance`, `psychology`, …).
   - `/{dil}/stories/{id}` (slug'sız) kalıcı yönlendirmeyle tam adrese gider. İleride paylaş linki bu biçimi kullanır.
   Gerekçe: mevcut `/tr` ana sayfasının altına doğal oturur; numara adresi kalıcı kılar, başlık değişse de link kırılmaz.
   Bilinen tutarsızlık: yasal sayfalarda dil sonda (`/privacy/tr`) ve ana sayfadaki kategori anahtarları Türkçe (`psikoloji`, `saglik` — `app/home/data.ts`). Yasal sayfa adreslerine dokunulmaz. Kategori adresi için İngilizce anahtar kullanılır; ana sayfadaki Türkçe anahtarla eşleme tablosu tutulur.
   **Bu karar sonradan pahalı değişir:** sayfalar dizine girince ve paylaş linki buna bağlanınca adres değiştirmek yönlendirme ister.
2. **Kitap sayfası yok.** Kitap başına tek hikâye yayımlandığı için kitap sayfası hikâye sayfasının kopyası olurdu. Kitap adı sayfa başlığında geçer; kitap satırı kategori sayfasına bağlanır. `/{dil}/books/{slug}` adresi ileride kullanılmak üzere ayrılmıştır.
3. **Vaka hikâyeleri bu işin dışında.** 10 vakanın hiçbiri P1 biçiminde değil, yani yayımlanacak vaka yok. Yazarı boş 8 kayıt için kitap sayfası, vaka üst satırı ve kategori sayfasındaki vaka listesi şimdi yapılmaz. Vakalar P1'e çevrilince ayrı küçük iş olarak eklenir.
4. **Yalnız 4 dilde de P1 biçiminde olan hikâyeler seçilebilir.** Böylece her sayfanın dört dil karşılığı vardır. Seçim listesindeki bir hikâye herhangi bir dilde kurulamazsa betik hata verip durur; eksik yayın yapmaz.
5. **`sensitive` hikâyeler yayımlanır.** Uygulama bu alana göre bir şey gizlemiyor.
6. **Birden çok dersli hikâyede** ilk ders tam açık; diğer derslerin yalnız başlığı, kilitli satır olarak "Uygulamada" bölümünde listelenir.
7. **Otomatik sayfalarda görsel yok.** Başlık alanı kategori rengiyle sade kalır. Vitrin hikâyelerinde kartın mevcut görseli (`/stories/NN.webp`) kullanılır.
8. **Vitrin kartının metni ana sayfada kalır; hikâye sayfası veritabanı metnini kullanır.** Kartlar veritabanı numarasına bağlı değil; eşleştirme elle yapılır (aşağıda).
9. **Seçim listesi ve aktarılan JSON dosyaları site deposuna işlenir.** Barındırma derlemesi kardeş depodaki veritabanına erişemeyebilir.
10. **Aktarım betiği site deposunda durur**, veritabanı yolunu argüman alır.

## Sayfalar



### Kategori sayfası

- Kategori adı ve ana sayfadaki kısa açıklaması.
- O kategorinin yayımlanan 10 hikâyesi kart olarak: kitap · yazar, hikâye başlığı, özet, mesaj, ders başlığı. Her kart hikâye sayfasına bağlanır. Kart, ana sayfadaki `Story` bileşeninin görselsiz hâlidir (vitrin hikâyesinde görselli).
- Altta bekleme listesi çağrısı.
- Ana sayfadaki kategori bölümleri buraya link verir.

### Arama motoru ayrıntıları

- Her sayfada `canonical` ve 4 dil için `hreflang` + `x-default` (İngilizce). Hikâye slug'ı dile göre değiştiği için her hikâye kaydı 4 adresini tutar.
- `<title>`: `{hikâye başlığı} — {kitap adı} | Albor`. Açıklama: özet.
- Hikâye sayfasında JSON-LD `Article`; `isPartOf` → `Book` (ad, yazar, yayın yılı).
- `app/sitemap.ts` dizinden üretilir: mevcut 9 adres + 400 hikâye + 40 kategori.
- Paylaşım görseli: vitrin hikâyesinde kartın görseli, diğerlerinde sitenin mevcut `og.png` / `og-en.png` dosyası.

## Dışa aktarım

İki betik, ikisi de `albor.db` yolunu girdi alır:

**Seçim betiği** seçim kuralını uygular ve 100 hikâye numarasını bir listeye yazar; yanında kullanıcının okuyacağı tabloyu basar (kategori, kitap, yazar, Türkçe başlık, puan, vitrin mi). Liste elle düzenlenebilir.

**Aktarım betiği** listeyi okur ve yazar:

- **Hikâye dosyası**, dil × hikâye başına bir tane (400 dosya). Yalnız açık alanlar: numara, slug, başlık, özet, kitap bilgisi, kategori, mesaj, ilk ders (başlık + gövde), diğer derslerin başlıkları, anlatı paragrafları (vurgu ve karşıtlık işaretleri ayrıştırılmış), 4 dildeki adresler, varsa vitrin görseli.
- **Dizin dosyası**, dil başına bir tane: kategoriler ve hikâye kartları, numara → slug eşlemesi. Kategori sayfaları, yönlendirme ve site haritası bundan beslenir.

Aktarım betiği:

- Listeyi doğrular: 100 benzersiz hikâye, kitap başına bir, kategori başına 10, vitrin hikâyelerinin hepsi içinde. Tutmuyorsa durur.
- Kilitli alanların çıktıda bulunmadığını kendi içinde doğrular.
- Aynı veritabanından iki kez çalışınca aynı çıktıyı üretir (sıralı, kararlı).

## Sınama

- Mevcut `tests/rendered-html.test.mjs` başlangıç şablonundan kalma: "Your site is taking shape" metnini ve artık olmayan `app/_sites-preview/` klasörünü bekliyor, `ASSETS` için her zaman 404 dönüyor. Bu dosya **yeniden yazılır**; `ASSETS` yerine `dist/client` klasörünü diskten okuyan bir taklit kullanılır. Yeni testler:
  - 1701 hikâye sayfası 4 dilde açılır; başlık, mesaj, ders başlığı ve anlatıdan bir cümle HTML'de bulunur; mesaj + ders bloğu anlatıdan önce gelir.
  - Aynı hikâyenin düşünme sorusu, sohbet kartı metni ve 1 dakikalık özeti HTML'de **bulunmaz**.
  - `/tr/stories/1701` tam adrese yönlenir.
  - `hreflang` satırları ve `canonical` vardır.
  - Listede olmayan bir hikâyenin adresi 404 döner.
  - Kategori sayfası 10 hikâye kartını listeler.
  - Site haritası hikâye ve kategori adreslerini içerir.
  - Ana sayfa, yasal sayfalar ve bekleme listesi formu önceki gibi çalışır.
- Aktarım betiği için: `storyMarkup` ayrıştırma kuralları `Spark/src/utils/__tests__/storyMarkup.test.js` içindeki örneklerle aynı sonucu verir.

## Barındırma riski

Tüm katalogda yaklaşık 1.600 veri dosyası vardı ve barındırma sınırı için ayrı bir deneme adımı planlanmıştı. 100 hikâyeyle dosya sayısı 404'e iniyor; ayrı deneme adımı kaldırıldı.

İçerik okuma yine tek bir modülün arkasında durur (hikâye getir, dizin getir). Sayfalar yalnız bu modülü çağırır; ileride D1'e geçiş yalnız bu modülü değiştirir. Yayına alma kullanıcının işidir.

## Uygulayana bırakılanlar

- JSON dosya düzeni, alan adları ve betiğin dili (depoda Node var; Python da kullanılabilir).
- Slug kuralı (Türkçe, Almanca, İspanyolca harflerin sadeleştirilmesi) ve uzunluk sınırı.
- Bileşen ve CSS yapısı; mevcut `home.css` belirteçleri (`--wine-dark`, `--gold`, `--paper`, kategori rengi `--c`) ve yazı tipleri (Cormorant Garamond, DM Sans) kullanılır.
- Arayüz metinlerinin 4 dildeki karşılıkları ("Mesaj", "Ders", "Hikâye", "Uygulamada bu hikâyeyle", kilitli satır adları). Türkçeleri bu dokümandaki gibidir; süre iddiası içermez.
- 30 vitrin kartının hikâye numarasıyla eşleştirilmesi: kitap ve içerik karşılaştırılarak yapılır. Veritabanında karşılığı bulunmayan kart linksiz kalır ve raporlanır; o kategorinin eksiği puan kuralıyla tamamlanır.
- Önbellek başlıkları.
