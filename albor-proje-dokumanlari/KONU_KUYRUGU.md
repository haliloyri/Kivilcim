# Konu Kuyruğu — Kitap Dışı Hikâyeler

Keşif → onay → yazım döngüsünün durum dosyası. `vaka-scout` aday ekler, sen işaretlersin, `hikaye-loop` yazar.

## Nasıl kullanılır

Her adayın başındaki kutuyu değiştir:

| İşaret | Anlamı |
|---|---|
| `[ ]` | Aday. Karar bekliyor. |
| `[x]` | Onaylandı. Bir sonraki "onaylananları yaz" turunda yazılır. |
| `[-]` | Reddedildi. Satır silinmez; aynı konu bir daha önerilmez. |

Sonra Claude'a **"onaylananları yaz"** de. İşaretlemek yerine "K-003 ve K-005 onay, K-004 ret" diye yazman da yeterli.

Kutuyu yalnızca sen değiştirirsin. Döngü yalnızca `Durum:` satırını ekler ve günceller:

- `Durum:` satırı yok → onaylandıysa yazılmayı bekliyor
- `Durum: yazımda` → bir batch'te üretiliyor
- `Durum: staging/batch-NNN.json` → yazıldı, denetlendi; DB'ye yazma onayını bekliyor
- `Durum: DB'de story_id:NNNN` → yayında
- `Durum: yazılamadı — <neden>` → olgu doğrulanamadı vb.; konu kapanır

## Hatlar ve koleksiyonlar

Her hikâye bir koleksiyon "kitabına" bağlanır (`books` satırı, `author` boş). Kategori kitaptan geldiği için **aynı koleksiyon adı, her kategori için ayrı bir `list_no`** taşır (plan seçeneği **a**). Yazım aşaması, adayın koleksiyon + kategori çifti için mevcut `list_no`'yu kullanır; yoksa yeni `list_no` ile `new_book` + `is_case: 1` olarak açar.

| Hat | Kapsam | Koleksiyon (tr / en / es / de) | Varsayılan kategori |
|---|---|---|---|
| `marka` | Marka ve şirketlerin karar anları, yükseliş ve çöküşleri | Markaların Dersleri / Lessons from Brands / Lecciones de marcas / Lektionen großer Marken | İş & Girişim |
| `kurum` | Kurum krizleri, mühendislik hataları, bilimsel keşifler, farkındalık anları | Kurumların Dersleri / Lessons from Institutions / Lecciones de las instituciones / Lektionen aus Institutionen *(öneri; henüz açılmadı)* | Liderlik |
| `kisi` | Ünlü kişilerin dönüm anları. **Spor** → Sahadan Dersler; **sanat, film, müzik ve diğerleri** → Sahne ve Perde | Sahadan Dersler / Lessons from the Field / Lecciones del terreno de juego / Lektionen vom Spielfeld — Sahne ve Perde / Stage and Screen / Escenario y pantalla / Bühne und Leinwand | İlham |
| `tarih` | Tüm dünyanın ilgisini çekmiş tarihî olaylar ve keşif seferleri; ülke sınırı yok | Tarihten Anlar / Moments from History / Momentos de la historia / Momente der Geschichte | Tarih |
| `guncel` | Son 5 yılda dünyanın konuştuğu, **sonucu belli** olaylar | Gündemden Dersler / Lessons from the Headlines / Lecciones de la actualidad / Lektionen aus den Schlagzeilen *(öneri; henüz açılmadı)* | Güncel |

Açılmış koleksiyon satırları (DB'de ya da staging'de):

