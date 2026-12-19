# Albor — Ekran & Özellik Dokümantasyonu

> **Albor**, kişisel gelişim ve farkındalık hikayeleri sunan bir React Native (Expo) mobil uygulamasıdır. Kullanıcılar kısa hikayeler okur, ilerleme takip eder ve hikayeleri sosyal ortamlarda kullanmak için kısa versiyonlarına dönüştürür.

---

## Navigasyon Yapısı

```
LaunchScreen           → Yükleme ekranı (uygulama açılışında)
OnboardingScreen       → İlk açılışta (3 adımlı kurulum)
└─ MainTabs (Alt sekme çubuğu)
   ├─ HomeTab          → Ana Sayfa
   ├─ LibraryTab       → Kütüphane
   ├─ ProgressTab      → İlerleme
   └─ ProfileTab       → Profil
   
Stack (Modal/Tam ekran):
   ├─ StoryDetail      → Hikaye okuma ekranı
   ├─ UseInConversation → Sohbette kullan
   ├─ Search           → Arama
   └─ Paywall          → Premium abonelik (modal)
```

---

## 1. LaunchScreen — Başlangıç / Yükleme Ekranı

Uygulama açıldığında gösterilen splash ekranıdır.

**Özellikler:**
- Logo animasyonu (fade-in + scale spring)
- Yükleme durumuna göre değişen durum mesajları:
  - Hikayeler yükleniyor
  - Plan hazırlanıyor
  - Kütüphane hazırlanıyor
  - 5 saniye sonra "biraz daha uzun sürüyor" mesajı
  - 12 saniye sonra hata mesajı + "Tekrar Dene" butonu
- Karanlık/aydınlık mod için ayrı logo
- Tablet ve telefon için adaptif logo boyutu

---

## 2. OnboardingScreen — İlk Kurulum (3 Adım)

Uygulamayı ilk kez açan kullanıcıya gösterilen kurulum akışı. Üst kısımda ilerleme çubuğu ve adım noktaları bulunur.

| Adım | İçerik |
|------|--------|
| 0 | **Hoş Geldin** — Albi (maskot, selamlama pozu) + karşılama metni + gerçek bir hikâye kartı (kullanıcının dilinde özeti olan hikâyelerden seçilir) |
| 1 | **Kategori Seçimi** — İlgi alanları (min. 2 seçim zorunlu) |
| 2 | **Günlük Plan** — Okuma planı (3dk / 6dk / 9dk, tek seçim) + hatırlatma zamanı (Sabah / Öğle / Akşam, çoklu seçim) |

Son adımdaki "Okumaya Başla", bildirim iznini bağlam içinde ister ve cevabı bekler;
izin verilirse push token'ı da o anda kaydedilir.

**Neden 3 adım:** "Nasıl çalışır" ekranı anlattığı şeyi artık hoş geldin kartı
gösteriyor; ad hiçbir şey okumak için gerekmediğinden Profil'e taşındı; özet ekranı
bir önceki ekranda yapılan iki seçimi tekrar ediyordu.

**Özellikler:**
- Üstte adım sayısı kadar parçalı ilerleme çubuğu (alttaki adım noktaları kaldırıldı)
- Başlıkta geri oku her zaman solda, "Atla" her zaman sağda; logo yalnızca adım 1+ başlığında (adım 0'da hero'da)
- Adımlar arası animasyonlu geçiş (fade + slide) ve logo nefes animasyonu — ikisi de sistemdeki
  "hareketi azalt" ayarına uyar; nefes animasyonu sadece adım 0'da çalışır
- Haptic feedback; kategori seçilmeden CTA'ya basılırsa uyarı titreşimi + ipucunun vurgulanması
- Tek seçimli plan satırları yuvarlak radyo, çoklu seçimli hatırlatma satırları kare onay kutusu
- Tüm hatırlatmalar kapatılabilir ("Hatırlatma gönderilmeyecek"); bu durumda bildirim izni hiç istenmez
  ve kurulum `remindersEnabled: false` ile tamamlanır
- Dokunulabilir öğelerde accessibilityRole/State/Label; ilerleme çubuğunda progressbar rolü

**Ölçüm:** `onboarding_step_viewed` (her adım), `onboarding_skipped`, `onboarding_completed`,
`notification_permission_result`, `onboarding_first_story_shown`, `onboarding_time_budget_selected`,
`onboarding_notification_time_selected`.

