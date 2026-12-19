# Gündem Yolu yayın rehberi

Her ay bir Gündem Yolu yayınlamak için adım adım yol. Yol tanımı `content/agenda-paths.json` dosyasında durur, Supabase'e betikle yüklenir ve cihazlara katalog eşitlemesiyle iner. Uygulama güncellemesi gerekmez.

Üç adım canlı projeye dokunur: göç dosyasını uygulamak, `--apply` ile yüklemek ve bildirim göndermek. Üçünü de depo sahibi bilerek, elle yapar. Bu rehberde kendiliğinden çalışan bir adım yok. Kuru koşu ise yalnızca yerel dosyaları okur, ağa çıkmaz.

## Gerekenler

- `.env.local` dosyasında `SUPABASE_SERVICE_ROLE_KEY`. Betikler anahtarı buradan ya da ortam değişkeninden okur. Bu dosya depoya girmez.
- Proje adresi `app.json` içindeki `expo.extra.supabase.url` alanından okunur. `SUPABASE_URL` ortam değişkeni verilirse o kullanılır.
- Betikler `assets/albor.db` dosyasını okur. Hikâye kimlikleri bu dosyaya göre denetlenir.

## Bir kez: tabloları kur

Bu adım yalnızca ilk yoldan önce yapılır.

1. Supabase panelinde SQL Editor'ü aç, `supabase/migrations/20261219000000_agenda_paths.sql` dosyasının içeriğini yapıştırıp çalıştır. (Depodaki öteki şema dosyaları da aynı yolla uygulanıyor.)

   Başarılıysa üç tablo oluşur: `agenda_paths`, `agenda_path_translations`, `agenda_path_stories`. Herkes okuyabilir, yalnızca service role yazabilir.

   Dosya ikinci kez çalıştırılırsa tablolar dokunulmadan kalır ama `create policy` satırları "already exists" hatası verir. Bu hata, göçün daha önce uygulandığını gösterir.

Tablolar yokken uygulama gündem yollarını atlar ve hikâye eşitlemesine devam eder. `--apply` ise ilk yazmada hata verip durur.

## Her ay: yolu yayınla

### 1. Temayı seç

Tema gündemdeki olayın kendisi değil, arkasındaki fikirdir. Şu kuralların hepsine uymalı:

- Olayın sonucu belli olmalı.
- Tema bir cümleyle fikir olarak söylenebilmeli: "X oldu" değil, "X bize şunu gösteriyor".
- Altı ay sonra okunduğunda anlamını korumalı. Koruyamayacak tema seçilmez.
- Seçkide en az üç farklı ana kategoriden hikâye bulunmalı.
- Yolun bütün hikâyeleri dört dilde (tr, en, es, de) yayında olmalı.

### 2. Hikâyeleri seç

Yol 5–7 hikâyeden oluşur. Betik yalnızca sayıyı, tekrarı ve kimliğin `assets/albor.db` içinde olup olmadığını denetler. Şunlara sen bakarsın:

- **Kategori ve dil:** aday kimlikleri aşağıdaki sorguya yaz. `kategori` sütununda en az üç farklı değer, `dil_sayisi` sütununda her satırda `4` görmelisin.
- **Kilit:** ücretsiz okuyucunun günlük kotası dışında kilitli olan hikâye seçkiye alınmaz. Yolun hikâyeleri yalnızca olağan kotaya bağlı olmalı.
- **Cihazda var mı:** bir hikâye okuyucunun cihazında yoksa yol o cihazda hiç görünmez. Ayrıntı 4. adımda.

```bash
sqlite3 -header -column assets/albor.db "SELECT s.id, s.version, s.is_case, c.category_name AS kategori, (SELECT COUNT(DISTINCT st.lang_code) FROM story_translations st WHERE st.story_id = s.id AND st.lang_code IN ('tr','en','es','de') AND COALESCE(st.content, '') <> '') AS dil_sayisi FROM stories s LEFT JOIN books b ON b.list_no = s.book_no LEFT JOIN subcategories sub ON sub.id = b.category_id LEFT JOIN categories c ON c.id = sub.categori_id WHERE s.id IN (1060, 1300, 1320) ORDER BY s.id;"
```

Başarılıysa her aday için bir satır çıkar. Çıkmayan kimlik veritabanında yoktur.

### 3. Yolu dosyaya ekle

`content/agenda-paths.json` dosyasındaki `paths` dizisine yeni bir nesne ekle:

```json
{
  "id": "2027-01-yapay-zeka-ve-is",
  "publishMonth": "2027-01",
  "storyIds": [1060, 1300, 1320, 1061, 1301],
  "translations": {
    "tr": { "title": "…", "idea": "…" },
    "en": { "title": "…", "idea": "…" },
    "es": { "title": "…", "idea": "…" },
    "de": { "title": "…", "idea": "…" }
  }
}
```

