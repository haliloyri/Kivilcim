# Albor • Ortak UX, UI ve Albi talimatı

Bu belgeyi Albor’un bütün mobil ekranlarında ortak tasarım bağlamı olarak kullan. Yalnızca görev promptunda istenen ekranları düzenle. Paket kökü bu belgenin bulunduğu klasördür. Renklerin ve ölçülerin sayısal karşılığı tokens.json içindedir.

## Ürün ve etkileşim

Albor, kitaplardan ve gerçek olaylardan alınan tek bir sahneyi, tek bir kişinin deneyimi üzerinden anlatır. Bir hikâyede bir fikir işle. Finalde kısa bir çıkarım ve okuyucunun kendi hayatına dönen açık bir soru olsun. Kitap özeti kartları, bilgi yarışması, performans baskısı veya sırf oturum uzasın diye otomatik ilerleme ekleme.

| Yüzey | Okuyucunun sorusu | Öncelikli eylem |
|---|---|---|
| Ana Sayfa | Bugün hangi hikâyeyi okuyayım? | Okumaya başla. Bitince hikâyeyi sohbete taşı. |
| Kitaplık | Ne keşfedebilirim? | Hikâye, kitap veya konu bul. |
| Yolum | Nereden geldim, neyle devam edebilirim? | Okuma geçmişini, kariyer rotasını ve rozetleri incele. |
| Profil | Nasıl okumak istiyorum? | Dil, ilgi, tema, yazı boyutu ve ses tercihlerini yönet. |

Alt menü sırası Ana Sayfa, Kitaplık, Yolum, Profil. Arama, okuyucu ve Sohbette Kullan kendi sayfalarına açılır. Her sekmenin kaydırma konumunu ve geri dönüş davranışını koru. Bir görünümde tek dolu ana düğme kullan. Diğerleri metin bağlantısı veya satır olabilir. Güvenli alana saygı göster. Ana eylemi standart telefonlarda başparmağın eriştiği alt orta bölgeye yerleştir.

Ses kendiliğinden başlamaz. Dinleme ve kayıt bağımsızdır. Mikrofon iznini yalnızca kullanıcı açıkça kayıt başlattığında iste. Aktif kaydı yazı ve durdurma kontrolüyle göster. Paylaşmadan önce sistem paylaşım arayüzünü aç. Kaydetme sonucu doğrulanmadan başarı gösterme.

## Görsel dil

Gün doğumu, kâğıt dokusu ve bir kitabı açma hissi. Tek yüzey üzerinde grup aralıkları, ince çizgiler ve tipografiyle hiyerarşi kur. Geniş gölgeler, cam efektleri, arka arkaya karuseller, seri sayaçları, kırmızı bildirimler, satış şeritleri ve süre vaatleri ekleme. Görsel dokuyu illüstrasyonda tut. Uzun metin arkasını düz bırak.

| Anlamsal renk | Açık | Koyu |
|---|---|---|
| Sayfa | #FFF9EF | #101E30 |
| İkincil yüzey | #F3EBDD | #1E3046 |
| Başlık, birincil metin | #182335 | #FFF5E6 |
| Gövde | #413F3C | #D6DCE4 |
| Açıklama, pasif sekme | #625F5C | #AFBED0 |
| Vurgu, aktif sekme ve bağlantı | #A4431E | #FFBE82 |
| Ayırıcı | #DDD4C7 | #39495A |
| Ana düğme | #172B44 | #FFC085 |
| Ana düğme metni ve simgesi | #FFF9EF | #152233 |

Mevcut tema yöneticisinde anlamsal değerleri eşleştir. Bileşene ham hex gömme. Sistem temasıyla beraber kullanıcı tercihine uy. Koyu temada ilgili gece çizimini kullan. Fotoğraf negatifine çevirme. Açık temada doğrudan görsel üzerindeki güneş simgesi için #95350F kullanılabilir. Uygulamada resmî logo varsa onu koru. Mockuptaki işaret Lucide Sun ve Lora ile yazılmış Albor kelimesidir.

## Ölçüler ve erişilebilirlik

390 × 844 mantıksal birim, 2× PNG çıktısı 780 × 1688. Ekran görüntülerinde sistem çubukları yoktur. Yerleşimi cihazın gerçek güvenli alanına göre hesapla. Aşağıdaki sayıları başlangıç ölçüsü olarak uygula.