**Premium teklifi:** Kurulum bitince, kullanıcı ana sekmeye düştüğünde bir kez
gösterilir (`early_trial` / `onboarding_complete`). Kurulumu atlayan kullanıcıya
gösterilmez. Sonraki otomatik teklifler (`scheduled_offer`) yalnızca uygulama
öğleden önce ya da 18:00'den sonra açıldığında ve son tekliften en az 3 gün sonra
çıkar (`src/utils/paywallSchedule.js`). Premium kullanıcıya hiç çıkmaz.

**Reklamsız dönem:** Kurulumdan sonraki ilk 3 gün hikâye arası tam ekran reklam ve
akış içi reklam kartları gösterilmez (`src/utils/installGrace.js`). Kilitli içerikte
"reklam izle ya da Premium" seçeneği bu sürede de çalışır.

---

## 3. HomeScreen — Ana Sayfa

Uygulamanın ana içerik akışı. (Alt sekme: 🧭 Keşfet)

**Bölümler:**
- Öne çıkan / günün hikayesi
- Kategoriye göre filtrelenmiş hikaye akışı
- Günlük hedef paneli (bugün kaç hikaye okundu)
- Premium kullanıcılar için ek içerik

**Özellikler:**
- Kategori bazlı filtreleme (CategoryPill bileşeni)
- Kilitli hikayeler → Paywall yönlendirmesi
- Hikayeye tıklayınca StoryDetailScreen'e geçiş

---

## 4. StoryDetailScreen — Hikaye Okuma Ekranı

Bir hikayelerin tam içeriğinin okunduğu ekran.

**Özellikler:**
- **Kartlı okuma:** bölümlü (P1) hikâyeler tek tek odaklanan kartlarla okunur (`CardReader`); kart sayısı metne göre değişir. Diğer hikâyeler tek sayfa açılır. Metin arasında reklam yoktur.
- Animasyonlu başlık girişi (scroll ile parallax efekti)
- **Yazı boyutu ayarı** — kullanıcı font büyüklüğünü değiştirebilir
- **Favori** ekleme / çıkarma
- **Sonraya kaydet** (read later) özelliği
- **Paylaşım — "Kart Oluştur":**
  - **İçerik tipi** (çoklu seçim, Story/Reel'de birden fazla): Alıntı, Ders, Sorgula (yansıma), Hook
  - **6 tema (birleşik palet):** Ink (koyu), Paper (açık), Gold, Slate, Forest, Plum. Gold/Slate/Forest/Plum aksanları ve marka gold'u (`#C89B3C` / dark `#E5C27A`), rozet paylaşım ekranıyla (`BadgeShareSheet`) aynı renk dilini paylaşır — iki ekran arasında görsel tutarlılık sağlanır. (Eski Sun/Night/Emerald/Rose gradientleri kaldırıldı.)
  - **3 format:** Post (1:1), Story (9:16), Reel (9:16). Reel görsel olarak Story ile aynıdır; ek olarak panoya hazır bir reel senaryosu (`+script` rozetiyle belirtilir) ekler.
  - **Kart düzeni:** üç bölgeli (marka şeridi / dikeyde ortalı içerik / tek satır kaynak künyesi + CTA)
  - Paylaş butonu görsel hazırlanırken yükleniyor durumu gösterir
  - Pano'ya açıklama metni (caption + hashtag) kopyalama
  - Sistem paylaşım diyaloğu ile PNG paylaşımı
  - **Carousel — "Tüm kareleri kaydet":** Birden fazla içerik tipi seçildiğinde görünen ikincil buton. Her seçili mesajı **ayrı bir kart** olarak üretip galeriye kaydeder (`expo-media-library`), böylece kullanıcı Instagram'da çoklu seçimle carousel gönderisi oluşturur. Kanonik kare sırası: **Hook → Ders → Alıntı → Sorgula** (hook scroll'u durdurur, değer hemen ardından gelir, soru en sonda etkileşim tetikler). Kendi yükleniyor durumu vardır (paylaş butonundan bağımsız); caption otomatik panoya kopyalanır. iOS'ta yalnızca yazma izni (`NSPhotoLibraryAddUsageDescription`) istenir.
  - **Erişim:** Premium kullanıcılar serbest; ücretsiz kullanıcılar ödüllü reklam izleyerek veya Premium'a geçerek açar (oturum içinde bir kez)
