# Yol odaklı ana sayfa — tasarım

Tarih: 2026-12-13
Durum: onaylandı (2026-12-13)

## Niyet

Ana sayfa (Keşfet sekmesi) bugün bir hikâye listesi. Kullanıcıya "şimdi ne okuyayım" sorusunun cevabını veriyor ama "Albor Yolu'nda ilerlemek için ne yapmalıyım" sorusunu yalnızca günlük hedef tamamlandıktan sonra, tek bir kartta cevaplıyor. Yol, uygulamanın ayırt edici yanı; ana sayfa onu her açılışta görünür kılmalı.

Yeni ana sayfa şu soruya göre şekillenir: **sıradaki rütbe için eksik olan ne ve onu hangi hikâye kapatır?**

## Hedefler

- Kullanıcı sayfayı açtığında rütbesini, sonraki rütbeye ne kadar kaldığını ve atacağı tek adımı ilk ekranda görür.
- Yolun beş şartı (hikâye, kategori, derin etkileşim, uygulama, aktif gün) sayfada karşılığını bulur: her bölüm bir şartı ilerletir.
- Hikâye kartları kapaklı olur; ikon kutusu kalkar.
- Başlıkta selamlama ve tarih olmaz.

## Hedef olmayanlar

- Yol kuralları, rütbe şartları, `RULE_VERSION` değişmez.
- Favori ve ses kaydı yola kredi yazmaz; ana sayfada önerilmez. İkisi de hikâye ekranında bugünkü yerinde kalır.
- Sekme yapısı değişmez: Keşfet, Kütüphane, Yolum, Profil.
- Hikâyeye özel kapak görseli üretilmez.
- Kütüphane, Yolum ve hikâye okuma ekranı bu işin dışındadır. Hikâye ekranına yeni açılış parametresi eklenmez.

## Karşı hedefler (teknik olarak çalışsa da başarısızlık sayılır)

- Sayfa görev listesi gibi okunursa. Her bölüm bir hikâyeyle biter, bir yapılacaklar maddesiyle değil.
- Yolda ilerletmeyen bir eylem "yolda ilerle" çerçevesinde gösterilirse.
- Ücretsiz kullanıcının sayfası kilitlerle dolup boş görünürse.
- Sayfa Deepstash benzeri genel bir vitrine dönerse.

## Kısıtlar

- Tam uygulama Expo web'de paketlenmiyor (reklam kütüphanesi). Önizleme tek ekranlık geçici girişle yapılır.
- Dört dil (tr, en, es, de). Her yeni metin dört dilde eklenir; `localeParity` testi bunu denetler.
- Ücretsiz kota: günlük sınırlı sayıda hikâye, kalanı kilitli ya da önizleme. Kota kararı `HomeScreen`'de kalır.
- Yerel reklam kartı uzun listede her 5. karttan sonra gelir (`adSlots`); bu davranış korunur.
- Çevrimdışı çalışır: yol verisi yerel olaylardan hesaplanır.
- Açık ve koyu tema.

## Yaklaşımlar

**A. Yol odaklı (seçilen).** Sayfa sıradaki adımı merkeze alır, bölümler yolun şartlarına göre dizilir. Yolu günlük alışkanlığa bağlar. Riski: yola ilgisiz kullanıcıya görev gibi gelebilir; bu yüzden her bölüm hikâyeyle biter ve alt kısımda serbest gezinme kalır.

**B. Vitrin.** Kategori rafları, öne çıkanlar, büyük kapaklar. Tanıdık ama yön vermez, yol ikinci planda kalır. A'ya yalnızca kapaklı yatay raf biçimi alındı.

**C. Önce kategori seç.** Açılışta kategori ızgarası. Basit ama her girişte bir dokunuş ekler ve Kütüphane ile çakışır. A'da "yeni kategori dene" ve "tüm kategoriler" bölümleri olarak yaşıyor.

## Sayfa yapısı

Yukarıdan aşağıya. Verisi olmayan bölüm hiç çizilmez, boş başlık bırakmaz.

### 1. Başlık

Sol: mevcut rütbe adı (ör. "Meraklı") ve altında sonraki rütbeye ilerleme çizgisi. Dokununca Yolum sekmesi açılır.
Sağ: arama düğmesi, seri sayacı.
Selamlama, kullanıcı adı ve tarih yok. Rütbe adı `career.displayedTitle`'dan gelir, olduğu gibi kullanılır. Hiç rütbe kazanılmamışsa (değer boş) rütbe adı yerine yolun adı ve boş çizgi görünür.

İlerleme çizgisi sıradaki düğümün şartlarından hesaplanır: hedefi sıfırdan büyük her şart için `min(mevcut / hedef, 1)`, bunların ortalaması. Kodda hazır bir toplam yüzde yok; bu hesap yeni yardımcı fonksiyonda yaşar.

### 2. Sıradaki adım kartı

