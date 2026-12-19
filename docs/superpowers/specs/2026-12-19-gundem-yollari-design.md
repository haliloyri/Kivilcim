# Gündem yolları — tasarım

Tarih: 2026-12-19
Durum: yön onaylandı, açık sorular kapandı (2026-12-19); "Benim kararlarım" listesi gözden geçirilecek

## Niyet

Okuma Yolu bugün 12 unvan ve en çok 35 aktif günle bitiyor (`src/constants/careerPath.js`). Yolu bitiren okuyucunun önünde yeni bir şey kalmıyor. Yolu bir yıla yaymak için eşikleri büyütmek denendi ve reddedildi: 365 aktif günlük tek hedef, uygulamanın ana odağı olmayan bir özellik için fazla ağır ve okuyucuyu sıkar.

Çözüm: ana yol olduğu gibi kalır. Yanına her ay yenilenen, kısa, tek temalı **gündem yolları** eklenir. Bir yıl, zorunlu bir eşikle değil dönen içerikle dolar.

## Hedefler

- Ana yolu bitiren okuyucunun her ay yeni bir hedefi olur.
- Ana yolu bitirmemiş okuyucu da gündem yoluna girebilir; iki yol birbirini beslemelidir, yarışmamalıdır.
- Bir gündem yolu birkaç oturumda biter. Aktif gün şartı yoktur.
- Kaçıran cezalanmaz: süresi geçen yol arşivde açık kalır.
- Okuyucuyu etkileyen bir şey kalır elinde: paylaşılabilir bir sayfa ve yıl boyunca büyüyen bir koleksiyon.

## Hedef olmayanlar

- `RULE_VERSION`, 12 unvanın şartları ve kredi kuralları değişmez.
- Gündem yolu unvan vermez; `career.displayedTitle` yalnızca ana yoldan gelir.
- Yeni davranış olayı türü eklenmez. İlerleme mevcut olaylardan türetilir.
- Fener ve defter anlatısı (açılış sahnesi, kat kat fener, önceki nöbetçi) bu işin dışındadır; ayrı tasarım konusudur. Buradan yalnızca "defter sayfası" ödül adı olarak alındı.
- Kullanıcıdan kullanıcıya metin taşınmaz, serbest metin toplanmaz.
- Yıl sonu için zorunlu hedef ya da eşik yoktur.
- Sekme yapısı değişmez.

## Karşı hedefler (teknik olarak çalışsa da başarısızlık sayılır)

- Gündem yolu haber akışı gibi okunursa. Tema olayın kendisi değil, arkasındaki fikirdir.
- Altı ay sonra arşivdeki yol bayat görünürse.
- Ana sayfa ikinci bir görev listesine dönerse.
- Ücretsiz okuyucu yolu kilit yüzünden bitiremezse.
- Okuyucu ayı kaçırdığı için bir şey kaybettiğini hissederse.

## Gündem yolu nedir

Tek temaya bağlı küçük bir hikâye seçkisi.

| Alan | Değer |
|---|---|
| Hikâye sayısı | 5–7 |
| Tema | Gündemdeki bir olayın arkasındaki fikir (ör. yapay zekâ ve iş, bir şirket krizi ve güven, büyük bir spor yılı ve baskı altında karar) |
| Yayın | Ayda bir yeni yol |
| Gündem penceresi | Yolun yayın ayı (takvim ayının sonuna kadar) |
| Süre sonu | Yol arşive geçer, açık kalır |
| Ödül | Defter sayfası (koleksiyon) ve paylaşım kartı |

### Tamamlanma kuralı

Bir gündem yolu şu iki koşul sağlanınca tamamlanır:

1. Yolun bütün hikâyeleri okunmuş. Okuma kaydı yeter; ana yolun günlük 3 hikâyelik kredi sınırı burada uygulanmaz.
2. Yolun en az bir hikâyesinde derin etkileşim (D) olayı kaydedilmiş.

D kredisi bugünkü kaynaklardan gelir: içgörü kaydı, 24 saat sonra geri dönüş, sohbette kullanım. Ayrı bir "Sohbette kullan" şartı yoktur. Gerekçe: U kredisi sunucu onayı, çevrimiçi olma ve günlük kota ister; zorunlu olursa çevrimdışı ve kotası dolmuş okuyucu yolu bitiremez.

Yol yayınlanmadan önce okunmuş hikâyeler sayılır. Okuyucu aynı hikâyeyi yol için yeniden okumak zorunda kalmaz.

