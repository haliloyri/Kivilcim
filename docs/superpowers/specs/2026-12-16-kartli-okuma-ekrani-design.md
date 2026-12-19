# Kartlı okuma ekranı: kısa tasarım

Durum: onaylandı (2026-12-16)
Girdi: kullanıcının mockup'ı ve "Hikâye Detay Ekranı (Kartlı Okuma)" spesifikasyonu

## Amaç

Hikâye okuma ekranı uzun tek sayfadan, her an tek bölüme odaklanan kart akışına geçer. Metin mevcut hikâyelerden gelir.

**Kapsam dışı:** yeni metin, bölüm adı veya bölüme özel çizim üretmek; veritabanını değiştirmek; not alma özelliği; "Sohbette Kullan" ekranını değiştirmek.

**Başarısızlık sayılır:** hikâye metninden bir parçanın kaybolması, okundu sayımının veya ses, Premium davranışının bozulması.

## Yaklaşımlar

| Yaklaşım | Artısı | Eksisi | Karar |
|---|---|---|---|
| Kart sayısı metne göre değişir | Kartlar ekrana sığar | "1 / 4" sabit kalmaz | **Kullanıcı seçti** |
| Sabit 4 kart | Üst bilgi mockup ile aynı | Kartların çoğu ekrandan uzun | Elendi |
| Hikâye başına yeni içerik ve çizim | Mockup'a en yakın | Ayrı üretim hattı ister | Elendi |

## Kartlar

1. **Açılış:** kategori görseli (`StoryCover`), süre / kitap / yazar satırı, varsa 1 dakikalık özet düğmesi, `[[open]]` metni.
2. **Hikâye kartları:** `[[story]]` blokları sırayla doldurulur. Sıradaki blok kartı 450 karakterin üstüne çıkarırsa yeni kart açılır. Paragraf bölünmez; tek başına uzun olan paragraf kendi kartında kalır.
3. **Ders:** `[[lessons]]`; birden çok ders varsa aynı 450 sınırıyla ayrı kartlara bölünür. İlk derste mevcut "çıkarımı kaydet" düğmesi bulunur.
4. **Hayata Geçir:** soru, kişisel ilk adım, cep cümlesi, "Sohbette Kullan" düğmesi, varsa kaynaklar.

Veritabanındaki 4 dilde denendi: açılış ve hikâye kartları artı tek son kart çoğunlukla 7-9 eder. Son hâlinde metinlerin %82'si 8-10 kart tutar (en az 6, en çok 15). Açılış ve hikâye kartlarının %10-16'sı 450 karakteri aşar.

Vurgulu cümle (`##`) kart içinde krem zeminli, büyüteç simgeli kutu olarak çizilir. Bölümlü biçimde olmayan hikâyeler bugünkü görünümle açılır.

## Ekran

- **Üst çubuk:** solda serif başlık (en çok 3 satır; 42 karakteri aşan başlık açılış kartında tam yazılır); sağda dinle, Aa, menü (☰), kapat (×). Menü bugünkü paylaş / sonraya kaydet / favori listesidir. Kapat, gelinen ekrana döner.
- **İlerleme:** "Bölüm 2 / 9" ve kehribar çubuk. Ders ve Hayata Geçir kartlarında bölüm adı da yazılır.
- **Alt çubuk:** solda ← ve → (ilk ve son kartta pasif). Sağda kehribar değnek düğmesi "Sohbette Kullan"ı açar. Son kartta yazılı "Hikâyeyi Tamamla" düğmesine dönüşür: hikâyeyi okundu sayar ve ekranı kapatır.
- **Renk:** `HOME_PALETTE` (açık ve koyu). Yeni sabit renk gerekiyorsa `theme.js` içine eklenir.
- **Erişilebilirlik:** yazı en az 12 px, dokunma alanı en az 44 pt, simge düğmelerde ekran okuyucu etiketi. Hareketi azalt açıksa oklar animasyonsuz geçer.
- **Metin:** yeni arayüz metinleri tr, en, es, de olarak `i18n.js` içine eklenir.

## Kaydırma ve mevcut davranışlar

- Tek dikey kaydırma alanı vardır, iç içe kaydırma yoktur. Sığan kart ortalanır; ekrandan uzun kart içinde serbestçe durulabilir.
- Okundu kuralı (`storyCompletion.js`) ve ilerleme kaydı değişmez.
- Hikâye metninin arasındaki yerel reklam bu ekrandan tamamen kalkar (kullanıcı kararı).
- Yazı boyutu, satır aralığı, ses, paylaşım ve Premium akışları aynı kalır.

## Doğrulama

- Kart bölme saf bir fonksiyon olur. Birim testleri: hiçbir metin kaybolmaz, sıra korunur, 450 sınırı, uzun tek paragraf.
- Mevcut testler geçer.
- iOS simülatöründe: kısa ve uzun hikâye, açık ve koyu tema, küçük ve büyük iPhone, en büyük yazı boyutu, Almanca metin, eski biçimli bir hikâye.

## Uygulayana bırakılan

Dosya düzeni, yakalama (snap) tekniği ve kesin boşluk değerleri.