| list_no | Koleksiyon | Kategori | Nerede |
|---|---|---|---|
| 405 | Markaların Dersleri | İş & Girişim | DB |
| 406 | Sahadan Dersler | Strateji | staging/batch-VAKA-003.json |
| 407 | Sahadan Dersler | Dayanıklılık | staging/batch-VAKA-003.json |
| 408 | Sahne ve Perde | Dayanıklılık | staging/batch-VAKA-004.json |
| 409 | Sahne ve Perde | Girişimcilik | staging/batch-VAKA-004.json |
| 410 | Sahne ve Perde | Teknoloji | staging/batch-VAKA-004.json |
| 411 | Tarihten Anlar | Yaratıcılık | staging/batch-VAKA-005.json |
| 412 | Tarihten Anlar | Liderlik | staging/batch-VAKA-005.json |

Yeni `list_no` gerektiğinde DB'deki en büyük değerle staging'deki en büyük değerin büyüğünün bir fazlasını al.

## Tur kuralları

- Her keşif turu **10 aday** getirir. Varsayılan dağılım: her hattan 2. Kategori boşluğu varsa zayıf hatta ağırlık verilir.
- Onaylanan adayların **hepsi** yazılır, üst sınır yok. Yazım 10'arlı batch'lere bölünür.
- Hiçbir aday DB'de, kuyrukta ya da reddedilenlerde zaten bulunan bir konuyu tekrarlamaz (`topic-dedup.mjs`).

## Seçim kuralları

Tüm hatlar:

- Belgelenmiş olay, en az 2 bağımsız kaynak. Kaynağı tartışmalı alıntı yok.
- Tek, net bir davranış dersi ve somut bir açılış sahnesi.
- Yaşayan siyasetçi ve süren siyasi tartışma yok.
- Logo, görsel ya da onay imâsı yok; marka adı yalnız anlatıda geçer.

`guncel` hattı ek kuralları:

- Olayın sonucu belli olmalı. Süren dava, savaş, seçim girmez.
- Ölümlü felaketler ya alınmaz ya `Risk:` satırında belirtilir ve `sensitive=1` yazılır.
- Yazım aşaması `flag_note` alanına "as of YYYY-MM-DD" notu düşer.
- Konu aileleri: tek hatanın dünyayı durdurması, ani çöküşler, beklenmedik yükselişler, reddedilip haklı çıkanlar, bilimde dönüm anları, kültür ve pazarlama olayları, hayatta kalma ve kurtarma.

`tarih` hattı ek kuralları:

- Dünya çapında ilgi görmüş olay. Yerel ilgi düzeyindeki olay girmez.
- Tarihçiler arasında tartışmalı ya da siyasi açıdan hassas anlatılar girmez; sınırdaysa `Risk:` satırına yaz.

## Aday biçimi

Döngü bu biçimi okur; alan adlarını değiştirme.

```markdown
- [ ] K-001 · marka · Başlık
  - Olay: 2-3 cümlelik olgu özeti, yıllarla.
  - Açılış: Hikâyenin açılacağı somut sahne.
  - Ders: Tek cümlelik davranış dersi.
  - Kategori: İş & Girişim
  - Etiketler: etiket-bir, etiket-iki
  - Kaynaklar: https://... ; https://...
  - Risk: yok
  - Viral: 0-100
  - Tekrar: temiz | İNCELE | TEKRAR — <topic-dedup bulgusu>
```

Etiketler `VAKA_HIKAYELERI_ENTEGRASYON_PLANI.md > Etiket sözlüğü` tablosunda tanımlı olmalı. Yeni etiketi keşif ajanı önerir; yazım aşaması sözlüğe ekler.

## Adaylar

<!-- vaka-scout yeni turları bu satırın altına, en yeni tur en üstte olacak şekilde ekler. -->

### Tur 1 — 2026-11-19

