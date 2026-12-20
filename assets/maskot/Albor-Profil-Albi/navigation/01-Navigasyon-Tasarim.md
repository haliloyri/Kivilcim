# Albor • Alt navigasyon tasarım promptu

Albor mobil okuma uygulamasının ortak alt sekme çubuğunu tasarla. Albor-Alt-Navigasyon.png dosyasını görsel hedef, navigation.json dosyasını sayısal kaynak olarak kullan. Sekmeler aynı ekranda aşağıdaki sırada görünür. Her durumdaki seçimi göster.

| Türkçe | English | Deutsch | Español | Lucide |
|---|---|---|---|---|
| Ana Sayfa | Home | Startseite | Inicio | House |
| Kitaplık | Library | Bibliothek | Biblioteca | Library |
| Yolum | My Path | Mein Weg | Mi camino | Route |
| Profil | Profile | Profil | Perfil | UserRound |

- Ana içerikle aynı düz zeminde, üstte bir fiziksel piksel çizgi. Gölge, yüzen kapsül, rozet, maskot, ortaya ek düğme veya animasyonlu sayaç ekleme. Bir seferde tek sekme seçili olsun.
- 390 genişlikte iki yanda 7 boşluk ve eşit 94 birimlik dört hücre. Merkezler 54, 148, 242 ve 336. Diğer genişliklerde oransal dağıt. Her hücrenin tamamı etkileşimli. En az 48 × 48 dokunma alanı.
- Üst boşluk 9, ikon 23, aralık 4, Inter 11,5 / 16 etiket, alt boşluk 6. Gövde 58 ve altında gerçek güvenli alan. Referans toplamı 87 birimdir, 29 sadece örnek alt boşluktur. Referanstaki çizgi bu alana dahildir.
- Seçili sekme ikon çizgisi 24 birimlik görünüm kutusunda 2,1 ve yazı kalınlığı 700. Pasif durumda 1,65 ve 400. Etiket her zaman görünür. Açık tema zemin #FFF9EF, seçili #A4431E, pasif #625F5C, çizgi #DDD4C7. Koyu tema zemin #101E30, seçili #FFBE82, pasif #AFBED0, çizgi #39495A.
- 4 aktif durum × 2 tema × 4 dil. Her birini ayrı bileşen varyantı olarak tanımla. Büyük yazıda doğal sarma ve ortak büyüyen yükseklik kullan. Seçim için yalnız renk kullanma. Ekran okuyucuyla sekme adı ve seçili durumu duyulmalı.