Sayfanın tek büyük kartı. İçeriği `career.nextAction` ve sıradaki düğümün eksik şartından gelir:

| Durum | Kartın söylediği | Kartın açtığı |
|---|---|---|
| Eksik: hikâye | Sonraki rütbe için kalan hikâye sayısı | Okunmamış önerilen hikâye |
| Eksik: kategori | Kalan yeni kategori sayısı | Hiç okunmamış bir kategoriden hikâye |
| Eksik: derin etkileşim | Kalan içgörü sayısı | Okunmuş, içgörüsü kaydedilmemiş hikâye |
| Eksik: uygulama | Kalan "Sohbette kullan" sayısı | Okunmuş, sohbette kullanılmamış hikâye |
| Eksik: aktif gün, bugün yapılmadı | Bugün bir hikâye yeterli | Okunmamış önerilen hikâye |
| Eksik: aktif gün, bugün yapıldı | Bugünkü adım tamam, yarın devam | Yolum |
| Ortak rütbeler bitti, yol seçilmedi | Yolunu seç | Yol seçim ekranı |
| Yol tamamlandı | Yol tamam | Yolum |

Birden fazla şart eksikse öncelik koddaki sıradır (`careerNextAction.js`): uygulama, derin etkileşim, kategori, hikâye, aktif gün. Yolum ekranıyla aynı şeyi söylemesi için sıra değiştirilmez.

Notlar:
- "Uygulama" şartı ortak üç rütbede sıfırdır; bu satır yalnızca yol seçildikten sonra görünür.
- "Sohbette kullan" kredisi sunucu onayıyla yazılır. Çevrimdışıyken ya da sohbet kotası doluyken kart bu şartı atlar ve sıradaki eksik şarta geçer.
- "Bugün yapıldı" durumu bugün hiç tetiklenmiyor: `CareerPathContext` hesaplanmış `meaningfulActivityToday` değerini görünüm modeline aktarmıyor ve `today_complete` yalnızca yol düğümlerinde üretiliyor. Bu iş kapsamında değer aktarılır ve durum ortak rütbelerde de geçerli olur. Bu bir gösterim düzeltmesidir; rütbe şartları ve kredi kuralları değişmez.
- `career.nextAction` hedef hikâye ya da kategori taşımaz (`storyId`, `categoryId` hep boş). Hedefi her durumda yeni yardımcı fonksiyon seçer.
- "Önerilen okunmamış hikâye" bugünkü sırayla seçilir: önce `personalizedStories`, yoksa `sortedStories`.
- Karta dokunmak hedef hikâyeyi doğrudan açar. Hedef hikâye yoksa tablodaki ekran açılır. Bugün kart Yolum şartlarını açıyor; bu davranış değişir.

Kart, hedef bir hikâye varsa onun kapağını, kategorisini ve süresini gösterir. Bugünkü günlük hedef şeridi ayrı bölüm olmaktan çıkar; kartın altında küçük bir satır olur (bugün okunan / hedef).

Bugünkü davranıştan fark: kart günlük hedefin tamamlanmasını beklemez, her zaman yolun sıradaki adımını gösterir.

### 3. Devam

Yarım kalmış bir hikâye varsa ince bir şerit: başlık, kalan süre, ilerleme çizgisi. Yoksa bölüm yok. Sıradaki adım kartının altında durur; yarım hikâye kartın yerini almaz.

### 4. Aynı kategoriden devam

Son tamamlanan hikâyenin ana kategorisinden okunmamış 3-4 hikâye, yatay kapaklı raf. Başlıkta kategori adı. Hiç hikâye tamamlanmamışsa önerilen ilk okunmamış hikâyenin kategorisi kullanılır (seçili kategori listesi sırasız ve boş olabilir, o yüzden ona dayanılmaz). Raf, kullanıcının seçtiği kategorilerle sınırlıdır.

### 5. Yeni kategori dene

Kullanıcının hiç okumadığı ana kategorilerden 2-3'ü. Her biri kategori adı ve o kategoriden tek bir hikâyeyle gösterilir. Tüm ana kategoriler okunmuşsa bölüm yok.

Bu bölüm kullanıcının onboarding'de seçtiği kategorilerle **sınırlı değildir**. Akış ve haplar seçili kategorilere filtreli; aynı filtre burada uygulanırsa bölüm çoğu zaman boş kalır ve Keşif yolunun 8 kategori şartı ana sayfadan karşılanamaz. Sıradaki adım kartının "kategori" durumu da aynı şekilde seçim dışına çıkabilir.

### 6. Bir hikâyeyi derinleştir

Tamamlanmış ama içgörüsü kaydedilmemiş ya da sohbette kullanılmamış en son 1-2 hikâye. Kartta eksik olan eylem yazar ("İçgörünü kaydet", "Sohbette kullan"). Dokununca hikâye normal şekilde açılır; hangi eylemin beklendiğini kart söyler. Tamamlanmış hikâye yoksa bölüm yok.