- `id` biçimi `YYYY-MM-kisa-ad`. Betik bu biçimi denetlemez, yalnızca boş olmamasına ve tekrarlanmamasına bakar. Yayından sonra `id` değiştirilmez: değişirse eski yol silinir, yenisi baştan kurulur.
- `publishMonth` `YYYY-MM` biçiminde. Bir aya tek yol. Aynı ayda ikinci yol betikte hata verir.
- `storyIds` tam sayı kimliklerdir. Sıra okuma sırasıdır.
- `translations` dört dilin hepsini ister. `title` tema adı, `idea` tek cümlelik fikir. Biri boşsa betik hata verir.

Bu dosya sunucudaki yolların tek kaynağıdır. `--apply` dosyada olmayan yolları sunucudan siler. Bu yüzden eski yolları dosyadan çıkarma, dosyanın en güncel hâliyle çalış ve her yayından sonra depoya kaydet.

### 4. Yeni vaka hikâyesi varsa

Yol tanımı sunucudan iner. Hikâyeler ise cihaza iki yoldan gelir:

- Uygulamayla gelen `assets/albor.db`. Mağazadaki sürümde bulunan her hikâye cihazdadır.
- Katalog eşitlemesi. `scripts/supabase/import-content.mjs --apply` yalnızca `version = 'Opus55'` olan hikâyeleri (ve onların çevirilerini, sohbet varyantlarını) sunucuya yükler.

Şimdiye kadarki vaka hikâyeleri `VAKA1` sürümünde. `import-content.mjs` bunları yüklemez. Mağazadaki uygulamada olmayan bir vaka hikâyesi bu yüzden cihazlara ulaşmaz ve onu içeren yol hiçbir cihazda görünmez. Böyle bir hikâye ancak onu içeren uygulama sürümü yayımlanınca cihaza gelir.

Yeni hikâye `Opus55` sürümündeyse önce hikâyeyi yayınla, sonra yolu. Önce kuru koşu:

```bash
node scripts/supabase/import-content.mjs
```

Başarılıysa tablo başına satır sayıları ve `Nothing written. Re-run with --apply to upload.` çıkar.

Sonra canlı yükleme (depo sahibi yapar):

```bash
node scripts/supabase/import-content.mjs --apply
```

Başarılıysa her tablo için `uploaded …` ve sonunda `catalog version → N` çıkar.

### 5. Kuru koşu

```bash
node scripts/supabase/import-agenda-paths.mjs
```

Başarılıysa şuna benzer bir çıktı gelir:

```
DRY RUN — 3 paths

agenda_paths                     3 rows
agenda_path_translations        12 rows
agenda_path_stories             17 rows

No validation errors.
Nothing written. Re-run with --apply to upload.
```

Hata varsa `N validation error(s):` başlığı altında tek tek yazılır ve betik çıkış kodu 1 ile durur. Örnekler: `5-7 hikâye gerekli, 4 var`, `bilinmeyen hikâye 9999`, `2027-01 ayında başka yol var`, `en title/idea boş`. Hataları dosyada düzeltip kuru koşuyu yeniden çalıştır.

### 6. Yükleme

Kuru koşu hatasızsa depo sahibi yükler:

```bash
node scripts/supabase/import-agenda-paths.mjs --apply
```

Başarılıysa önce kuru koşudaki satırlar, sonra şunlar çıkar:

```
uploaded 3 paths
deleted 0 stale paths

catalog version → N
```

Betik sırasıyla şunu yapar:

1. Dosyadaki her yolu `agenda_paths` tablosuna yazar (varsa günceller).
2. Her yol için çeviri ve hikâye satırlarını siler, dosyadakileri yeniden ekler.
3. Dosyada olmayan yolları sunucudan siler. Bağlı çeviri ve hikâye satırları da gider. Silinen yol sayısı `deleted N stale paths` satırında yazar; beklemediğin bir sayı görürsen dosyayı kontrol et.
4. `content_seed_versions` tablosunda `catalog` sürümünü bir artırır.

**Yarım kalan çalıştırma:** 2. adım işlem (transaction) içinde değil. Betik bir yolun satırlarını silip yenilerini ekleyemeden hata verirse o yol sunucuda çevirisiz ya da hikâyesiz kalır. Böyle bir yol cihazda görünmez. Çözüm komutu yeniden çalıştırmaktır. Hata katalog sürümü artmadan olduysa cihazlar bu yarım hâli sonraki bir katalog artışına kadar almaz. Yine de beklemeden yeniden çalıştır.

### 7. Cihazlar yolu ne zaman görür

Uygulama açıldığında, internet varsa, sunucudaki `catalog` sürümünü cihazdakiyle karşılaştırır. Sunucudaki yeniyse katalogu ve bütün gündem yollarını yeniden çeker. Çevrimdışı açılışta bu iş bağlantı gelince yapılır. Yol cihazda şu koşulların hepsi tutunca görünür:

- Cihazın yerel tarihindeki ay `publishMonth` ayına gelmiş ya da geçmiş olmalı. Yayın ayındaki yol "bu ayın yolu" olarak, önceki aylarınki arşivde görünür.
- Yolun bütün hikâyeleri cihazdaki hikâye listesinde bulunmalı. Biri eksikse yol o cihazda tümüyle gizlenir.
- Yolun uygulama dilinde çevirisi olmalı. Betik dört dili zorunlu tuttuğu için bu koşul kendiliğinden sağlanır.
- Uygulama Supabase kaynağıyla çalışmalı. `EXPO_PUBLIC_STORIES_SOURCE=local` iken Gündem bölümü hiç çizilmez.

### 8. Bildirim

Yayın ayının ilk günü, var olan `notify-new-story` Edge Function'ı elle çağrılır. Bu adımı depo sahibi bilerek yapar. Hatırlatma bildirimi gönderilmez. Fonksiyon canlıda yoksa önce `supabase functions deploy notify-new-story` ile yüklenmesi gerekir.

Çağrı biçimi `supabase/functions/notify-new-story/index.ts` dosyasının başındaki `curl` örneğiyle aynıdır:

```bash
curl -X POST https://<project>.supabase.co/functions/v1/notify-new-story \
  -H "Authorization: Bearer <service_role_key>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Gündem Yolu", "body": "<tema adı>", "lang": "tr"}'
```

Başarılıysa yanıt `{"sent": N, "results": [...]}` olur. Token bulunmazsa `{"sent": 0, "message": "No tokens found"}` döner.

- `title`: uygulamadaki ad. Diller için karşılıkları: tr "Gündem Yolu", en "Topical Path", es "Ruta de actualidad", de "Zeitgeist-Pfad".
- `body`: o dildeki tema adı (`translations.<dil>.title`).
- `lang`: hedef dil.

**Dile göre hedefleme bugün çalışmıyor.** Fonksiyon `lang` değerini `profiles.lang` sütununda arar. Uygulama bu sütunu hiç yazmaz; profil açılırken `tr` değeri girilir. Bu yüzden:

- `"lang": "tr"` profili olan bütün kullanıcıların cihazlarına gider, uygulama dilleri ne olursa olsun. Kullanıcıya bağlı olmayan (`user_id` boş) tokenlara gitmez.
- `"lang": "en"`, `"es"` ya da `"de"` ile eşleşen profil çıkmaz. Fonksiyon bu durumda dil süzgecini bırakır ve bildirimi kayıtlı bütün cihazlara gönderir.

Dil başına dört çağrı yapılırsa okuyucular aynı yol için birden fazla, çoğu başka dilde bildirim alır. Uygulama `profiles.lang` sütununu doldurana kadar dil başına gönderim yapma. Bu ay bildirim gidip gitmeyeceğine depo sahibi karar verir.

## Erken yükleme ve tampon

Gelecek ayların yolları önceden dosyaya eklenip yüklenebilir. Cihazdaki ay `publishMonth` ayına gelene kadar uygulamada görünmez. İlk yayından önce en az üç yol yüklenmiş olur. Böylece bir ayın içeriği gecikirse takvim bozulmaz.

## Yayından sonra düzeltme

Okuyucunun ilerlemesi ayrı bir yerde saklanmaz. Uygulama onu her seferinde yolun güncel hikâye listesinden ve okuyucunun okuma ve kariyer olaylarından yeniden hesaplanır. Defter sayfası, okunan sayı ve "gündemdeyken" işareti de buna dahildir.

"Gündemdeyken" işaretinin kodda anlamı: yolun bütün hikâyeleri okunmuş ve en az birinde derin etkileşim (D) var. Tamamlanma günü, her hikâyenin ilk okunduğu günlerle ilk D gününün en geç olanıdır. Bu günün ayı `publishMonth` ayından sonra değilse işaret verilir. Yayından önce tamamlanan yol da işareti alır.

Bu yüzden:

- **Hikâye eklemek** yolu tamamlamış okuyucunun sayfasını, yeni hikâyeyi okuyana kadar geri alır.
- **Hikâye çıkarmak** tamamlanma gününü ve işareti değiştirebilir. Çıkan hikâye yolun tek D hikâyesiyse sayfa geri alınır.
- **Yolu dosyadan silmek** onu sunucudan ve eşitlemeyle cihazlardan da siler. O yoldan kazanılmış sayfalar da kaybolur.
- **`id` değiştirmek** yolu silip yenisini kurmak demektir.
- **`publishMonth` değiştirmek** gündem penceresini ve işareti değiştirir.

Yayından sonra yalnızca `title` ve `idea` metinleri düzeltilir. Düzeltmeden sonra kuru koşu ve `--apply` adımları yeniden yapılır.
