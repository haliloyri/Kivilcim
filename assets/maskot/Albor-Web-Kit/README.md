# Albor web sitesi

Arşivi aç ve index.html dosyasını tarayıcıda görüntüle. Türkçe örnek sayfa yerel görsellerle çalışır. Ek paket kurmak gerekmez. Yerel sunucu için bu klasörde `python3 -m http.server 8080 --bind 127.0.0.1` çalıştırıp http://127.0.0.1:8080 adresini açabilirsin.

## Kodlama aracına verilecek dosyalar

Önce docs/01-Kodlama-Promptu.md dosyasını gönder. Ardından references/desktop.png ve references/mobile.png görsellerini ekle. Mobil referans iki kat çözünürlükte. Her ikisi de yeni kitap ayracı logosunu taşır.

- docs/02-Tasarim.md yerleşimi ve logoyu açıklar.
- docs/03-Gorsel-Promptlari.md yeni görseller için hazır komutları içerir.
- data/content.tr.json ana Türkçe metinleri, data/tokens.json renk ve ölçüleri, data/assets.json dosya listesini tutar.
- assets/brand altında açık zemin için albor-light.svg, koyu zemin için albor-dark.svg ve tek başına albor-mark.svg bulunur. Vektörler font gerektirmez. PNG karşılıkları şeffaftır.
- assets içindeki kaynak PNG’ler düzenleme, WebP dosyaları sayfa içindir. İkon ve font lisanslarını koru.
- index.html, site.css ve site.js bağımsız başlangıç örneğidir. Yeni metinler ve renkler için JSON dosyalarını değiştirip bu klasörde `node build.mjs` çalıştır. Bu işlem index.html dosyasını yeniden yazar. Kalıcı şablon düzenlemelerini build.mjs içinde yap. Ölçüler, fontlar ve bazı arayüz ifadeleri CSS ve şablonda tanımlıdır.

## Yayın öncesi

Referanslarda hedef tasarım yer alır. Örnek sayfada yalnızca Türkçe menü, örnek içerikler ve yerel form kontrolü vardır. Gerçek e-posta kaydı, mağaza, dil seçimi, tüm konular, gizlilik, koşullar ve destek bağlantıları bağlı değildir. Kartlar kısa sorular açar. Hikâye metinlerini, fiyat ve çıkış bilgisini yayın öncesinde doğrula. Sosyal paylaşım resmini gerçek alan adındaki mutlak adrese bağla. Tasarım referanslarını, kaynak dosyaları ve belgeleri canlı siteye yükleme.
