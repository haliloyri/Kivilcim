# Gündem Yolu yayın rehberi

Her ay bir Gündem Yolu yayınlamak için adım adım yol. Yol tanımı `content/agenda-paths.json` dosyasında durur, Supabase'e betikle yüklenir ve cihazlara katalog eşitlemesiyle iner. Uygulama güncellemesi gerekmez.

Şu işler canlı projeye dokunur ve hepsini depo sahibi bilerek, elle yapar:

- migration dosyasını uygulamak,
- `import-content.mjs --apply` ile hikâye yüklemek (katalog sürümünü de artırır),
- `import-agenda-paths.mjs --apply` ile yolları yüklemek (katalog sürümünü de artırır),
- `notify-new-story` fonksiyonunu deploy etmek,
- bildirim göndermek.

Bu rehberde kendiliğinden çalışan bir adım yok. Kuru koşular yalnızca yerel dosyaları okur, ağa çıkmaz.

## Gerekenler

- `.env.local` dosyasında `SUPABASE_SERVICE_ROLE_KEY`. Betikler anahtarı buradan ya da ortam değişkeninden okur. Bu dosya depoya girmez.
- Proje adresi `app.json` içindeki `expo.extra.supabase.url` alanından okunur. `SUPABASE_URL` ortam değişkeni verilirse o kullanılır.
- Betikler `assets/albor.db` dosyasını okur. Hikâye kimlikleri bu dosyaya göre denetlenir.

## Bir kez: tabloları kur

Bu adım yalnızca ilk yoldan önce yapılır.

1. Supabase panelinde SQL Editor'ü aç, `supabase/migrations/20261219000000_agenda_paths.sql` dosyasının içeriğini yapıştırıp çalıştır. (Depodaki öteki şema dosyaları da aynı yolla uygulanıyor.)

   Başarılıysa üç tablo oluşur: `agenda_paths`, `agenda_path_translations`, `agenda_path_stories`. Herkes okuyabilir, yalnızca service role yazabilir.

   Dosya ikinci kez çalıştırılırsa tablolar dokunulmadan kalır ama `create policy` satırları "already exists" hatası verir. Bu hata, migration dosyasının daha önce uygulandığını gösterir.

Tablolar yokken uygulama gündem yollarını atlar ve hikâye eşitlemesine devam eder. `--apply` ise ilk yazmada hata verip durur.

## Bir kez: ilk sürüm mağazaya çıktıktan sonra

Cihaz katalogu yalnızca sunucudaki `catalog` sürümü cihazdakinden büyükse çeker (`src/services/contentSync.js`). Gündem tabloları ise cihazda ancak bu özelliği içeren uygulama sürümüyle oluşur.

Eski sürümle eşitlenmiş bir cihaz yeni sürüme geçtiğinde gündem tabloları boştur, ama cihazdaki `catalog` sürümü sunucudakiyle aynıdır. Bu yüzden sürümden önce yüklenen yollar o cihazda bir sonraki sürüm artışına kadar görünmez. Yeni sürüm `src/db/db.js` içindeki `DB_VERSION` değerini artırıyorsa cihazın veritabanı uygulamayla gelen dosyadan yeniden kurulur ve eşitleme baştan yapılır; açık o zaman oluşmaz. Yine de bu duruma güvenme.

Bu özelliği içeren ilk uygulama sürümü mağazalarda yayına girdikten sonra yükleme komutunu bir kez yeniden çalıştır. Komut `catalog` sürümünü artırır ve bütün cihazlar yolları çeker. Bu, depo sahibinin bilerek yaptığı bir adımdır:

```bash
node scripts/supabase/import-agenda-paths.mjs --apply
```

Çalıştırmadan önce 6. adımdaki denetimleri yap.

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
- **Kilit:** ücretsiz okuyucunun günlük kotası dışında kilitli olan hikâye seçkiye alınmaz. Bugün kodda kota dışında bir hikâye kilidi yok: ücretsiz okuyucu için tek sınır günlük kotadır. Bu kural şimdilik kendiliğinden sağlanır.
- **Mağazadaki sürümde var mı:** bir hikâye okuyucunun cihazında yoksa yol o cihazda hiç görünmez. Betik yerel `assets/albor.db` içindeki her kimliği kabul eder. Mağazaya çıkmamış bir hikâyeyle kurulan yol denetimden geçer, yüklenir ve hiçbir cihazda görünmez. Tek istisna, `import-content.mjs --apply` ile sunucuya yüklenmiş, vaka olmayan `Opus55` hikâyeleridir; bunlar eşitlemeyle cihaza iner. Bunu aşağıdaki ikinci sorguyla denetle. Ayrıntı 4. adımda.