### Gündemdeyken tamamlama

Tamamlanma tarihinin ayı yolun yayın ayından sonra değilse sayfa "gündemdeyken" işaretiyle verilir. Kodda pencerenin başı yoktur: yayın ayından önce bütün hikâyeleri okumuş ve D kaydetmiş okuyucu da işareti alır. Yayın ayından sonra tamamlayan aynı sayfayı işaretsiz alır. Tarih karşılaştırması mevcut yerel tarih yardımcılarıyla yapılır (KY-100).

### Ana yolla ilişki

Gündem yolunda okunan hikâye ve kaydedilen içgörü ana yola olağan şekilde kredi yazar, çünkü aynı olaylardır. Çift sayım ya da ayrı sayaç yoktur. Böylece gündem yolu, ana yolu bitirmemiş okuyucuyu ana yolda da ilerletir.

## İçerik

### Kaynak

Durum (2026-12-19, `assets/albor.db`): 1.323 hikâye, bunların 10'u vaka (`is_case = 1`). Vaka sayısı tek başına ayda bir yolu beslemez.

Bu yüzden bir yol iki kaynaktan kurulur:

- **Mevcut kitap hikâyeleri** (çoğunluk): temaya uyanlar seçilir. Aday bulmak için tema etiketleri kullanılır (`scripts/tagging/schema.mjs`); son seçim elle yapılır.
- **Yeni vaka hikâyeleri** (yol başına 1–2): gündemle bağı kuran hikâyeler. `hikaye-loop` ve `vaka-scout` hattından gelir. Bugün yeni bir vaka hikâyesi cihaza yalnızca onu içeren bir uygulama sürümüyle gelir (bkz. "Mimari > Dağıtım").

### Tema seçim kuralları

- Olayın sonucu belli olmalı (vaka hattının mevcut kuralı).
- Tema bir cümleyle fikir olarak söylenebilmeli: "X oldu" değil, "X bize şunu gösteriyor".
- Altı ay sonra okunduğunda anlamını korumalı. Koruyamayacak tema seçilmez.
- Seçkide en az üç farklı ana kategori bulunmalı. Uygulamadaki ana kategori `categories` tablosundan gelir (10 satır). Böylece yol, ana yolun kategori şartına da yarar.
- Yolun bütün hikâyeleri dört dilde (tr, en, es, de) yayında olmalı.

### Tampon

İlk yayından önce en az üç yol hazır olur. Bir ayın içeriği gecikirse yayın takvimi bozulmaz.

## Yerleşim

### Yolum sekmesi

Unvan zaman çizelgesinin altında "Gündem" bölümü:

- **Bu ayın yolu:** tema adı, tek cümlelik fikir, ilerleme (okunan / toplam), sıradaki hikâye.
- **Defter:** kazanılan sayfalar. Boş yuvalar gösterilmez; yalnızca kazanılanlar ve bu ayın yolu görünür. Koleksiyon eksik listesi gibi okunmamalı.
- **Arşiv:** geçmiş yollar, tamamlanmamış olanlar da açılabilir.

### Ana sayfa

Sıradaki adım kartının altında tek satırlık bir gündem kartı. Koşullar:

- Yalnızca bu ayın yolu tamamlanmamışsa görünür.
- Kart bir hikâyeyle biter: dokununca yolun sıradaki okunmamış hikâyesi açılır.
- Sıradaki adım kartının yerini almaz. Ana sayfa spec'indeki (2026-12-13) "görev listesi gibi okunmasın" karşı hedefi burada da geçerlidir.
- Hiç hikâye okumamış yeni kullanıcıda görünmez; önce İlk Işık.

### Tamamlanma anı

Son koşul sağlanınca sayfa kazanma ekranı açılır: tema, yoldaki bir hikâyenin cep/ders metni (okuyucunun içgörü kaydettiği hikâyelerden en son kaydedileni; `careerTakeaways` okuyucunun yazdığı metni saklamaz, yalnızca kaydı tutar), "gündemdeyken" işareti (varsa) ve paylaş düğmesi. Unvan kazanma modalının görsel dilini kullanır, onunla karışmaz: unvan değil sayfa verilir.

## Kota ve Premium

