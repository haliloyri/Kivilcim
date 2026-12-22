---
name: albor-screen-design
description: Albor mobil uygulamasında ekran tasarlarken, mevcut ekranı yenilerken veya tasarımı React Native'e aktarırken kullan. Ortak görsel dili, ekran referanslarını ve erişilebilir durumları uygular.
---

# Albor ekran tasarımı

## Başlangıç
1. AGENTS.md, codex/01-Albor-Tasarim.md ve codex/tokens.json dosyalarını oku.
2. Görevdeki ekranın codex altındaki klasörünü bul. İlgili tasarım belgesini, yerel JSON ölçülerini ve varsa açık/koyu referans görsellerini incele. Referansları görüntü olarak aç; yalnızca ilgili ekranın belgelerini yükle.
3. Mevcut ekranı, navigasyonu, tema tokenlarını, yerelleştirmeyi ve veri kaynaklarını incele. Kullanıcının istediği kapsamı koru. Ekrana özgü ölçüleri ortak ölçülere tercih et; örnek metin ve sayıları gerçek veri kabul etme.

## Ortak tasarım
- Gün doğumu ve basılı kitap hissi: sıcak kâğıt zemini, mürekkep tonları, sakin guaj çizimleri. Hiyerarşiyi tipografi, boşluk ve ince ayırıcılarla kur. İç içe kart, yoğun gölge, cam efekti, gereksiz sayaç ve baskı ekleme.
- Renkleri tokens.json anlamsal rolleriyle mevcut tema katmanına eşleştir. Açık/koyu ve sistem tercihini destekle; bileşenlere hex gömme.
- Lora başlık ve okuma metni; Inter arayüz, etiket ve düğme. Başlangıç ölçüleri tokens.json içindedir. 390 × 844 mantıksal birim referanstır. Kenar 22, dar ekranda 16; aralıklar 4/8/12/16/24/32. Ana düğme en az 54, yarıçap 15.
- Bir görünümde tek dolu ana eylem. Güvenli alanı cihazdan al. Dokunma alanı iOS 44, Android 48 veya üzeri. Normal metinde 4,5:1 kontrast hedefle. Büyük yazıda içeriği büyüt veya kaydır; metni küçültme.
- Alt sekmeler Ana Sayfa, Kitaplık, Yolum, Profil sırasındadır. Seçimi ikon, kalın yazı ve erişilebilir seçili durumuyla belirt. Sekme konumlarını koru.
- Resmî logoyu getLogo üzerinden kullan. Albi turuncu kumaş kitap ayracıdır; anlamlı bir anda en fazla bir poz, şeffaf ve oranı korunmuş. Her ekrana ekleme. Görsel içine metin veya kontrol gömme.

## Ekrana göre kaynak seçimi
- Ana Sayfa: codex/Albor-Anasayfa/02-Ana-Sayfa.md — tek günün hikâyesi, okuma ve tamamlanma durumları.
- Kitaplık: codex/Albor-Kitaplik-Yeni/03-Kitaplik-Tasarim.md ve tokens.json — arama, kaydedilenler, hikâye/kitap/konu sekmeleri.
- Yolum: codex/Albor-Yolum/03-Yolum-Tasarim.md ve navigation/01-Navigasyon-Tasarim.md — gerçek rota, geçmiş, rozetler; yarış veya seri baskısı yok.
- Profil: codex/Albor-Profil/03-Profil-Tasarim.md ve profile.json — tercihler ve erişilebilir seçim panelleri.
- Sohbet: codex/Sohbet/02-Sohbet-Kodlama.md ve tokens.json — toplantı/birebir, isteğe bağlı prova ve kayıt.
- Okuyucu sonu: codex/BirAnDur/Uygulama.md ve codex/Albor-Akis-Kiti/README.md.
- Kota: codex/GunlukLimit/Uygulama.md ve ilgili tokens.json — doğrulanmış haklar, isteğe bağlı reklam ve plan seçimi.
- Açılış: codex/Albor-Splash/README.md — gerçek yükleme durumuna bağlı geçiş.
- Yeni görsel gerekirse codex/03-Gorsel-Promptlari.md. Kategori yedeği için codex/AlborUX 2/Albor-UX-Prompt.md içindeki kuralları kullan; önce hikâyenin kendi görselini seç.

## Uygulama
1. Kullanıcının hedefini, ana eylemi ve ekran durumlarını belirle. Görsel referanstaki örnekleri gerçek içerikten ayır.
2. Mevcut React Native bileşenlerini, Context hooklarını ve tema sistemini kullan. Gerçek veriyi bağla; DB hazır olma korumalarını ve mevcut iş kurallarını koru.
3. Yükleme, boş, hata, başarı ve gerekiyorsa çevrimdışı durumlarını ele al. Geç yanıtların yeni seçimi ezmesini ve çift işlemi önle. Mikrofon ve paylaşımı yalnızca açık kullanıcı eylemiyle başlat; başarıyı sonuç doğrulanınca göster.
4. Metinleri src/locales/i18n.js üzerinden tr/en/es/de için ekle. Uzun çevirilerde doğal sarma, ekran okuyucu etiketleri ve hareket azaltma tercihini koru.
5. Referansla hiyerarşi, kırpma, güvenli alan, kaydırma ve eylem erişimini karşılaştır. Kullanıcı doğrulama isterse uygun cihaz ve tema kontrollerini çalıştır; yapılan değişiklikleri ve doğrulanamayan noktaları bildir.