| Kullanım | Font | Boyut / satır yüksekliği |
|---|---|---|
| Ana hikâye başlığı | Lora Bold | 33,5 / 37 |
| Bölüm başlığı | Lora Bold | 23 / 29 |
| Hikâye satırı | Lora Bold | 16 / 21 |
| Okuma metni | Lora Regular | 18 / 28 |
| Alıntı | Lora Italic | 17 / 23 |
| Arayüz gövdesi | Inter Regular | 15 / 21 |
| Etiket, kısa açıklama | Inter Regular | 13 / 18 |
| Üst etiket | Inter Bold | 11 / 15, harf arası 1,5 |
| Ana düğme | Inter Bold | 16 / 22 |
| Sekme | Inter Regular, aktifte Bold | 11,5 / 16 |

- Kenar 22, küçük ekranlarda 16. Aralık dizisi 4, 8, 12, 16, 24, 32. Bölümler arası 24–32. Ana düğme en az 54 yüksekliğinde, köşe yarıçapı 15. Küçük kapaklarda yarıçap 10. Ayırıcı bir fiziksel piksel.
- Sekme simgeleri sırasıyla House, Library, Route, UserRound. Mevcut ikon setinde benzerlerini kullan. Görsel boyut 22–24. Dokunma alanı en az 44 × 44, Android’de 48 × 48. Aktif sekmeyi yazı kalınlığı ve erişilebilir seçili durumuyla belirt.
- Normal metinde en az 4,5:1 kontrastı hedefle. Uzun başlıkları doğal olarak kır. Yazı boyutu arttığında satır ve düğme yüksekliği büyüsün. Kısaltma, üç nokta, sabit satır sonu veya genel küçültme kullanma. Dekoratif görselleri ekran okuyucuya tekrar okutma.
- tr, en, es, de kaynaklarını ayrı tut. Başlıkları büyük harfe dönüştürürken dilin kurallarına uy. Çoğulları ve sayıları uygulamanın yerelleştirme altyapısına bırak.
- Sesli okuma, ekran okuyucu ve hareket azaltma ayarlarını koru. Hafif geçiş 180–240 ms. Otomatik döngü ve kutlama konfeti ekleme.

## Albi • Canlı kitap ayracı

Marka simgesi güneştir. Albi ise püsküllü, turuncu kumaş kitap ayracıdır. Krem dikişleri, V biçimli alt ucu ve doğan güneş nakışı korunur. Eski yuvarlak güneş maskotunu kullanma. PNG 512 × 512, WebP 256 × 256. Bir platform için bir uygun sürüm seç. Çizimi şeffaf, oranı korunmuş ve tamamı görünür kullan. Daire maskesi, arka plan kutusu, gölge veya renk filtresi ekleme.

| Dosya ön eki | Gösterim anı | Örnek kullanım |
|---|---|---|
| 01 | İlk karşılama | İlk kullanımda tek seferlik selam |
| 02 | Kariyer yolunda ilerleme | Yeni adım açıldığında |
| 03 | Rozet | Başarı kaydedildiğinde |
| 04 | Hikâye tamamlanması | Okuyucunun sonundaki kısa onayda, gerekirse |
| 05 | Paylaşım | Kullanıcı paylaşım önizlemesini açtığında |
| 06 | Kaydetme | Kitabın arasına giren Albi ile kayıt onayı |
| 07 | Dinleme | Ses oynatıcıda |
| 08 | Ses kaydı | Kullanıcı kayıt akışını açtığında |
| 09 | Düşünme | Kişisel sorunun yanında |
| 10 | Sohbet | Hikâyenin anlatılabilir kısa sürümünde |
| 11 | Hatırlama | Ana ekranda geçmişte okunmuş bir fikrin yanında |
| 12 | Gece okuması | Gece okuması tercihindeki isteğe bağlı çizimde |

Her ekrana Albi ekleme. Aynı görünümde en fazla bir poz göster. İkincil satırda 56–64, boş durumda 96–128 birim uygundur. Ana ekranda yalnızca 11 kullan. Yeni kullanıcıda eski okuma yoksa hatırlatma bölümünü kaldır. Albi kullanıcı adına konuşmasın, suçluluk hissettirmesin. Her mesaj kısa ve eylemle ilgili olsun.

## Başka bir sayfa için tekrar kullanılabilir görev

Bu belgeyi temel alarak [sayfa] ekranını mevcut projede tasarla ve uygula. Kullanıcının hedefi [hedef], birincil eylemi [eylem], veri kaynağı [kaynak], varsa Albi durumu [numara]. İlgili ekranın gerçek bileşenlerini incele. Açık ve koyu temayı, yükleme, boş, hata ve başarı durumlarını birlikte uygula. Bağımsız ekranları değiştirme. Her dilde küçük ekran ve büyük yazı testleri yap. Çalıştırdığın kontrolleri ve kalan farkları açıkla.