"İçgörüsü kaydedilmemiş" şu demektir: hikâyenin hiç derin etkileşim (D) kredisi yok. D kredisi içgörü kaydından, 24 saat sonra geri dönüşten ya da sohbette kullanımdan gelebilir; kredisi zaten olan hikâyeyi önermek yolda ilerletmez. "Sohbette kullan" önerisi yalnızca yol seçilmişse, çevrimiçiyken ve hikâyenin uygulama (U) kredisi yoksa görünür.

Okunmuş hikâyeler sınırsız kaynaktan okunur (`readCountsByStory`); `history` 20, `completedStories` 100 kayıtla sınırlı.

### 7. Tüm kategoriler ve akış

Kategori hapları ve altında bugünkü sayfalı hikâye listesi. Kota, kilit, önizleme, haftalık bonus ve reklam davranışı bugünkü gibi kalır; yalnızca kart görünümü kapaklıya döner.

## Kapak

Her hikâye kartı, hikâyenin ana kategorisinden üretilen bir kapak taşır: kategori rengi zemin, kategori çizimi (`categoryImages`), üzerinde başlık. Aynı kategorinin kartları aynı aileden görünür. Yeni görsel dosyası eklenmez.

Kilitli hikâyede kapağın üstünde kilit işareti durur; kapak soluklaştırılmaz ki raf dolu görünsün.

## Kilitli hikâyeler

4. ve 5. bölümlerdeki raflarda kilitli hikâye gösterilebilir ama rafın ilk kartı her zaman açılabilir bir hikâyedir. 2. ve 6. bölümler yalnızca kullanıcının açabileceği hikâyeleri gösterir. Ayrı bir Premium rafı yok.

## Kararlar

Kullanıcının kararları:
- Yaklaşım A.
- Başlıkta selamlama ve tarih yok.
- Derinleştir bölümünde yalnızca yola kredi yazan eylemler; favori ve ses kaydı ana sayfada yok.
- Bu aşamada görsel üretilmedi.

Benim kararlarım (itiraz edilebilir):
- Kapak kategoriden üretilir, hikâyeye özel görsel yok.
- Kilitli hikâyeler raflarda kalır, ayrı Premium rafı yok.
- Günlük hedef şeridi sıradaki adım kartına gömülür.
- Yarım hikâye sıradaki adım kartının yerini almaz, altında şerit olur.
- Birden fazla eksik şartta koddaki öncelik sırası korunur.
- "Yeni kategori dene" onboarding'de seçilen kategorilerin dışına çıkar.
- Derinleştir bölümü hikâyeyi normal açar; hikâye ekranına parametre eklenmez.
- "Bugün yapıldı" durumu için `meaningfulActivityToday` görünüm modeline aktarılır.
- Çevrimdışıyken "Sohbette kullan" önerilmez.

Not: FAB, rozet karuseli ve kişiselleştirilmiş modül canlı sayfada zaten çizilmiyor (`showHorizonHome = true`). Kaldırılacak olanlar selamlama, başlık/alt başlık ve arama çubuğudur (`HomeHorizon.js`); arama başlıktaki düğmeye taşınır.

## Mimari

- `HomeScreen` veri, yükleme, gezinme ve kota kararlarının sahibi olmaya devam eder.
- Sunum `HomeHorizon`'da kalır; bölümler ayrı küçük bileşenlere bölünür.
- Sıradaki adım kartının hedef hikâyesini seçen mantık saf bir yardımcı fonksiyon olur (girdi: eksik şart, okuma geçmişi, kategori istatistikleri, açılabilir hikâyeler; çıktı: hikâye ya da hedef ekran) ve birim testiyle doğrulanır.
- Yol verisi `useCareerPath()` üzerinden gelir: `career.nextAction.missingRequirement`, `career.nextNode.requirementRows[].remaining`, `career.displayedTitle`. Hikâye başına durum: `isCareerTakeawaySaved(storyId)` ve `careerEvents` içindeki D/U kredileri. Rütbe şartları ve kredi kuralları değişmez; tek dokunuş yukarıdaki `meaningfulActivityToday` aktarımıdır.

## Doğrulama

- Hedef hikâye seçimi için birim testleri: tablodaki her durum için bir test.
- `localeParity` testi geçer.
- Tek ekranlık önizlemeyle açık ve koyu temada, küçük telefonda (genişlik < 380) görsel kontrol.
- Şu durumlar önizlemede denenir: hiç okumamış yeni kullanıcı, yol seçmemiş kullanıcı, kotası dolmuş ücretsiz kullanıcı, Premium kullanıcı, çevrimdışı.

## Uygulayıcıya bırakılanlar

- Rafların kart ölçüleri, boşluklar, tipografi.
- Bölüm başlıklarının ve kart metinlerinin dört dildeki son hali.
- Kapağın kategori rengi ve çizimle tam yerleşimi.
- Analitik olay adları (mevcut `source` adlandırmasına uyarak).