- **Text-to-Speech** — Hikayeyi sesli dinleme
- **Ses kaydı** — Kullanıcı kendi sesini kaydedebilir (maks. 3 dk), kaydı yeniden dinleyebilir
- **Dil değiştirme** — Hikayeyi farklı dilde okuma
- **"Sohbette Kullan"** butonu → UseInConversationScreen'e geçiş
- **Reklam / Premium kapısı** — Ücretsiz hikaye limitine ulaşınca reklam izleme veya premium yönlendirmesi
- Hikaye tamamlandığında otomatik işaretleme ve rozet kontrolü

---

## 5. UseInConversationScreen — Sohbette Kullan

Hikayelerin sosyal ortamlarda kullanılmak üzere kısa versiyonlarına erişim ekranı.

**Micro-Variant Tipleri:**

| Tip | Açıklama |
|-----|----------|
| **Punchline** | En çarpıcı tek cümle çıkarım |
| **30 Saniye** | Hikayenin 30 saniyelik özeti |
| **Soru** | Düşündürücü soru formatı |
| **Anahtar Kontrast** | Hikayenin kilit karşıtlığı |

**Özellikler:**
- Her variant için tek tıkla kopyalama
- Platform bazlı paylaşım mesajı (hashtag, hook metni)
- **Storyteller Modu** (Premium) — Hikayeleri anlatmak için interaktif pratik modu
- **Instagram görsel kartı** (Premium) — Paylaşıma hazır görsel oluşturma
- Tüm variant'lar ücretsiz; Storyteller Modu ve görsel kart premium gerektirir
- Reklam izleme ile premium özellik kilidi açma seçeneği

---

## 6. LibraryScreen — Kütüphane

Kullanıcının kişisel hikaye koleksiyonunu görüntülediği ekran. (Alt sekme: 📚 Kütüphane)

**Koleksiyonlar:**

| Koleksiyon | İçerik |
|------------|--------|
| **Okunanlar** | Geçmişte okunan hikayeler |
| **Favoriler** | Yıldızlanan hikayeler |
| **Kullanılanlar** | "Sohbette kullan" ile kullanılan hikayeler (Premium) |

**Özellikler:**
- Koleksiyonlar arası sekme geçişi
- **Kategori filtresi** — Koleksiyonu kategoriye göre daraltma
- **Sıralama:** Son okunan / En çok okunan
- Sıralama modal diyaloğu
- Boş durum gösterimi

---

## 7. SearchScreen — Arama

