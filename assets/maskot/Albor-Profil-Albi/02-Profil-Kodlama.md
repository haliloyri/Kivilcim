# Profil geliştirme görevi

Proje talimatlarını ve mevcut kullanıcı modeli, tema, ayarlar, okuyucu, oynatıcı ve bildirim kodunu incele. Profil sekmesini mevcut mimaride geliştir. Ortak navigasyonu bir defa göster. Kaydırma konumunu ve paneli açan satırın odağını dönüşte koru.

## Ayarların işleyişi

Her panel açıldığında güncel değeri taslağa kopyala. Vazgeç, geri, dışarı dokunma ve aşağı sürükleme taslağı silsin. Kaydet sırasında yinelenen istekleri engelle. Başarıda durumu yenile ve paneli kapat. Hata olursa eski kaydı koru, panelde taslağı ve yeniden deneme eylemini göster.

| Görünüm | Veri ve davranış |
|---|---|
| 01 Profil | Kullanıcı adını oturumdan al. Ad yoksa düzenleme eylemini koru. Yüklemede eski kullanıcının verisini gösterme. Ağ hatasında geçerli önbellek veya yeniden deneme sun. |
| 02 Profili düzenle | Görünen adın çevresindeki boşlukları temizle. Boş adı kaydetme. Uzunluk kuralını mevcut servisten al. |
| 03 İlgi alanlarım | Kitaplık konu kataloğunu kullan. Seçimleri kalıcı konu kimlikleriyle sakla. Örnek dizinin sıra numaralarını kullanma. Konu sayısını kayıt sonrası güncelle. |
| 04 Dil | tr, en, es, de değerlerini uygulama diline bağla. Sekme adları ve ayarlar aynı anda yenilensin. İçerik dili bağımsızsa değiştirme. |
| 05 Görünüm | Açık, koyu ve sistem seçeneklerini tema yöneticisine bağla. Sistem modunda cihaz değişikliklerini izle. |
| 06 Yazı boyutu | Örnek cümleyi panelde anında güncelle. Kaydedilen değeri okuyucuda uygula. Sistem erişilebilirlik ölçeğini koru. |
| 07 Sesli okuma | Oynatıcının desteklediği hızları göster. Sayısal hız değerini sakla. Hız değişince oynatmayı kendiliğinden başlatma. |
| 08 Hatırlatıcı | İlk etkinleştirme onayında izin iste. İzin reddinde etkin gösterme. Seçilen yerel saate tek günlük bildirim planla. Değişiklikte eski planı değiştir, kapatınca iptal et. |

Hesap ve gizlilik ile Yardım ve geri bildirim mevcut uygulama rotalarına açılsın. Tanımlı olmayan hedefleri ve servisleri raporla. Örnek onay mesajıyla işlem tamamlanmış gibi gösterme.

## Kontrol

İki temada dört dili, 320 ve 390 birim genişliği, büyük sistem yazısını, uzun adı, sıfır ve tek konuyu kontrol et. Klavye açıkken kaydetme, vazgeçme, çevrimdışı kayıt hatası, bildirim reddi, yeniden başlatma ve hesap değiştirmeyi sınayın. Ekran okuyucu satır adını, mevcut değeri ve seçim durumunu duyursun.
