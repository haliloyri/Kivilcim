# Vaka Hikâyeleri Entegrasyon Planı

Ünlü markalar, kulüpler, kurumlar, kişiler ve tarihî olaylardan ders çıkaran "gerçek vaka" hikâyelerinin Albor'a eklenmesi ve tanıtım aracı olarak kullanılması.

Konu havuzu: [UNLU_VAKA_HIKAYE_KONULARI.md](UNLU_VAKA_HIKAYE_KONULARI.md)

## Hedef

- Vaka hikâyeleri mevcut kategorilerde, kitap hikâyeleriyle aynı akışta görünür.
- Vaka hikâyeleri kategoriden bağımsız bir bayrakla (`is_case`) işaretlenir. Bayrak uygulamada hiçbir yerde gösterilmez; yalnız arka planda filtreleme, sıralama ve analitik için kullanılır.
- Her vaka hikâyesi, ilgili olduğu marka, kulüp, kurum ya da kişi için bir veya daha çok etiket (`brand_tags`) taşır. Etiketler de uygulamada gösterilmez.
- Sosyal medyadaki reel ya da carousel linki, uygulamada doğrudan o hikâyeyi açar.
- Vaka hikâyeleri yeni kullanıcı kazanmak için kullanılır. Kitap hikâyeleriyle aynı ücretsiz kotaya tabidir.

## Kapsam dışı

- Yeni ana kategori ya da ayrı sekme.
- Logo, fotoğraf, film karesi gibi üçüncü taraf görselleri.
- Yaşayan siyasetçiler ve güncel siyasi tartışmalar.
- Mağaza metadata'sında (ad, alt başlık, anahtar kelime, ekran görüntüsü) marka ya da ünlü adı.

## Kararlar

| # | Karar | Durum |
|---|---|---|
| K1 | Vaka hikâyeleri günlük ücretsiz kotaya (`FREE_DAILY_STORY_QUOTA = 3`) sayılsın mı? | **Karar verildi (2026-11-19): kotaya sayılır.** |
| K2 | Ana sayfada oran | **Kabul edildi (2026-11-19):** yaklaşık 5 hikâyede 1 vaka. |
| K3 | Koleksiyon adları | **Kabul edildi (2026-11-19):** "Markaların Dersleri", "Sahadan Dersler", "Tarihten Anlar", "Sahne ve Perde" |
| K4 | İlk parti büyüklüğü | **Kabul edildi (2026-11-19):** 10 hikâye (konu dosyasındaki 10 örnek), 4 dil. |
| K5 | Kaynaklar uygulamada gösterilsin mi? | **Kabul edildi (2026-11-19):** Detay ekranının altında küçük "Kaynaklar" satırı. |

## Mevcut durum (kodda doğrulandı)

- Her hikâye `stories.book_no` ile bir kitaba bağlı. Kategori kitaptan geliyor: `books.category_id` alanı `subcategories` tablosuna, o da `categories` tablosuna bağlanıyor.
- Kart, kaynak satırını `source_book · author` olarak gösteriyor ([StoryCard.js:72](../src/components/StoryCard.js:72)).
- Hikâye sorguları: `getStoriesForLang`, `getStoryByLang`, `searchStoriesForLang` ([db.js](../src/db/db.js)).
- Hazır DB, `DB_VERSION` değeri arttığında baştan kopyalanıyor ([db.js:48](../src/db/db.js:48), şu an `624`).
- Ücretsiz kota mantığı `canOpenStoryFree` ve `consumeFreeRead` içinde ([UserDataContext.js:969](../src/context/UserDataContext.js:969)).
- Paylaşım linki (`?s=&st=&l=`) yalnız referans ve analitik kaydı tutuyor. Hikâyeyi açmıyor ([App.js:68](../App.js:68)).

## Aşamalar

### Aşama 1: İçerik üretimi ve doğrulama