```bash
sqlite3 -header -column assets/albor.db "SELECT s.id, s.version, s.is_case, c.category_name AS kategori, (SELECT COUNT(DISTINCT st.lang_code) FROM story_translations st WHERE st.story_id = s.id AND st.lang_code IN ('tr','en','es','de') AND COALESCE(st.content, '') <> '') AS dil_sayisi FROM stories s LEFT JOIN books b ON b.list_no = s.book_no LEFT JOIN subcategories sub ON sub.id = b.category_id LEFT JOIN categories c ON c.id = sub.categori_id WHERE s.id IN (1060, 1300, 1320) ORDER BY s.id;"
```

Başarılıysa her aday için bir satır çıkar. Çıkmayan kimlik veritabanında yoktur.

Mağazadaki sürümü denetlemek için o sürümün derlendiği commit'teki `assets/albor.db` dosyasını geçici bir yere çıkar. `<sürüm-commit>` yerine o commit'in kimliğini ya da sürüm etiketini yaz:

```bash
git show <sürüm-commit>:assets/albor.db > /tmp/albor-surum.db
```

Sonra adayları o dosyada ara:

```bash
sqlite3 /tmp/albor-surum.db "SELECT id FROM stories WHERE id IN (1060, 1300, 1320) ORDER BY id;"
```

Başarılıysa her aday kimliği listede çıkar. Çıkmayan hikâye mağazadaki sürümde yoktur ve yolu o sürümü kullanan cihazlarda gizler. Hikâye vaka olmayan bir `Opus55` hikâyesiyse ve `import-content.mjs --apply` ile yüklendiyse durum farklıdır: eşitlemeyle cihaza iner ve yolu gizlemez.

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

Şimdiye kadarki vaka hikâyeleri `VAKA1` sürümünde. `import-content.mjs` bunları yüklemez. Mağazadaki uygulamada olmayan bir vaka hikâyesi bu yüzden cihazlara ulaşmaz ve onu içeren yol hiçbir cihazda görünmez. **Bugün yeni bir vaka hikâyesi cihaza yalnızca onu içeren bir uygulama sürümüyle gelir.**

Vaka hikâyesini yüklensin diye `Opus55` sürümüne çevirme. Eşitleme `is_case`, `sources` ve `brand_tags` alanlarını taşımaz. Hikâye cihaza vaka işareti ve kaynakları olmadan, sıradan hikâye olarak iner.

Aşağıdaki yol yalnızca vaka olmayan, `Opus55` sürümündeki yeni hikâyeler içindir. Önce hikâyeyi yayınla, sonra yolu. Önce kuru koşu:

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

### 6. Yüklemeden önce: dosya güncel mi

`--apply` dosyada olmayan her yolu sunucudan siler. Eski ya da başka bir daldaki dosyayla çalıştırılırsa yayınlanmış yollar silinir. Örneğin dosyanın ilk hâli `"paths": []` idi; o hâliyle `--apply` sunucudaki bütün yolları siler. Silme, `deleted N stale paths` satırı yazılmadan önce yapılmış olur. Bu yüzden yüklemeden önce iki şeyi denetle.

Önce dosyanın ana daldaki son hâlinden farkına bak. Uzak depodaki son hâli çek:

```bash
git fetch origin
```

Sonra farka bak:

```bash
git diff origin/main -- content/agenda-paths.json
```

Bu dal ana dala birleştirilene kadar dosya `main` üzerinde yoktur. O zamana kadar fark dosyanın tamamını eklenmiş olarak gösterir.

Başarılıysa fark yalnızca bu ay eklediğin yolu gösterir. Başka bir yolun silindiğini ya da değiştiğini görürsen durup nedenini bul.

