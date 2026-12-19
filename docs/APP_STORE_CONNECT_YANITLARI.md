# App Store Connect yanıtları ve gizlilik politikası düzeltmeleri (iOS)

**Hazırlanma:** 4 Kasım 2026 (18 Kasım 2026 offline sürüm için güncellendi) · `com.alborapp.app` 1.0.0 · kaynak: bu repodaki kod ve `ios/Pods` gizlilik manifestleri.

Bu dosya App Store Connect (ASC) formlarına girilecek yanıtları ve alborapp.com gizlilik politikasında değişmesi gereken yerleri toplar. Panel ve web sitesi bu repodan değiştirilmez; aşağıdakiler elle girilmeli.

---

## 1. Gizlilik politikası (alborapp.com/privacy)

**18 Kasım 2026:** ilk sürüm offline çalışıyor (`app.json` → `extra.supabase.enabled: false`). Albor sunucusuna kullanıcı verisi gitmiyor; hesap açılmıyor; push token alınmıyor. Tek istisna seslendirme: `audio-url` Edge Function'ına anon key ile yalnızca hikâye numarası ve dil gidiyor, ses Cloudflare R2'den akıyor (`AUDIO_LOOKUP_LIVE`). Gizlilik, Veri Silme, Destek ve Koşullar metinleri 4 dilde buna göre `../Spark-Website/app/legal-copy.ts` içinde yeniden yazıldı (yerelde, henüz yayınlanmadı). Yayın: site reposunda gözden geçir, commit et, deploy et; sonra `https://alborapp.com/privacy/tr` ve `/data-deletion/tr` sayfalarını tarayıcıda kontrol et.

Yeni metnin özü:

| Konu | Metin |
|---|---|
| Uygulama verisi | Profil adı, okuma geçmişi, favoriler, rozetler, ilerleme, ayarlar, ses kayıtları yalnızca cihazda |
| Hesap | Yok; bulut veritabanı yok; hatırlatmalar yerel |
| Seslendirme | Supabase'e hikâye numarası + dil, ses Cloudflare R2'den; ikisi de IP görür; kimlik gönderilmez |
| Google AdMob | AEA ve Birleşik Krallık dışında reklam; UMP onayı, sonra ATT; IDFA yalnızca izinle; IP (yaklaşık konum), cihaz bilgisi, reklam etkileşimi, çökme/performans |
| RevenueCat + Apple | Rastgele uygulama kullanıcı kimliği, satın alma geçmişi; ödeme bilgisini Albor görmez |
| Silme | Profil → Hesabımı sil cihazdaki tüm veriyi siler; RevenueCat kaydı ve erken erişim için e-posta |
| Gelecek | Hesap veya bulut eşitleme eklenirse politika o sürümden önce güncellenir |

Supabase yeniden açılırsa (`enabled: true`) bu metin ve 2. bölüm yeniden yazılmalı.

---

## 2. App Privacy formu (ASC → App Privacy)

Offline sürüm için (Supabase kapalı). Cihazdan çıkmayan veri Apple tanımında "toplanmış" sayılmaz; Albor'un kendi verisi bu yüzden tabloda yok.

**"Bu uygulamadan veri topluyor musunuz?" → Evet** (AdMob ve RevenueCat yüzünden).

| Apple veri türü | Kim topluyor | Kullanıcıya bağlı | Takip | Amaç |
|---|---|---|---|---|
| Identifiers → **Device ID** | Google AdMob (IDFA, yalnız ATT izniyle) | Hayır | **Evet** | Third-Party Advertising; Analytics |
| Identifiers → **User ID** | RevenueCat (rastgele uygulama kullanıcı kimliği) | Hayır | Hayır | App Functionality |
| Purchases → **Purchase History** | RevenueCat | Hayır | Hayır | App Functionality |
| Usage Data → **Product Interaction** | Google AdMob | Hayır | Hayır | Third-Party Advertising; Analytics |
| Usage Data → **Advertising Data** | Google AdMob | Hayır | Hayır | Third-Party Advertising; Analytics |
| Location → **Coarse Location** | Google AdMob (IP) | Hayır | Hayır | Third-Party Advertising; Analytics |
| Diagnostics → **Crash Data**, **Performance Data**, **Other Diagnostic Data** | Google AdMob | Hayır | Hayır | Third-Party Advertising; Analytics |

Toplanmayanlar: ad, e-posta, telefon, adres, sağlık, finans bilgisi, kişiler, okuma geçmişi (cihazda), ses kayıtları (cihazda), fotoğraflar (yalnız ekleme izni), arama/tarama geçmişi.