1. Her konu için 4 dilde hikâye, hook, bir dakikalık özet ve sohbet varyantı üret. Mevcut `story-producer` hattını kullan; çıktı staging JSON olsun.
2. Her hikâyeye en az 2 bağımsız kaynak ekle (staging'de `sources` alanı).
3. Staging JSON'da her hikâyeye `is_case: 1` ve `brand_tags` ekle. Etiket kuralları:
   - Küçük harf, ASCII, tire ile ayrılmış kalıcı slug: `kodak`, `netflix`, `blockbuster`, `leicester-city`, `michael-jordan`, `the-beatles`, `decca`, `walt-disney`, `pixar`, `nasa`, `winston-churchill`.
   - Dilden bağımsızdır; 4 dilde aynı etiket kullanılır.
   - Hikâyede birden fazla özne varsa hepsi yazılır (Netflix ve Blockbuster gibi).
   - Etiket listesi bu dosyanın sonundaki "Etiket sözlüğü" bölümünde tutulur. Yeni etiket eklemeden önce sözlüğe bak; aynı özne için ikinci bir yazım açma.
4. Her olguyu `quality-reviewer` ile kaynaklara karşı denetle. Kaynağı tartışmalı alıntıları çıkar.
5. Editör geçişi için `hikaye-editor` çalıştır.

**Doğrulama:** Her hikâyede kaynaklar ve en az bir etiket var. Bütün etiketler sözlükte tanımlı. Denetim raporunda açık bulgu kalmadı.

### Aşama 2: Veri modeli

1. `stories` tablosuna üç kolon ekle:
   - `is_case INTEGER NOT NULL DEFAULT 0`: vaka bayrağı. Kategoriden bağımsızdır; mevcut 1313 hikâye `0` kalır.
   - `brand_tags TEXT`: etiketlerin JSON dizisi, örnek `["netflix","blockbuster"]`. Kitap hikâyelerinde `NULL`.
   - `sources TEXT`: kaynak URL'lerinin JSON dizisi.
2. Bayrak ve etiket hikâye düzeyindedir, kitap düzeyinde değil. Böylece ileride bir kitap hikâyesi de gerçek bir markaya bağlanırsa etiketlenebilir.
3. Etikete göre sorgu örneği (DB araçları, scriptler ve raporlar için):

   ```sql
   SELECT s.id FROM stories s
   WHERE s.is_case = 1
     AND EXISTS (SELECT 1 FROM json_each(s.brand_tags) WHERE value = 'kodak');
   ```

   Not: `json_each` için SQLite JSON1 desteği gerekir. Masaüstündeki `sqlite3` aracında var. Uygulama içinde bu sorgu kullanılacaksa expo-sqlite'ta desteği önce doğrula.
4. Kategori kitaptan geldiği için her vaka koleksiyonu için yine bir `books` satırı aç:
   - `author` boş kalsın.
   - `publish_year` boş kalsın; olay yılı hikâye başlığında ya da açıklamasında geçer.
   - `category_id`, koleksiyonun varsayılan alt kategorisi olsun.
5. Koleksiyon adlarını `book_translations` tablosuna 4 dilde yaz. Kartın kaynak satırında görünen tek şey bu ad olur; bayrak ve etiketler görünmez.
6. Kategori hikâye bazında farklı olmalı. Örnek: Kodak İnovasyon'a, Leicester Strateji'ye girer. Bu durumda iki seçenek var:
   - **(a)** Alt kategori başına bir koleksiyon satırı. Şema değişmez, koleksiyon sayısı artar.
   - **(b)** `stories.sub_category_id` kolonu ve sorgularda `COALESCE(s.sub_category_id, b.category_id)`.

   **Öneri:** (a) ile başla. Koleksiyon sayısı rahatsız ederse (b)'ye geç.
7. `DB_VERSION` değerini artır, yorumuna değişikliği yaz.

**Doğrulama:** `sqlite3 assets/albor.db` ile kontrol et: vaka hikâyelerinde `is_case = 1`, etiketler geçerli JSON, kitap hikâyelerinde `is_case = 0`. Uygulama ilk açılışta yeni DB'yi kopyalasın.

### Aşama 3: Sorgular

1. Üç hikâye sorgusuna `COALESCE(s.is_case, 0) AS is_case`, `s.brand_tags` ve `s.sources` alanlarını ekle. Etiketleri JSON'dan diziye çevir; bozuk JSON'da boş dizi dön.
2. Bu alanlar yalnız arka plan mantığı için uygulamaya gelir: ana sayfa karışımı (Aşama 6), analitik olayları ve derin bağlantı (Aşama 7). Hiçbir bileşen bunları ekrana yazmaz.
3. Arama `brand_tags` alanında yapılmaz. Marka adı zaten başlıkta ya da metinde geçiyor.

**Doğrulama:** `src/db/__tests__` altında sorgu testi ekle ya da mevcut testi güncelle. `is_case` ve `brand_tags` doğru gelmeli; kitap hikâyelerinde `is_case = 0` ve etiket dizisi boş olmalı.

### Aşama 4: Arayüz

1. Bayrak ve etiketler için arayüz değişikliği yok. Vaka hikâyesi kartta ve detayda kitap hikâyesiyle aynı görünür; kaynak satırında koleksiyon adı yazar.
2. **StoryDetailScreen:** K5 onaylanırsa altta "Kaynaklar" satırı olsun; linkler dış tarayıcıda açılsın. Bu satır `sources` doluysa görünür, bayrağa bağlı değildir.
3. **Çeviri:** K5 onaylanırsa `sourcesLabel` metnini `src/locales` altına 4 dilde ekle.

**Doğrulama:** Simülatörde bir vaka hikâyesinin kartını ve detayını aç. Bayrak ya da etiket hiçbir yerde görünmemeli. Kitap hikâyelerinde görünüm değişmemeli.

### Aşama 5: Ücretsiz erişim (K1: kotaya sayılır)

Vaka hikâyeleri kitap hikâyeleriyle aynı kurala tabidir: günlük ücretsiz kotadan düşer, kota bitince paywall açılır. `canOpenStoryFree`, `consumeFreeRead` ve ana sayfadaki kilitli/açık ayrımında kod değişikliği yok.

1. Derin bağlantıyla (Aşama 7) gelen vaka hikâyesi de normal kota akışından geçer. Yeni kullanıcının kotası dolu olduğu için reel'den gelen ilk okuma sorunsuz açılır.
2. Kotası bitmiş kullanıcı linke tıklarsa mevcut paywall ya da reklamla açma akışı çalışır. Paywall'a `source: 'deep_link_case'` gönder; bu huni ayrıca ölçülsün.

**Doğrulama:**
- Kota 0 iken vaka hikâyesi de paywall'a gider (mevcut davranış, regresyon testi).
- Derin bağlantıyla açılan vaka hikâyesi kotadan 1 düşer.

### Aşama 6: Ana sayfa yerleşimi

1. Akışta kabaca her 5 hikâyede bir vaka hikâyesi göster (K2). Vaka hikâyelerini `is_case = 1` ile ayır. Kullanıcının seçtiği kategori dışındaki vakaları gösterme.
2. Onboarding'in "ilk değer" kartı için, seçilen kategoride bir vaka hikâyesi varsa onu tercih et. Bu kart sohbet varyantı dil filtresini kullanıyor; vaka hikâyelerinde 4 dilin tamamı dolu olmalı.

**Doğrulama:** Ana sayfa sıralama testi: belirli bir girdiyle vaka hikâyeleri beklenen sıralara düşmeli.

### Aşama 7: Derin bağlantı

1. `handleIncomingUrl` içinde `st` parametresi varsa, uygulama hazır olduğunda `StoryDetail` ekranını o hikâyeyle aç. Kaynak `deep_link` olsun.
2. Bu davranış referans parametresi `s` olmadan da çalışsın. Reel linkinde referans yok; örnek `albor://?st=123&l=tr&c=reel_kodak`.
3. Yeni kampanya parametresi: `c`. Analitikte yeni event `DEEP_LINK_STORY_OPENED` olsun (`storyId`, `lang`, `campaign`, `isCase`, `brandTags`).
4. Mevcut hikâye açılış ve okuma tamamlama event'lerine de `isCase` ve `brandTags` özelliklerini ekle. Böylece PostHog'da "vaka hikâyeleri" ya da "Kodak hikâyesi" gibi filtreler uygulamada bir şey göstermeden yapılabilir.
5. Uygulama yüklü değilse mağazaya yönlendirme web sitesinin işi; bu repo kapsamında değil (App.js'teki mevcut nota bakın).

**Doğrulama:** Simülatörde `open_url` ile linki aç: soğuk açılışta ve uygulama açıkken doğru hikâye açılmalı.

### Aşama 8: Sosyal medya ve tanıtım

1. Her vaka için `albor-line-art-story` ile reel, `albor-line-art-carousel` ile carousel üret. Açılış cümlesi için `hook-writer` kullan.
2. Çizimde gerçek kişiyi tanınabilir portre ya da karikatür olarak çizme. Sahneyi ve nesneleri öne çıkar: kamera, kadro listesi, kare filtre gibi.
3. Kapanış slaytı: "Dersin tamamı Albor'da" + derin bağlantı (Aşama 7).
4. Açıklama metninde süre iddiası kullanma ("3 dakikada" gibi).
5. PostHog'da kampanya parametresine göre şu huniyi izle: link açılışı, okuma, ikinci hikâye, Premium.

### Aşama 9: Yayın

1. Mağaza ekran görüntüleri ve metadata'da marka ya da ünlü adı olmadığını kontrol et.
2. Sürüm notlarında yalnız "Gerçek olaylardan yeni hikâyeler" gibi genel bir ifade kullan.

## Riskler

| Risk | Önlem |
|---|---|
| Yanlış olgu, gerçek kişi ya da şirket hakkında itibar sorunu | 2 kaynak kuralı, `quality-reviewer` denetimi, kaynak alanı |
| App Store Kural 5.2.1 (marka kullanımı) | Marka adları yalnız hikâye metninde; metadata ve görsellerde yok |
| Kitap uygulaması kimliğinin sulanması | Akışta oran sınırı (K2) |
| Aynı özne için farklı etiket yazımları (`leicester` ve `leicester-city`) | Etiket sözlüğü; Aşama 1 doğrulamasında sözlük dışı etiket reddedilir |
| Kotası bitmiş kullanıcı reel linkinden gelip paywall görür, kötü ilk izlenim | `deep_link_case` kaynağıyla huni ölçümü; oran yüksekse reklamla açma seçeneği öne alınır |

## Sıralama ve bağımlılıklar

- Aşama 1 (içerik) ile Aşama 2-4 (kod) paralel ilerleyebilir.
- Aşama 5 kod değişikliği gerektirmez; Aşama 7 ile birlikte test edilir.
- Aşama 7, Aşama 8'deki linklerden önce bitmeli.
- Aşama 9 en son yapılır.

## Etiket sözlüğü

Her `brand_tags` değeri bu tabloda tanımlı olmalı. Yeni özne eklenirken önce bu tabloya satır eklenir.

| Etiket | Özne | Tür |
|---|---|---|
| `kodak` | Kodak | Marka / firma |
| `netflix` | Netflix | Marka / firma |
| `blockbuster` | Blockbuster | Marka / firma |
| `nokia` | Nokia | Marka / firma |
| `leicester-city` | Leicester City FC | Spor kulübü |
| `michael-jordan` | Michael Jordan | Sporcu |
| `the-beatles` | The Beatles | Sanatçı / müzik |
| `decca` | Decca Records | Marka / firma |
| `walt-disney` | Walt Disney (kişi ve şirket) | Sanatçı / firma |
| `pixar` | Pixar | Film / firma |
| `toy-story` | Toy Story serisi | Film |
| `nasa` | NASA | Kurum |
| `apollo-13` | Apollo 13 görevi | Tarihî olay |
| `winston-churchill` | Winston Churchill | Siyasetçi (tarihî) |
| `gelibolu` | Çanakkale / Gelibolu Harekâtı | Tarihî olay |