Sonra Supabase panelindeki SQL Editor'de sunucudaki yol sayısına bak. Bu sorgu yalnızca okur:

```sql
select count(*) from agenda_paths;
```

Kuru koşunun ilk satırındaki `DRY RUN — N paths` sayısı, sunucudaki sayıyla bu sefer eklediğin yol sayısının toplamı olmalı. Her ay bir yol ekliyorsan bir fazlası, yalnızca metin düzeltiyorsan aynısı. Tutmuyorsa `--apply` çalıştırma.

**Yanlışlıkla silinen yol:** okuyucunun ilerlemesi ayrı saklanmadığı için sayfalar yok olmaz, yalnızca görünmez olur. Yolun bütün girdisini (aynı `id`, `publishMonth` ve `storyIds`) git geçmişinden dosyaya geri koy ve `--apply` adımını yeniden çalıştır. Cihazlar eşitlendiğinde kazanılmış sayfalar geri gelir.

### 7. Yükleme

Kuru koşu hatasızsa ve 6. adımdaki denetimler tutuyorsa depo sahibi yükler:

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
3. Dosyada olmayan yolları sunucudan siler. Bağlı çeviri ve hikâye satırları da gider. Silinen yol sayısı `deleted N stale paths` satırında yazar. Bu satır silmeden sonra yazılır; korumayı 6. adım sağlar. Burada `0` dışında bir sayı görürsen 6. adımdaki kurtarma yolunu izle.
4. `content_seed_versions` tablosunda `catalog` sürümünü bir artırır.

**Yarım kalan çalıştırma:** 2. adım işlem (transaction) içinde değil. Betik bir yolun satırlarını silip yenilerini ekleyemeden hata verirse o yol sunucuda çevirisiz ya da hikâyesiz kalır. Böyle bir yol cihazda görünmez. Çözüm komutu yeniden çalıştırmaktır. Hata katalog sürümü artmadan olduysa cihazlar bu yarım hâli sonraki bir katalog artışına kadar almaz. Yine de beklemeden yeniden çalıştır.

### 8. Cihazlar yolu ne zaman görür

Uygulama açıldığında, internet varsa, sunucudaki `catalog` sürümünü cihazdakiyle karşılaştırır. Sunucudaki yeniyse katalogu ve bütün gündem yollarını yeniden çeker. Uygulama dili değiştiğinde de aynı denetim yapılır. Çevrimdışı açılışta bu iş bağlantı gelince yapılır. Yol cihazda şu koşulların hepsi tutunca görünür:

- Cihazın yerel tarihindeki ay `publishMonth` ayına gelmiş ya da geçmiş olmalı. Yayın ayındaki yol "bu ayın yolu" olarak, önceki aylarınki arşivde görünür.
- Yolun bütün hikâyeleri cihazdaki hikâye listesinde bulunmalı. Biri eksikse yol o cihazda tümüyle gizlenir.
- Yolun uygulama dilinde çevirisi olmalı. Betik dört dili zorunlu tuttuğu için bu koşul kendiliğinden sağlanır.
- Uygulama Supabase kaynağıyla çalışmalı. `EXPO_PUBLIC_STORIES_SOURCE=local` iken Gündem bölümü hiç çizilmez.
- Okuma Yolu özelliği açık olmalı. Derlemede `EXPO_PUBLIC_CAREER_PATH_V1` değeri `false` yapılmışsa Gündem bölümü boş kalır.

### 9. Bildirim

Plana göre yayın ayının ilk günü, var olan `notify-new-story` Edge Function'ı elle, dil başına bir kez çağrılacaktı. Hatırlatma bildirimi gönderilmez. **Dile göre hedefleme bugün çalışmıyor; aşağıyı okumadan çağrı yapma.** Bu ay bildirim gidip gitmeyeceğine depo sahibi karar verir.

Fonksiyon `lang` değerini `profiles.lang` sütununda arar. Uygulama bu sütunu hiç yazmaz; profil açılırken `tr` değeri girilir. Fonksiyonun koduna göre seçenekler şunlar:

- **Tek çağrı, `"lang": "tr"`:** Türkçe metin, bir kullanıcıya bağlı bütün tokenlara gider; okuyucunun uygulama dili ne olursa olsun. Kullanıcıya bağlı olmayan (`user_id` boş) tokenlara hiçbir şey gitmez.
- **Tek çağrı, `lang` alanı yok:** metin kayıtlı bütün tokenlara gider.
- **`"lang": "en"`, `"es"` ya da `"de"`:** eşleşen profil çıkmaz. Fonksiyon bu durumda dil süzgecini bırakır ve bildirimi kayıtlı bütün tokenlara gönderir.

Dil başına dört çağrı yapılırsa okuyucular aynı yol için birden fazla, çoğu başka dilde bildirim alır. Uygulama `profiles.lang` sütununu doldurana kadar dil başına gönderim yapılmaz.

Fonksiyon canlıda yoksa önce şununla yükle (depo sahibi yapar):

```bash
supabase functions deploy notify-new-story
```

Başarılıysa komut, fonksiyonun projeye yüklendiğini bildirir.

Gönderilecekse çağrı biçimi `supabase/functions/notify-new-story/index.ts` dosyasının başındaki `curl` örneğiyle aynıdır. Aşağıdaki örnek yukarıdaki ilk seçenektir (`"lang": "tr"`):

```bash
curl -X POST https://<project>.supabase.co/functions/v1/notify-new-story \
  -H "Authorization: Bearer <service_role_key>" \
  -H "Content-Type: application/json" \
  -d '{"title": "Gündem Yolu", "body": "<tema adı>", "lang": "tr"}'
```

Başarılıysa yanıt `{"sent": N, "results": [...]}` olur. Token bulunmazsa `{"sent": 0, "message": "No tokens found"}`, geçerli Expo tokenı yoksa `{"sent": 0, "message": "No valid Expo tokens"}` döner.

- `title`: uygulamadaki ad. Diller için karşılıkları: tr "Gündem Yolu", en "Topical Path", es "Ruta del momento", de "Zeitgeist-Pfad".
- `body`: o dildeki tema adı (`translations.<dil>.title`). Tema adında kesme işareti (`'`) varsa tek tırnaklı `-d '…'` bozulur. O karakteri `'\''` olarak yaz.
- `lang`: yukarıdaki seçeneklere göre.

## Erken yükleme ve tampon

Gelecek ayların yolları önceden dosyaya eklenip yüklenebilir. Cihazdaki ay `publishMonth` ayına gelene kadar uygulamada görünmez. İlk yayından önce en az üç yol yüklenmiş olur. Böylece bir ayın içeriği gecikirse takvim bozulmaz.

## Yayından sonra düzeltme

Okuyucunun ilerlemesi ayrı bir yerde saklanmaz. Uygulama onu her seferinde yolun güncel hikâye listesinden ve okuyucunun okuma ve kariyer olaylarından yeniden hesaplar. Defter sayfası, okunan sayı ve "gündemdeyken" işareti de buna dahildir.

"Gündemdeyken" işaretinin kodda anlamı: yolun bütün hikâyeleri okunmuş ve en az birinde derin etkileşim (D) var. Tamamlanma günü, her hikâyenin ilk okunduğu günlerle ilk D gününün en geç olanıdır. Bu günün ayı `publishMonth` ayından sonra değilse işaret verilir. Yayından önce tamamlanan yol da işareti alır.

Bu yüzden:

- **Hikâye eklemek** yolu tamamlamış okuyucunun sayfasını, yeni hikâyeyi okuyana kadar geri alır.
- **Hikâye çıkarmak** tamamlanma gününü ve işareti değiştirebilir. Çıkan hikâye yolun tek D hikâyesiyse sayfa geri alınır.
- **Yolu dosyadan silmek** onu sunucudan ve eşitlemeyle cihazlardan da siler. O yoldan kazanılmış sayfalar görünmez olur. Yolun bütün girdisi (aynı `id`, `publishMonth` ve `storyIds`) geri yüklenene kadar böyle kalır (6. adımdaki kurtarma).
- **`id` değiştirmek** yolu silip yenisini kurmak demektir.
- **`publishMonth` değiştirmek** gündem penceresini ve işareti değiştirir.

Yayından sonra yalnızca `title` ve `idea` metinleri düzeltilir. Düzeltmeden sonra kuru koşu ve `--apply` adımları yeniden yapılır.
