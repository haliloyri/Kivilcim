# Başarı Rozetleri

Kaynak: `src/utils/badges.js` (rozet modalı, `AppNavigator.js` → `CelebrationCard`) ve `src/utils/yolumData.js` (hikâye yolu, Yolum › Başarılarım). Metinler TR i18n'den (`src/locales/i18n.js`).

## Rozet modalı (25 rozet)

"Yolda" sütunu: rozetin hikâye yolundaki karşılığı.

| Kategori | ID | İkon | Başlık | Alt başlık | Tanım | Yolda |
|---|---|---|---|---|---|---|
| Okuma Sayısı | first_read | ✨ | İlk Işık | İlk hikâyeni oku | Yolculuğuna ilk ışığı getirmek için ilk hikâyeni oku. | ✅ İlk Işık |
| Okuma Sayısı | explorer | 🧭 | Kaşif | 10 Hikâye | Kaşif rozetini kazanmak için 10 hikâye oku. Keşfetmeye devam! | ⚠️ Adı aynı, koşulu farklı |
| Okuma Sayısı | sage | 📜 | Bilge | 25 Ders | Bilge olmak için 25 hikâye oku. Bilgi her hikâyeyle büyür. | — |
| Okuma Sayısı | bookworm | 📚 | Kitap Kurdu | 50 Hikâye | Kitap Kurdu rozetini kazanmak için 50 hikâye oku. Gerçek bir okur! | — |
| Seri | streak_7 | 🔥 | 7 Gün | Kesintisiz | Ard arda 7 gün hikâye oku. Düzenlilik başarının anahtarı! | — |
| Kategori Çeşitliliği | cat_variety_3 | 🗺️ | Meraklı | 3 Kategori | 3 farklı kategoriden hikâye oku. Ufkunu genişlet! | — |
| Kategori Çeşitliliği | cat_variety_5 | 🌍 | Çok Yönlü | 5 Kategori | 5 farklı kategoriden hikâye oku. Her konuda bilgili! | ⚠️ Koşulu Kâşif ile aynı |
| Kategori Çeşitliliği | cat_variety_10 | 🌐 | Bilge Gezgin | 10 Kategori | 10 farklı kategoriden hikâye oku. Gerçek bir bilge gezgin! | — |
| Tek Kategoride Uzmanlık | cat_master_5 | 🎯 | Odaklı | 1 Kategoride 5 | Bir kategoride 5 hikâye oku. İlgi alanını buldun! | — |
| Tek Kategoride Uzmanlık | cat_master_10 | 🏅 | Uzman | 1 Kategoride 10 | Bir kategoride 10 hikâye oku. Uzmanlık yolunda! | — |
| Tek Kategoride Uzmanlık | cat_master_25 | 👑 | Otorite | 1 Kategoride 25 | Bir kategoride 25 hikâye oku. Tanınan bir otorite! | — |
| Tek Kategoride Uzmanlık | cat_master_50 | 💎 | Usta | 1 Kategoride 50 | Bir kategoride 50 hikâye oku. Gerçek ustalık! | — |
| Tek Kategoride Uzmanlık | cat_master_100 | 🌠 | Efsane | 1 Kategoride 100 | Bir kategoride 100 hikâye oku. Efsanevi bir başarı! | — |
| Felsefe Özel | philosopher | 🏛️ | Filozof | Felsefe 5 | Filozof olmak için Felsefe kategorisinden 5 hikâye oku. | — |
| Kaydetme | save_5 | 💾 | Koleksiyoncu | 5 Kayıt | 5 hikâyeyi kütüphanene kaydet. Koleksiyonuna başla! | — |
| Kaydetme | save_10 | 📌 | Küratör | 10 Kayıt | 10 hikâye kaydet. Kişisel bir kütüphane! | — |
| Kaydetme | save_50 | 🗄️ | Arşivci | 50 Kayıt | 50 hikâye kaydet. Etkileyici bir arşiv! | — |
| Kaydetme | save_100 | 🏆 | Kütüphaneci | 100 Kayıt | 100 hikâye kaydet. Kendi özel kütüphanen! | — |
| Paylaşım | share_1 | 📤 | Paylaşımcı | 1 Paylaşım | İlk hikâyeni paylaş. Işığı yay! | — |
| Paylaşım | share_10 | 📣 | Tanıtıcı | 10 Paylaşım | 10 hikâye paylaş. Etrafındakilere ilham ver! | — |
| Paylaşım | share_20 | 🔗 | Bağlayıcı | 20 Paylaşım | 20 hikâye paylaş. Hikâyelerle köprüler kur! | — |
| Paylaşım | share_30 | 📡 | Yayıncı | 30 Paylaşım | 30 hikâye paylaş. Sesin geniş kitlelere ulaşıyor! | — |
| Paylaşım | share_50 | 🌟 | Fenomen | 50 Paylaşım | 50 hikâye paylaş. Gerçek bir hikâye fenomeni! | — |
| Sohbette Kullanım | icebreaker | 🗣️ | Icebreaker | İlk Başlatıcı | Conversation Starter varyantını bir kez gerçek sohbette kullan. | ✅ Sohbet Başlatan |
| Sohbette Kullanım | storyteller | 🎙️ | Storyteller | 10 Anlatım | Sohbetlerde 10 hikâye varyantını gerçek hayatta kullan. | — |

Not: `badges.js` dosyasında sohbet rozetleri ayrı başlık altında değil, Paylaşım grubunun sonunda. Burada okunsun diye "Sohbette Kullanım" adıyla ayrıldı.

## Hikâye yolu (4 rozet)

`buildBadges` — `src/utils/yolumData.js:81`

| ID | Ad | Nasıl kazanılır | Kazanınca |
|---|---|---|---|
| ilk-isik | İlk Işık | İlk hikâyeni oku. | İlk hikâyeni okudun. Yolun buradan başladı. |
| kasif | Kâşif | Beş farklı konuda hikâye oku. | Beş farklı konuda hikâye okudun. İlkinden bu yana neler değişti? |
| sohbet | Sohbet Başlatan | Bir hikâyenin sorusunu gerçek bir sohbette kullan. | Bir hikâyenin sorusunu gerçek bir sohbete taşıdın. |
| rota | Rota Tamamlayan | Bir kariyer rotasındaki tüm hikâyeleri oku. | Bir kariyer rotasındaki tüm hikâyeleri okudun. |

## Uyumsuzluklar

- **Kaşif:** Modalda 10 hikâye okuyunca açılıyor. Yoldaki "Kâşif" 5 farklı konu istiyor; bu koşul `cat_variety_5` ("Çok Yönlü") ile aynı. Yazımı da farklı: "Kaşif" / "Kâşif".
- **Rota Tamamlayan:** Yalnızca hikâye yolunda var. Modaldaki 25 rozetin hiçbiri karşılık gelmiyor.
- **Dil:** "Icebreaker", "Storyteller" ve "Conversation Starter" TR metinde İngilizce kalmış.