- Ücretsiz günlük kota 3 hikâyedir (`FREE_DAILY_STORY_QUOTA`). 5–7 hikâyelik yol ücretsiz okuyucuda 2–3 günde biter; ek kural gerekmez.
- Gündem yolunun hikâyeleri kota dışında ayrıca kilitli olmamalıdır. Kota dışında kilitli hikâye seçkiye alınmaz (yayın rehberi kuralı).
- Gündem yolu Premium'a özel değildir.

## Paylaşım

- **Sayfa kartı:** tema, tamamlanma tarihi (bugün tam gün olarak gösteriliyor, yalnızca ay değil), "gündemdeyken" işareti.
- **İçgörü kartı:** yapılmadı; "Bilinen açıklar ve sonraya kalanlar" altında.
- Kartlar mevcut paylaşım altyapısını kullanır (`careerShare.js`).
- Kart metinlerinde süre iddiası olmaz.

## Mimari

- **İçerik verisi:** yol tanımı (kimlik, yayın ayı, hikâye kimlikleri, sıra) ve dört dildeki tema metinleri Supabase'de yaşar, uygulama güncellemesi olmadan yayınlanır. Sabit dosya ya da `i18n.js` anahtarı kullanılmaz; ikisi de mağaza sürümü ister.
- **Dağıtım:** mevcut katalog eşitlemesi (`src/services/contentSync.js`) genişletilir. Bu servis bugün hikâyeleri, çevirileri, kitapları ve kategorileri Supabase'den yerel SQLite'a çeker; sunucudaki `content_seed_versions('catalog')` sürümü cihazdakinden yeniyse çalışır. Gündem yolu tabloları aynı eşitlemeye eklenir, yeni yol yayınlanınca sürüm artırılır (`scripts/supabase/import-agenda-paths.mjs`). Yeni vaka hikâyeleri ise aynı eşitlemeyle inmez: `scripts/supabase/import-content.mjs` yalnızca `version = 'Opus55'` hikâyeleri yükler, eşitleme de `is_case`, `sources` ve `brand_tags` alanlarını taşımaz. Yeni bir vaka hikâyesi bu yüzden uygulama sürümü ister. Yollar mağazadaki uygulamada bulunan hikâyelerden (ya da yüklenmiş, vaka olmayan `Opus55` hikâyelerinden) kurulur.
- **Sıra güvencesi:** yol, hikâyeleriyle aynı eşitlemede gelir. Yerelde bulunmayan bir hikâyeye işaret eden yol gösterilmez. (`is_active` burada rol oynamaz: eşitleme her hikâyeyi aktif yapar.)
- **Yerel kaynak modu:** `EXPO_PUBLIC_STORIES_SOURCE=local` ile eşitleme kapalıyken gündem yolu bölümü hiç çizilmez.
- **İlerleme:** saf bir yardımcı fonksiyon (girdi: yol tanımı, okuma kayıtları, kariyer olayları, bugünün yerel tarihi; çıktı: okunan sayı, sıradaki hikâye, tamamlandı mı, gündemdeyken mi). Birim testiyle doğrulanır. `buildHomePath` ile aynı yaklaşım.
- **Durum:** ayrı tamamlanma kaydı tutulmaz. Tamamlanma tarihi ve "gündemdeyken" işareti kariyer olaylarının tarihlerinden türetilir (yolun hikâyelerindeki en erken okuma olayları ile en erken D olayının en geç olanı). Olaylar zaten sunucuyla eşitlendiği için cihaz değişiminde sayfalar kaybolmaz; yeni tablo, yeni kuyruk gerekmez. (İlk taslakta "kalıcı saklanmalı" yazıyordu; plan aşamasında düzeltildi.)
- **Çevrimdışı:** ilerleme yerel olaylardan hesaplanır; yol tanımı cihazda varsa çevrimdışı çalışır.
- **Okuma kaynağı:** okunmuş hikâyeler sınırsız kaynaktan alınır (`readCountsByStory`); `history` ve `completedStories` sınırlıdır.

## Kararlar

Kullanıcının kararları:
- Ana yol uzatılmaz; aktif gün eşiği büyütülmez.
- Bir yıl, gündeme göre eklenen yan yollarla doldurulur.
- Bu özellik uygulamanın ana odağı değildir ama okuyucuyu etkilemelidir.
- Yeni gündem yolu uygulama güncellemesi olmadan yayınlanır.
- Arayüzdeki ad "Gündem Yolu".
- Yayın günü, izinli okuyucuya tek bildirim; hatırlatma yok. Dile göre gönderim bugün mümkün değil (aşağıda "Bilinen açıklar"); her ay tek çağrı yapılır, gidip gitmeyeceğine depo sahibi karar verir.
- İlk üç tema: yapay zekâ ve iş, kriz ve güven, dikkat ve odak.