Not: `ios/Albor/PrivacyInfo.xcprivacy` ve `app.json` `ios.privacyManifests` hâlâ Albor'un Name, User ID, Device ID ve Product Interaction topladığını beyan ediyor (online sürüme göre). Fazla beyan ret sebebi değildir; Supabase kalıcı olarak kapalı kalacaksa bu kayıtlar ayrıca sadeleştirilebilir.

**Gizlilik politikası URL'si:** `https://alborapp.com/privacy` (1. bölümdeki yeni metin yayınlandıktan sonra).

---

## 3. Yaş derecelendirmesi anketi (ASC → App Information → Age Rating)

Önerilen yanıtlar (son karar sizde):

- Şiddet, cinsellik/çıplaklık, küfür, korku, uyuşturucu/alkol/tütün, kumar, yarışma: **Yok**
- Tıbbi/tedavi bilgisi veya sağlık/zindelik konuları: **Seyrek/hafif** — Sağlık kategorisindeki kitap özetleri genel bilgi veriyor, teşhis/tedavi önermiyor
- Kullanıcı üretimi içerik, mesajlaşma/sohbet: **Yok** (paylaşım kartları yalnız sistem paylaşım menüsüyle dışarı çıkıyor)
- Sınırsız web erişimi: **Hayır** (kitap linkleri Safari'de açılıyor, uygulama içi tarayıcı yok)
- Reklam: **Evet** (Google AdMob)
- Uygulama içi ebeveyn denetimi / yaş doğrulama: **Hayır**

---

## 4. App Review bilgileri (ASC → App Review Information)

**Giriş gerekli mi:** Hayır. Demo hesap gerekmez.

**Notes (İngilizce, olduğu gibi yapıştırılabilir):**

```
Albor does not require sign-in and does not create an account. All app data (reading history, favorites, badges, progress, settings) stays on the device; no user data is sent to a server in this version.

- Stories: complete the short onboarding, then open any story from Home.
- Premium: Profile > Go Premium (or any locked story) opens the paywall. Monthly and yearly subscriptions are handled by Apple In-App Purchase via RevenueCat; use a Sandbox account.
- Restore purchases: on the paywall and in Profile.
- Data deletion (5.1.1(v)): there is no server account. Profile > Delete account erases all app data on the device and resets the app.
- Ads: Google AdMob with Google UMP consent and App Tracking Transparency. Ads are disabled when the device region is in the EEA or the UK.
- Story narration is available for selected stories only (for example "Human-machine integration" in English); the Listen button is disabled when a story has no narration. Free users can start narration 3 times; after that, Listen opens the Premium paywall (unlimited listening). The app looks up narration with a story number and language only; no account is involved.
- Photo library: add-only permission, used only to save share cards the user creates.
- Microphone: used only to record and play back the user's own reading; recordings stay on the device.
```

**İletişim:** ad, telefon, e-posta alanlarını doldurun (`info@alborapp.com` destek adresi olarak kullanılabilir).

---

## 5. DSA trader beyanı (ASC → Business → Digital Services Act)

Karar sizin: uygulama ücretli ürün ve reklam içerdiği için Apple'ın tanımında büyük ihtimalle **trader** sayılırsınız. Trader seçerseniz adres, telefon ve e-posta AB App Store sayfasında görünür; telefon ve e-posta Apple tarafından doğrulanır. AB'de yayınlamayacaksanız bu adım AB ülkelerini kapatarak ertelenebilir.

---

## 6. Hâlâ panel/kişi gerektiren maddeler

- Supabase migration'ları (`20261002000000_delete_my_account.sql`, `20261104000000_delete_my_account_push_tokens.sql`) offline sürüm için gerekmiyor; Supabase açılmadan önce canlıya uygulanmalı.
- Gerçek iPhone ekran görüntüleri (6.9 inç, 1320×2868): `scripts/generate-screenshots.mjs` çıktıları SVG taslak, mağazaya uygun değil.
- İçerik hakları: kitaplardan türetilen metinler, kapaklar ve seslendirmeler için kullanım dayanağı.

---

## 7. Guideline 2.1 "Information Needed" yanıtı (29 Kasım 2026)

Apple ilk gönderimde 6 maddelik bilgi istedi. Aşağıdaki metin ASC → App Review Information → **Notes** alanına yapıştırılacak (sınır 4000 karakter). `[...]` yerlerini doldur. Ekran kaydını aynı bölümdeki **Attachment** alanına yükle ya da liste dışı (unlisted) bir bağlantı ver.

```
1. SCREEN RECORDING
Recorded on a physical [IPHONE MODEL] running iOS [VERSION]. Attached in App Review Information > Attachment.
It starts with launching the app and shows: onboarding, reading a story, the daily free limit, the paywall, a Sandbox purchase, Restore purchases, narration, a share card, and Profile > Delete account.
Albor has no registration, no login and no user-generated content shared between users, so there is no login, reporting or blocking flow.

2. PURPOSE AND TARGET AUDIENCE
Albor is a reading app for adults who want the key ideas of well-known non-fiction books, company cases and historical events but rarely find time for full books. Each story is a short text in our own words, in Turkish, English, Spanish and German. A daily allowance, a progress path, favorites, streaks, reminders, narration and share cards help turn reading into a daily habit.

3. SETUP AND MAIN FEATURES
No login, demo account or sample files are needed.
- Launch the app and complete the short onboarding. The Premium paywall appears once; close it with X to reach Home.
- Free users can open 3 new stories per day. On Home, a 4th story opens a sheet: watch a rewarded ad for that story, or go Premium. Where ads are off, and from Search, the paywall opens directly.
- Premium: Profile > Go Premium. Monthly and yearly auto-renewable subscriptions via Apple In-App Purchase. Any free trial is shown on the paywall to eligible users.
- Restore purchases: on the paywall and in Profile.
- Narration: set the language to English, search for "Human-machine integration", open it and tap Listen. Narration exists for selected stories only. Free users can start it 3 times; then the paywall opens.
- Share card: free users unlock it with a rewarded ad or Premium.
- Data deletion: no server account exists. Profile > Delete account (bottom of the page) erases all app data on the device and resets the app.
- Permissions: notifications (local reminders), photo library add-only (saving share cards), microphone (recording the user's own reading; recordings stay on the device), tracking (ads only; the app works fully if declined).

4. EXTERNAL SERVICES
- Apple In-App Purchase and RevenueCat: subscriptions and entitlement status (random app user ID).
- Google AdMob and Google User Messaging Platform: ads and ad consent. Consent and App Tracking Transparency are requested before any ad request. In-feed ads start 3 days after install; optional rewarded ads are available from day one.
- Supabase Edge Function: finds a narration file from the story number and language.
- Cloudflare R2: streams the narration audio.
The story catalogue is bundled in the app. No authentication service, no active analytics SDK and no AI service is used at runtime.
AI disclosure: we use AI tools (Anthropic Claude) to help draft stories, and our team reviews them before release. Narration is pre-generated with ElevenLabs synthetic voices. Nothing is generated on demand.

5. REGIONAL DIFFERENCES
Stories and features are the same in every region. The only difference is ads: none are shown when the device region is in the EEA or the UK, so extras that can be unlocked with a rewarded ad elsewhere require Premium there. Prices follow each App Store storefront.

6. REGULATED INDUSTRY / THIRD-PARTY MATERIAL
Albor does not operate in a regulated industry. Stories summarize and discuss ideas from published books and public events in our own words. The app does not include full book texts, chapters or cover art. Some stories contain short quotations, and book titles and authors are named as sources. Health-related stories are general information, not medical advice.
```

Kayıt sırası (gerçek iPhone, en güncel iOS, Ayarlar → Denetim Merkezi → Ekran Kaydı; Sandbox hesabı Ayarlar → App Store → Sandbox Hesabı altında açık olmalı):

1. Uygulamayı sil, TestFlight veya Xcode'dan yeniden kur; kaydı başlat, uygulamayı ana ekrandan aç.
2. Onboarding'i tamamla; çıkan izin isteklerini (UMP, ATT, bildirim) göster. Açılan paywall'u X ile kapat.
3. Ana sayfadan bir hikâye aç, okuyup sonuna in; favoriye ekle.
4. Dili İngilizce yap, Ara'dan "Human-machine integration" hikâyesini aç, Dinle'ye bas (bu hikâyenin sesi yalnız İngilizcede var).
5. Üçüncü hikâyeyi de aç; ardından ana sayfadan dördüncüyü dene. Reklam/Premium sayfası açılır; Premium'u seç, paywall görünsün.
6. Yıllık planı Sandbox hesabıyla satın al; kilitli hikâyenin açıldığını göster.
7. Bir paylaşım kartı oluştur, galeriye kaydet (fotoğraf izni görünsün; kart Premium'da reklamsız açılır).
8. Profil → Satın alımları geri yükle.
9. Profil → en altta Hesabımı sil; onayla, uygulamanın sıfırlandığını göster.