- [ ] K-010 · marka · LEGO: Batmak üzereyken çekirdeğe dönüş
  - Olay: 1990'lardan beri kârı düşen LEGO, 1998'de ilk zararını yazdı; 2004'te yaklaşık 174 milyon sterlin kaybedip iflasa yaklaştı. Aile dışından gelen 35 yaşındaki Jørgen Vig Knudstorp CEO oldu; Legoland parkları satıldı, üretimin büyük kısmı geri alındı, çekirdek ürünlere dönüldü. 2008'den sonra satışlar yeniden yükseldi.
  - Açılış: Billund'da, ailenin ilk kez aile dışından bir CEO'ya şirketin anahtarını verdiği 2004 toplantısı; masada iflasa yakın bir bilanço.
  - Ders: Büyümek için her yöne açılmak yerine, seni sen yapan çekirdeğe dönmek bazen tek çıkış yoludur.
  - Kategori: Strateji
  - Etiketler: lego, jorgen-vig-knudstorp
  - Kaynaklar: https://en.wikipedia.org/wiki/History_of_Lego ; https://en.wikipedia.org/wiki/J%C3%B8rgen_Vig_Knudstorp
  - Risk: Kaynaklar ansiklopedi düzeyinde; yazımda birincil kaynak (LEGO yıllık raporu) ya da HBR/FT vaka yazısıyla rakamlar doğrulanmalı.
  - Viral: 72
  - Tekrar: temiz
- [ ] K-011 · marka · Intel Pentium: Dokuz milyarda bir hata
  - Olay: 1994'te matematik profesörü Thomas Nicely, Pentium'un bölme işleminde hata buldu ve Ekim'de Intel'e bildirdi. Intel önce "nadir ve önemsiz" dedi, yalnızca ihtiyacını kanıtlayanlara değişim önerdi. IBM Aralık'ta Pentium'lu bilgisayar sevkiyatını durdurunca Intel herkese değişim sözü verdi; Ocak 1995'te 475 milyon dolarlık gider açıkladı.
  - Açılış: Lynchburg'deki bir matematik odasında, asal sayı hesabında iki sonucun tutmadığını fark eden profesör.
  - Ders: Hataya "istatistiksel olarak önemsiz" demek müşterinin güvenini geri getirmez; hatayı sahiplenmek getirir.
  - Kategori: Teknoloji
  - Etiketler: intel, pentium-fdiv
  - Kaynaklar: https://en.wikipedia.org/wiki/Pentium_FDIV_bug ; https://blogs.mathworks.com/cleve/?p=662
  - Risk: "9 milyarda 1" rakamı Byte'a atfedilen bir tahmin; IBM'in sevkiyatı durdurma tarihi kaynaklar arasında 12 Aralık 1994 olarak geçiyor, Wikipedia tarih vermiyor. Yazımda doğrulanmalı.
  - Viral: 68
  - Tekrar: temiz — DB'de Pentium geçen hikâye yok (`intel` eşleşmeleri alt dize gürültüsü)
- [ ] K-012 · kurum · Mars Climate Orbiter: Pound ile newton arasında kaybolan sonda
  - Olay: 23 Eylül 1999'da NASA'nın Mars Climate Orbiter'ı, Mars atmosferine planlanan yaklaşık 226 km yerine yaklaşık 57 km irtifada girdi ve kayboldu. Yer yazılımı itki verisini pound-kuvvet saniye, seyrüsefer yazılımı ise newton saniye bekliyordu; fark 4,45 kat. Seyrüsefer ekibi sapmayı daha önce fark etmişti, ama endişeleri resmî forma uymadığı için ciddiye alınmadı.
  - Açılış: Kontrol odasında, yörünge girişi sırasında sinyalin kesildiği an.
  - Ders: Arayüzdeki bir varsayımı doğrulamayan sistem, en iyi mühendisliğini bile tek bir birime kurban verir; endişe dile getiren kişinin sesi de forma sığmamalı.
  - Kategori: Liderlik
  - Etiketler: nasa, mars-climate-orbiter, lockheed-martin
  - Kaynaklar: https://en.wikipedia.org/wiki/Mars_Climate_Orbiter ; https://science.nasa.gov/mission/mars-climate-orbiter/
  - Risk: Maliyet rakamı kaynakta farklı (Wikipedia toplam 327,6 milyon dolar); başlıktaki "125 milyon" bu yüzden yazımda kullanılmayacak, başlık yazımda yeniden belirlenecek. "Form doldurmadı" ayrıntısı Wikipedia'da "reportedly".
  - Viral: 74
  - Tekrar: temiz — `nasa` etiketi K-008 (Apollo 13) ile ortak; farklı olay ve farklı görev