Benim kararlarım (itiraz edilebilir):
- Ayda bir yol, 5–7 hikâye.
- Aktif gün şartı yok.
- Ayrı "Sohbette kullan" şartı yok; tek D kredisi yeter. (Önceki öneride ayrı şarttı; çevrimdışı ve kota engeli yüzünden kaldırdım.)
- Önceden okunmuş hikâyeler sayılır.
- Süresi geçen yol kapanmaz; yalnızca "gündemdeyken" işareti zamana bağlıdır.
- Gündem yolu unvan vermez, ana yola olağan krediyi yazar.
- Defterde boş yuva gösterilmez.
- Yolların çoğu mevcut kitap hikâyelerinden kurulur; yol başına 1–2 yeni vaka.
- Premium'a özel değil.

## Açık sorular

Açık soru kalmadı. Kapananlar (2026-12-19):

1. **İçerik dağıtımı:** güncellemesiz yayın. Yol "Mimari > Dağıtım" altında.
2. **Ad:** "Gündem Yolu". En, es, de karşılıkları uygulayıcıya bırakıldı; haber akışı çağrışımı yapmamalı.
3. **Bildirim:** ayda bir, yalnızca yayın günü, bildirim izni vermiş okuyucuya tek bildirim. Hatırlatma bildirimi yok. Dil başına ayrı çağrı bugün yapılamaz; ayrıntı `docs/GUNDEM_YOLU_YAYIN_REHBERI.md` 9. adımda.
4. **İlk üç tema:**
   - Yapay zekâ ve iş: makinenin yaptığı işte insana ne kalır.
   - Kriz ve güven: güven nasıl kaybedilir, nasıl geri kazanılır.
   - Dikkat ve odak: ekran çağında dikkat.

   Yayın sırası ve her temanın hikâye seçkisi içerik aşamasında belirlenir.

## Bilinen açıklar ve sonraya kalanlar

- **`--apply` için eski dosya koruması yok:** `import-agenda-paths.mjs --apply` dosyada olmayan yolları sunucudan siler. Eski bir dosyayla çalıştırılırsa yayınlanmış yollar gider. Koruma yalnızca yayın rehberindeki elle denetimdir.
- **İlk sürümde eşitleme açığı:** eski sürümle eşitlenmiş bir cihaz yeni sürüme geçince gündem tabloları boştur ama yerel `catalog` sürümü sunucudakiyle aynıdır; sürümden önce yüklenen yollar bir sonraki sürüm artışına kadar görünmez (`DB_VERSION` artırılmışsa veritabanı yeniden kurulur ve açık oluşmaz). İlk sürüm mağazaya çıkınca `import-agenda-paths.mjs --apply` bir kez yeniden çalıştırılır (rehberde).
- **Dile göre bildirim:** `notify-new-story` `profiles.lang` sütununa göre süzer; uygulama bu sütunu hiç yazmaz.
- **Yeni vaka hikâyesi sürüm ister:** eşitleme vaka hikâyelerini taşımaz.
- **İçgörü kartı:** okuyucunun yolda kaydettiği içgörüyü paylaşan ayrı kart yapılmadı.

## Doğrulama

- İlerleme fonksiyonu için birim testleri: hiç okunmamış, kısmen okunmuş, hepsi okunmuş ama D yok, tamamlanmış (pencere içinde), tamamlanmış (pencere dışında), yayından önce okunmuş hikâyeler.
- Ay sınırı testleri: yerel gece yarısı, saat dilimi değişimi.
- `localeParity` testi geçer.
- Tek ekranlık önizlemeyle açık ve koyu temada, küçük telefonda (genişlik < 380) görsel kontrol: Yolum'daki Gündem bölümü, ana sayfa kartı, sayfa kazanma ekranı.
- Önizlemede denenecek durumlar: yeni kullanıcı, ana yolu bitirmiş kullanıcı, kotası dolmuş ücretsiz kullanıcı, çevrimdışı, bu ay yol yok.

## Uygulayıcıya bırakılanlar

- Kart ölçüleri, tipografi, sayfa görseli.
- Metinlerin dört dildeki son hali.
- Analitik olay adları (mevcut `source` adlandırmasına uyarak).
