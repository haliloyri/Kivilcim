# Uygulama görevi • Alt navigasyon

Mevcut Albor mobil deposunda çalış. 01-Navigasyon-Tasarim.md, navigation.json ve hedef dilde states/tr/light, states/tr/dark içindeki seçili durumları incele. Diğer diller için states/en, states/de ve states/es kullan. Teknoloji, tema, dil, yönlendirme ve durum yönetimi altyapısını tespit et. Mevcut sekme kabuğunu güncelle, ikinci bir alt menü ekleme. Bu görevin çıktısı çalışan kod, testler ve doğrulama raporudur.

1. navigation.json kimliklerini uygulamanın gerçek rotalarıyla eşleştir. Yazı dilinden bağımsız kararlı kimlik kullan. Aktif sekmeyi navigasyon durumundan türet. Doğrudan bağlantı, geri hareketi ve sistem geri tuşunda doğru sekme seçilsin.
2. Sekmelerin kendi geri yığınlarını, kaydırma konumunu, Kitaplık filtresini ve okuma durumunu koru. Aktif sekmeye dokunulduğunda aynı rotayı yeniden ekleme. Mevcut yeniden seçim davranışını koru. Sekme değişimi veri kaynaklarını sıfırlamasın.
3. Araç çubuğu Ana Sayfa, Kitaplık, Yolum ve Profil köklerinde görünür. Okuyucu, tam ekran arama ve Sohbette Kullan mevcut bağımsız akışlarda açılır. Geri dönüş aynı sekmeyi ve içeriği geri yükler.
4. Alt güvenli alanı sistemden al ve yalnız bir kez uygula. Son liste öğesi menünün üzerine kayabilsin. Klavye ve yatay görünümde uygulamanın platform davranışını koru. Yazı büyüyünce sabit 58 yüksekliğine sıkıştırma.
5. Mevcut Lucide paketi varsa onu kullan. Yoksa icons/ içindeki currentColor SVG'leri temaya göre renklendir. SVG desteklenmiyorsa light ve dark simge PNG'lerini 23 mantıksal birimde kullan. Ekran referanslarını resim olarak tabana yapıştırma. 180 ms renk geçişi kullanılabilir. Hareket azaltma seçeneğine uy.
6. Her sekmede ad, rol, seçili durumu ve sıra bilgisi erişilebilir olsun. Etiket ve ikon tek hedef olarak okunsun. Dört dilde metinleri uygulamanın çeviri sistemine ekle.
7. 320, 390 ve 430 genişlikte, iki temada, büyük yazıda, alt güvenli alanı olan ve olmayan cihazlarda kontrol et. Sekme değişimi, derin bağlantı, geri dönüş, ekran okuyucu ve kaydırma konumunu test et. Test, lint ve derlemeyi çalıştır. Görsellerle karşılaştır, sapmaları düzelt. Çalıştırılamayan kontrolleri ve değiştirilen dosyaları belirt.