- [ ] K-013 · kurum · Knight Capital: 45 dakikada şirketi bitiren dağıtım
  - Olay: 1 Ağustos 2012'de Knight Capital'ın sipariş yönlendirme sistemi, yeni kodun sekiz sunucudan yalnızca birine kurulmaması yüzünden 45 dakikada yaklaşık 4 milyon işlem üretti. Şirket yaklaşık 440 milyon dolar zarar etti; hisse yüzde 70'ten fazla düştü. Beş gün içinde yaklaşık 400 milyon dolarlık kurtarma finansmanı toplandı, aralık ayında Getco'ya satılmaya karar verildi.
  - Açılış: Piyasa açılışında, ekrandaki hisse fiyatlarının mantıksız hareket ettiği ilk dakikalar; kimsenin makineyi durduracak bir düğmesi yok.
  - Ders: Elle yapılan dağıtım ve kullanılmayan eski kod, bir şirketi dakikalar içinde bitirebilir; "ölü kodu" silmek ve acil durdurma planı yapmak işin parçasıdır.
  - Kategori: Teknoloji
  - Etiketler: knight-capital
  - Kaynaklar: https://www.sec.gov/newsroom/press-releases/2013-222 ; https://en.wikipedia.org/wiki/Knight_Capital_Group
  - Risk: Kayıp rakamı kaynakta değişiyor (SEC açıklamasında 460 milyon dolardan fazla, Wikipedia'da 440 milyon dolar vergi öncesi); yazımda "yaklaşık 440-460 milyon" ya da SEC rakamı kullanılmalı.
  - Viral: 70
  - Tekrar: temiz — başlık benzerliği (story_id:2178) yalnızca yüzeysel, ilgisiz konu
- [ ] K-014 · kisi · Derek Redmond: Babasıyla biten 400 metre
  - Olay: 1992 Barselona Olimpiyatları'nda İngiliz 400 m koşucusu Derek Redmond, yarı finalde yaklaşık 250 metre kala hamstring'ini yırttı. Babası Jim Redmond tribünden pistte koşarak yanına geldi; ikisi yarışı birlikte bitirdi, 65.000 kişi ayakta alkışladı. Dışarıdan yardım aldığı için diskalifiye edildi. 1988 Seul'de de Aşil tendonu yüzünden yarıştan çekilmişti.
  - Açılış: Yarı final koşusunda, Redmond'un pistte tek ayak üstünde sekerek hâlâ bitiş çizgisine yürüdüğü an.
  - Ders: Sonuç kaydedilmese de, yarışı bitirme kararı kişinin kim olduğunu kayda geçirir.
  - Kategori: Dayanıklılık
  - Etiketler: derek-redmond, olimpiyat-1992
  - Kaynaklar: https://en.wikipedia.org/wiki/Derek_Redmond ; https://en.wikipedia.org/wiki/1992_Summer_Olympics_%E2%80%93_Men%27s_400_metres
  - Risk: Wikipedia dışında ikinci bağımsız kaynak (Olympics.com, IOC) açılamadı; yazımda doğrulanmalı. Ameliyat sayısı (8) kaynakta var, Aşil ayrıntısı 1988 için.
  - Viral: 80
  - Tekrar: temiz — başlık benzerliği (story_id:1983) yüzeysel
- [ ] K-015 · kisi · J.K. Rowling: On iki ret, bir sekiz yaşındaki okur
  - Olay: Rowling, Harry Potter and the Philosopher's Stone'u Haziran 1995'te bitirdi. El yazması yaklaşık bir yıl boyunca on iki yayınevinden ret aldı. Bloomsbury'nin başkanının sekiz yaşındaki kızı ilk bölümü okuyunca devamını istedi; kitap 1997'de çıktı. Rowling o sırada devlet yardımıyla yaşayan bekâr bir anneydi.
  - Açılış: Posta kutusuna düşen bir zarf daha; içinde yine kısa bir ret mektubu.
  - Ders: Doğru okur yoksa on iki ret, on üçüncü evet'in önünde durmaz; sürdürmek için ilk önce gönderdiğin kişiyi değiştirmek gerekebilir.
  - Kategori: Dayanıklılık
  - Etiketler: jk-rowling, bloomsbury
  - Kaynaklar: https://en.wikipedia.org/wiki/J._K._Rowling ; https://en.wikipedia.org/wiki/Harry_Potter_and_the_Philosopher%27s_Stone
  - Risk: İlk baskı adedi kaynaklar arasında çelişiyor (500 ve 5.650); yazımda kullanılmayacak. Ret sayısı yaygın anlatı, "on iki" Wikipedia'da var ama bağımsız ikinci doğrulama yazımda aranmalı.
  - Viral: 78
  - Tekrar: temiz — story_id:1072 Rowling'in otel odası; farklı olay
- [ ] K-016 · tarih · Vasa: Yirmi dakikalık yolculuk
  - Olay: 10 Ağustos 1628'de İsveç'in en büyük savaş gemisi Vasa, Stockholm'de kalabalığın önünde yaklaşık 1.300 metre yol aldıktan sonra bir rüzgâr darbesiyle yan yatıp battı; yaklaşık 30 kişi öldü. Yola çıkmadan önce yapılan denge testinde 30 kişi güvertede koştu; amiral üç koşudan sonra testi durdurdu. Kimse cezalandırılmadı; suç ölmüş gemi ustasına yüklendi. Gemi 1961'de çıkarıldı.
  - Açılış: Stockholm limanında kalabalığın önünde yelkenlerin açıldığı sabah ve güverteyi sallayan 30 adam.
  - Ders: Bir uyarı işareti görüldüğünde, törenin ve hevesin baskısına rağmen durdurabilmek gerekir.
  - Kategori: Liderlik
  - Etiketler: vasa
  - Kaynaklar: https://en.wikipedia.org/wiki/Vasa_(ship) ; https://www.vasamuseet.se/en
  - Risk: Batışın nedeni (kralın talebi ve gövde tasarımı) tarihçiler arasında kısmen tartışmalı; yazımda "kral baskısı" yerine "bilinen tasarım sınırı ve test uyarısı" odaklanılacak. Yalnız Wikipedia açılabildi; Vasa Müzesi'nin ilgili sayfası yazımda bulunup doğrulanmalı.
  - Viral: 71
  - Tekrar: temiz — DB'de gemiyle ilgili hikâye yok (`vasa` eşleşmeleri alt dize gürültüsü); story_id:2216 başlık benzerliği ilgisiz
- [ ] K-017 · tarih · Howard Carter: Son sezon, son basamak
  - Olay: 1922'de Lord Carnarvon, yıllardır sonuç alamayan Vadi'deki kazıya desteğini çekmeyi düşünüyordu; Carter ondan bir sezon daha istedi. 4 Kasım 1922'de bir işçi, daha önce terk edilmiş barakaların altında bir basamak buldu. Tutankhamun'un neredeyse bozulmamış mezarı açıldı; 5.000'den fazla eser çıktı.
  - Açılış: Carter'ın Londra'daki Carnarvon'a telgraf çektiği gün; bir sezon daha için son hak.
  - Ders: Büyük keşif çoğu zaman vazgeçme eşiğinin hemen ötesinde, daha önce baktığın yerin altında bekler.
  - Kategori: Dayanıklılık
  - Etiketler: howard-carter, tutankhamun
  - Kaynaklar: https://en.wikipedia.org/wiki/Howard_Carter ; https://en.wikipedia.org/wiki/Tutankhamun
  - Risk: Basamağı kimin bulduğu anlatılarda farklı (işçiler ya da bir çocuk); yazımda isimsiz "bir işçi" denecek. "Wonderful things" sözü Carter'ın günlüğünde farklı geçiyor; kullanılacaksa dikkatli. Britannica açılamadı.
  - Viral: 76
  - Tekrar: temiz
- [ ] K-018 · guncel · CrowdStrike: Bir cuma sabahı dünyayı durduran güncelleme
  - Olay: 19 Temmuz 2024'te CrowdStrike'ın Windows için Falcon sensörüne gönderdiği içerik güncellemesi (Channel File 291) yaklaşık 8,5 milyon Windows bilgisayarı çökertti. 5.000'den fazla uçuş iptal edildi; havayolları, hastaneler ve bankalar etkilendi. Kök neden, 20 giriş alanı bekleyen kodun 21 alan almasıyla oluşan sınır dışı bellek okumasıydı. Güncelleme 05:27 UTC'de geri çekildi ama cihazların çoğu elle düzeltildi. CrowdStrike kök neden raporu yayımladı ve aşamalı dağıtım sözü verdi.
  - Açılış: Havalimanında kapanan tabelalar ve ekranlarda mavi ekran; 19 Temmuz sabahı.
  - Ders: Tek, küçük ve test edilmemiş bir değişiklik, aşamalı dağıtım olmadan dünyanın bağımlılık zincirinde tek bir nokta olur.
  - Kategori: Güncel
  - Etiketler: crowdstrike, microsoft
  - Kaynaklar: https://en.wikipedia.org/wiki/2024_CrowdStrike_incident ; https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf
  - Risk: Delta–CrowdStrike davası (Ekim 2024) sürüyor olabilir; hikâye davayı değil olayın kendisini anlatmalı ve "as of 2026-11-19" notu düşülmeli. 20/21 alan ayrıntısı kök neden raporundan doğrulanmalı (PDF metni okunamadı).
  - Viral: 88
  - Tekrar: temiz
- [ ] K-019 · guncel · Katalin Karikó: Reddedilen mRNA, 2023 Nobel
  - Olay: Karikó 1990'larda mRNA ile gen tedavisi üzerine çalışıyordu; hibe başvuruları sürekli reddedildi, 1995'te Pennsylvania Üniversitesi'nde pozisyonu düşürüldü ve kadro verilmedi. 1997'de Drew Weissman'la bir fotokopi makinesi başında tanıştı ve ortak çalışmaya başladılar. 2005'te yayımladıkları, modifiye nükleozidlerin bağışıklık tepkisini azalttığını gösteren çalışma Nature ve Science'ta reddedildi, Immunity'de çıktı. Karikó ve Weissman 2 Ekim 2023'te Nobel Tıp Ödülü'nü aldı.
  - Açılış: Karikó'nun 1995'te laboratuvarında, pozisyonunun düşürüldüğünü öğrendiği gün.
  - Ders: Çevrenin ilgisizliği fikrin yanlış olduğunu göstermez; sebat, doğru ortakla birleşince dünyayı değiştirebilir.
  - Kategori: Dayanıklılık
  - Etiketler: katalin-kariko, drew-weissman, mrna
  - Kaynaklar: https://en.wikipedia.org/wiki/Katalin_Karik%C3%B3 ; https://en.wikipedia.org/wiki/Drew_Weissman
  - Risk: Nobel Komitesi sayfaları açılamadı (403); ödül bilgisi Wikipedia'dan. Karikó'nun hikâyesi bazı anlatılarda "kovuldu" diye abartılıyor; "pozisyonu düşürüldü" kullanılacak. Yaşayan kişi, siyasetçi değil.
  - Viral: 85
  - Tekrar: temiz

### Tur 0 — 2026-11-19 · UNLU_VAKA_HIKAYE_KONULARI.md'den devralındı

İlk vaka partisi (K4 kararı). Kodak yayında (story_id:2401). Bu 9 konu yazıldı ve staging'de DB onayını bekliyor. Tekrar denetimi K-004 ve K-008 için DB'de aynı olayı anlatan kitap hikâyesi buldu.

- [x] K-001 · marka · Netflix ve Blockbuster: Reddedilen 50 milyon dolar
  - Olay: 2000'de Reed Hastings ve Marc Randolph, Netflix'i 50 milyon dolara Blockbuster'a satmayı teklif etti; teklif reddedildi. Blockbuster 2010'da iflas etti.
  - Açılış: Dallas'taki toplantı odası; teklifin küçümsendiği an.
  - Ders: Küçük rakibi küçümsemek, büyük oyuncunun en pahalı hatası olabilir.
  - Kategori: İş & Girişim
  - Etiketler: netflix, blockbuster
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: temiz — story_id:2236 Netflix'in posta CD deneyi; farklı olay
  - Durum: staging/batch-VAKA-002.json
- [x] K-002 · marka · Nokia: Lider kalmanın tuzağı
  - Olay: Nokia 2000'lerde pazar lideriydi; 2007'de iPhone'dan sonra dokunmatik ve yazılım dönüşümüne geç kaldı. 2013'te telefon birimini Microsoft'a sattı.
  - Açılış: Mühendislerin elindeki ilk iPhone; "dayanıklı değil" yorumu.
  - Ders: Ölçtüğün şey eski oyunun kurallarıysa, yeni oyunu kaybettiğini fark etmezsin.
  - Kategori: İş & Girişim
  - Etiketler: nokia
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: temiz
  - Durum: staging/batch-VAKA-002.json
- [x] K-003 · kisi · Leicester City: 5000'e 1'lik şampiyonluk
  - Olay: 2015-16 sezonu başında bahis oranı 5000'e 1'di. Bir önceki sezon küme düşmekten son haftalarda kurtulan takım, Claudio Ranieri yönetiminde Premier Lig şampiyonu oldu.
  - Açılış: Sezon başı oran tablosu; Leicester listenin en altında.
  - Ders: Uyumlu bir ekip, tek tek daha güçlü yıldızları yenebilir.
  - Kategori: İlham
  - Etiketler: leicester-city
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: temiz
  - Durum: staging/batch-VAKA-003.json
- [x] K-004 · kisi · Michael Jordan: Kadroya giremeyen çocuk
  - Olay: Jordan lise ikinci sınıfta okulun A takımına (varsity) alınmadı, alt takımda oynadı. Bu reddi yıllarca motivasyon olarak andı; sonradan altı NBA şampiyonluğu kazandı.
  - Açılış: Okul koridorundaki kadro listesi; listede adını arayan genç Jordan.
  - Ders: Ret bir son değil, ne üzerinde çalışman gerektiğini gösteren bir işarettir.
  - Kategori: İlham
  - Etiketler: michael-jordan
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: TEKRAR — story_id:1099 "Michael Jordan'ın kesim hikayesi" aynı olay ve aynı açılış sahnesi. Ret önerilir.
  - Durum: staging/batch-VAKA-003.json
- [x] K-005 · kisi · The Beatles ve Decca: Kaçırılan seçmeler
  - Olay: 1 Ocak 1962'de The Beatles, Decca Records için Londra'da seçmelere çıktı. Decca aynı gün dinlediği Brian Poole and the Tremeloes'u seçti. Beatles kısa süre sonra EMI'nin Parlophone etiketiyle anlaştı.
  - Açılış: Yılbaşı sabahı, uykusuz ve gergin dört genç stüdyoya giriyor.
  - Ders: Bir kapının kapanması yeteneğin hakkında son sözü söylemez.
  - Kategori: İlham
  - Etiketler: the-beatles, decca
  - Kaynaklar: —
  - Risk: "gitar grupları modası geçti" alıntısının kaynağı tartışmalı; kullanılmayacak.
  - Viral: —
  - Tekrar: temiz — story_id:1164 Beatles'ın Hamburg saatleri; farklı olay
  - Durum: staging/batch-VAKA-004.json
- [x] K-006 · kisi · Walt Disney: Oswald'ı kaybedip Mickey'yi bulmak
  - Olay: 1928'de Disney, Oswald the Lucky Rabbit için daha iyi anlaşma istemeye New York'a gitti. Karakterin hakları Universal'daydı; dağıtımcı ekibinin çoğunu da kendi tarafına geçirmişti. Disney dönüş yolunda Mickey Mouse üzerinde çalıştı.
  - Açılış: New York'taki görüşme; Disney'in kendi karakterinin ona ait olmadığını öğrendiği an.
  - Ders: Emek verdiğin şeyin haklarını baştan güvenceye al.
  - Kategori: İlham
  - Etiketler: walt-disney
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: temiz
  - Durum: staging/batch-VAKA-004.json
- [x] K-007 · marka · Toy Story 2: Silinen film ve evdeki yedek
  - Olay: 1998'de Pixar'da yanlışlıkla çalıştırılan bir silme komutu Toy Story 2 dosyalarının büyük kısmını sildi; yedekler de düzgün çalışmıyordu. Film, evden çalışan teknik yönetmen Galyn Susman'ın bilgisayarındaki kopyayla kurtarıldı.
  - Açılış: Ekranda karakterlerin birer birer kaybolduğu an.
  - Ders: Yedeğin işe yarayıp yaramadığını kriz anında değil, önceden test et.
  - Kategori: İş & Girişim
  - Etiketler: pixar, toy-story
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: temiz — story_id:1722 Pixar'ın Braintrust toplantısı; farklı olay
  - Durum: staging/batch-VAKA-004.json
- [x] K-008 · tarih · Apollo 13: Kare filtre, yuvarlak delik
  - Olay: Nisan 1970'te Apollo 13'teki oksijen tankı patladı; mürettebat ay modülüne sığındı. Yerdeki mühendisler, yalnız araçta bulunan malzemelerle kare filtreyi yuvarlak yuvaya uyduran bir adaptör tasarladı. Mürettebat sağ salim döndü.
  - Açılış: Houston'da mühendislerin önüne dökülen bir kutu malzeme.
  - Ders: Kısıtlar yaratıcılığı öldürmez; doğru çerçevelenirse keskinleştirir.
  - Kategori: Tarih
  - Etiketler: nasa, apollo-13
  - Kaynaklar: —
  - Risk: yok
  - Viral: —
  - Tekrar: TEKRAR — story_id:2313 "Kare filtre, yuvarlak delik" aynı olay. Ret önerilir.
  - Durum: staging/batch-VAKA-005.json
- [x] K-009 · tarih · Winston Churchill: Gelibolu'dan Başbakanlığa
  - Olay: Bahriye Nazırı Churchill, 1915 Çanakkale (Gelibolu) harekâtının başlıca savunucularındandı. Harekât başarısız oldu, Churchill görevden ayrıldı ve bir süre cephede subay olarak görev yaptı. 1940'ta başbakan oldu.
  - Açılış: Görevden ayrıldığı gün; kariyerinin bittiği yorumları.
  - Ders: Büyük bir hatayı sahiplenmek, geri dönüşün ilk adımıdır.
  - Kategori: Tarih
  - Etiketler: winston-churchill, gelibolu
  - Kaynaklar: —
  - Risk: Tarihî siyasetçi; Çanakkale Türk okur için hassas, anlatı dengeli olmalı.
  - Viral: —
  - Tekrar: temiz — Churchill başka hikâyelerde geçiyor ama Gelibolu sonrası dönüş anlatılmamış
  - Durum: staging/batch-VAKA-005.json
