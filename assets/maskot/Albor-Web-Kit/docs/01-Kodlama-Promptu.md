# Albor tanıtım sayfasını uygula

Mevcut web projesinin dizinlerini, talimatlarını, yönlendirme sistemini, çeviri altyapısını ve varsa üyelik servisini incele. Ana sayfayı mevcut teknolojiyle geliştir. Ayrı bir proje kurma. Bu paket bağımsız kullanılacaksa index.html, site.css ve site.js üzerinden ilerle.

İki referans görselini aç. Yeni logo için assets/brand içindeki SVG dosyalarını kullan. Görselleri sayfa arka planına bütün ekran olarak yerleştirme. Üst alan, örnek hikâye, hikâye kartları, uygulama özellikleri, sık sorulanlar, kayıt formu ve alt bilgiyi ayrı bileşenler olarak hazırla. İçeriği data/content.tr.json üzerinden, renkleri data/tokens.json üzerinden yönet.

1. Büyük ekranda manzara üstüne iki sütun yerleştir. Küçük ekranda metni üstte, telefonu altta göster. Menü düğmesini klavye ve ekran okuyucuyla erişilebilir yap. Açık menü Escape ile kapansın.
2. Erken erişim düğmelerini kayıt alanına, örnek hikâye bağlantısını Polaroid bölümüne taşı. Üç düşünme seçeneği aynı alandaki metni değiştirsin. Kartlar gerçek hikâye rotalarına gitsin. Eksik rotalar için önizleme metnini açıkça belirt.
3. Türkçe, İngilizce, Almanca ve İspanyolca için mevcut çevirileri kullan. Çevirisi hazır olmayan dili menüye ekleme. Ekran görselleri de mümkün olduğunda dil ile eşleşsin.
4. Onay kutusu varsayılan olarak boş olsun. Formu yalnızca doğrulanmış kayıt servisine bağla. Gönderim, hata, mükerrer adres ve başarı durumlarını ayır. Başarıyı sunucu yanıtından sonra göster. Bağlantı yoksa formu gizle veya örnek olarak işaretle. E-posta adresini URL’ye, analitik olaylarına veya loglara ekleme.
5. Ürün sahibi tarafından sağlanan gizlilik, koşullar ve destek hedeflerini bağla. Gerçek hedefi bulunmayan bağlantıları gösterme. Lansman tamamlandıysa erken erişim yerine yalnızca doğrulanmış mağaza bağlantılarını kullan.
6. Favicon ve paylaşım görselini tanımla. Üst görsel dışındaki ağır medyayı ihtiyaç oldukça yükle. Telefon görselleri için boyut ayır. Odak işaretlerini koru.
7. 320, 390, 768, 1024 ve 1440 piksel genişliklerde menü, yatay taşma, yazı boyutu, form klavyesi ve görsel kırpmasını test et. Üretim derlemesini çalıştır. Görsel farkları, test sonuçlarını ve bağlantısı eksik servisleri bildir. Yayına alma.