Hikayeler arasında metin araması yapılan ekran. (Stack üzerinden açılır, Home'dan erişilir)

**Özellikler:**
- Gerçek zamanlı arama (180ms debounce)
- Yerel veritabanında tam metin araması
- **Son aramalar** — Kalıcı olarak saklanır (maks. 8 adet)
- **Popüler kategoriler** — Arama yapılmadan gösterilen kategori kısayolları
- **Öneri etiketleri** — 4 adet hazır arama önerisi
- Son aramalarda tek tek silme veya tümünü temizleme

---

## 8. ProgressScreen — İlerleme (Albor Yolu)

Alt sekme: İlerleme. `ProgressScreen` yalnızca `CareerPathExperience` (`src/components/career/`) bileşenini render eder ve sekme görüldüğünde `markPathTabSeen` çağırır. Durum `CareerPathContext` (`useCareerPath`) üzerinden gelir.

**Bölümler:**
- **Hero (`CareerHero`):** Gösterilen unvan, sonraki düğüm ve kalan adımlar.
- **Yol haritası (`CareerMap`, `CareerNodeSheet`):** Düğümler; bir düğüme dokununca ayrıntı sayfası açılır.
- **Ritim (`CareerRhythmSection`):** Okuma ritmi / seri bilgisi.
- **Öğrenilenler (`CareerLearnedSection`):** Yol boyunca öğrenilen içerik.
- **Yol değiştirme (`CareerPathSwitchSheet`):** Kullanıcı farklı bir yol seçebilir.
- **Modallar:** `CareerPromotionModal` (terfi), `LearningMilestoneModal` (öğrenme kilometre taşı), `CareerMigrationSummary` (eski ilerlemenin yola taşınması).

Eski rozet / ısı haritası / günlük hedef ekranı bu sekmeden kaldırıldı.

---

## 9. ProfileScreen — Profil & Ayarlar

Kimlik, okuma ritmi, tercihler, abonelik ve destek. (Alt sekme: 👤 Profil)
İlerleme ve rozetler burada değil, **Yolum** sekmesinde. Uygulamada hesap sistemi olmadığı için e-posta ve "Çıkış yap" yok.

**Yukarıdan aşağı:**

### 1. Kimlik başlığı
- Baş harfli düz avatar (yumuşak `primary` zemin), serif ad, Premium ise küçük "Premium" etiketi
- Adın altında Albor Yolu unvanı → dokununca Yolum sekmesi
- Misafirde: "Misafir kullanıcı" + "Adını ekle →" + "Paylaştığın kartlarda görünür."
- Başlığın tamamı dokunulabilir → ad düzenleme paneli (alttan açılır)

### 2. Premium şeridi (sadece ücretsiz kullanıcı)
- Tek satır: "Albor Premium · Tüm hikâyeler, reklamsız ›" → Paywall

### 3. Okuma ritmi
- **Günlük hedef:** 3'lü seçim — 1 hikâye (~3 dk) / 2 (~6 dk) / 3 (~9 dk)
- **Hatırlatmalar:** Ana açma/kapama anahtarı; açıkken Sabah / Öğle / Akşam (çoklu). Son saati kapatmak = hatırlatmaları kapatmak.
- Bildirim izni reddedildiyse: "Bildirimler kapalı — Ayarlar'dan aç" satırı (sistem ayarlarını açar)

### 4. İçerik
- **İlgi alanları · N konu ›** → alttan açılan panelde kategori seçimi (Keşfet'te önce bunlar gösterilir; hiçbiri seçili değilse hepsi)
- **Dil · Türkçe ›** → alttan açılan panelde EN / TR / ES / DE

### 5. Görünüm
- Tema: Aydınlık / Koyu / Sistem (Sistem = telefonun temasını takip eder)

### 6. Abonelik ve destek
- Premium'a geç (ücretsiz) veya Aboneliği yönet (premium → mağazanın abonelik sayfası)
- Satın alımları geri yükle
- Geri bildirim gönder (`info@alborapp.com`, e-postaya sürüm/cihaz bilgisi eklenir)
- Albor'u değerlendir (mağaza puanlama penceresi; yoksa mağaza sayfası; o da yoksa alborapp.com/{dil})
- Gizlilik Politikası / Kullanım Koşulları → `alborapp.com/privacy/{dil}`, `alborapp.com/terms/{dil}`

### 7. Alt kısım
- Kırmızı "Uygulama verilerini sıfırla" (onaylı) ve sürüm: "Albor 1.x.x"

### 8. Developer (sadece `__DEV__`)
- Premium anahtarı, Hikâye koleksiyonu seçimi, Bildirim testi

---

## 10. PaywallScreen — Premium Abonelik

Premium satın alma ekranı. Farklı bağlamlara göre değişen içerikle gelir. (Modal)

**Tetiklendiği Durumlar:**

| Kaynak | Mesaj Odağı |
|--------|-------------|
| Ücretsiz hikaye limiti | Daha fazla hikaye okuma |
| Erken deneme | Özel deneme teklifi |
| Storyteller Modu | Anlatıcı özellikleri |
| Görsel kart (image_card) | Paylaşılabilir kart oluşturma |
| Streak Freeze | Seriyi koruma |
| Kilitli hikaye | İçeriğe erişim |
| Profil | Genel premium değer önerisi |

**Özellikler:**
- Bağlama özel başlık, alt başlık ve değer listesi
- Plan seçimi (aylık / yıllık)
- Gizlilik politikası ve kullanım koşulları bağlantısı

---

## Desteklenen Diller

- 🇹🇷 Türkçe
- 🇬🇧 İngilizce
- 🇪🇸 İspanyolca
- 🇩🇪 Almanca

---

## Teknik Altyapı

| Bileşen | Teknoloji |
|---------|-----------|
| Framework | React Native + Expo |
| Navigasyon | React Navigation (Stack + Bottom Tab) |
| Veritabanı | Yerel SQLite (`expo-sqlite`) |
| Tema | Context API (açık/koyu mod, dinamik renkler) |
| Bildirimler | `expo-notifications` |
| TTS | `expo-speech` |
| Ses Kaydı | `expo-av` |
| Görsel Yakalama | `react-native-view-shot` (kartı PNG'ye çevirir) |
| Galeriye Kaydetme | `expo-media-library` (carousel kareleri) |
| Analizler | Özel `trackEvent` utility |
| Reklamlar | Rewarded ad sistemi (`ads.js`) |
| Yazı Tipleri | Inter + Playfair Display |
