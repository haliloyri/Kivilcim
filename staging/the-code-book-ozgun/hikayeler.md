# The Code Book

**Yazar:** Simon Singh  
**Yayın Yılı:** 1999  
**Kategori:** Bilim  
**DB Durumu:** `assets/albor.db` içinde kayıtlı: kitap 432, hikâyeler 2531-2540, Opus56.  
**Dil:** Türkçe (EN, DE, ES metinleri DB'de)  
**Hassas konu:** 2. hikâyede suikast planı ve idamlar, 5., 6., 7. ve 8. hikâyelerde savaş, 8. hikâyede Navajo çocuklarına uygulanan dil yasağı geçiyor.  

---

## Hikâye 1: En Çok Geçen Harf

- **key:** the-code-book-01
- **description:** Bağdat'ta yaşayan el-Kindî, şifreli bir mektubu anlamaya çalışmak yerine içindeki işaretleri sayar. Yöntemi, asırlarca güvenli sanılan bir şifreyi açar.
- **hook:** Harflerin yerini değiştirdiler, sayısını değiştirmeyi unuttular.
- **one_minute_summary:** Şam'dan üç araştırmacı 1979'da kayıp bir kitabın peşine düştü, İstanbul'daki Süleymaniye yazmaları arasında çok daha eskisini buldu. Bağdatlı bilgin el-Kindî, 850 dolaylarında şifre çözmeyi anlatmıştı. O devirde her harfin yerine başka bir işaret konuyordu ve doğru eşleşmeyi deneyerek bulmak imkânsızdı. El-Kindî denemek yerine saymayı önerdi. Aynı dilde sıradan bir sayfada en çok geçen harfi bul, şifreli mektupta en çok geçen işaretle eşleştir. Harf kılık değiştirse de ne kadar sık göründüğü değişmiyordu. Bu, harf sayarak şifre çözmenin bilinen en eski anlatımı.
- **kaynak:** The Code Book, 1. bölüm (yayıncının OverDrive'daki ücretsiz tanıtım bölümü) https://excerpts.cdn.overdrive.com/FormatType-410/0292-1/17D/D35/81/CodeBook9780007378302.epub | Simon Singh, "Arab Code Breakers" https://simonsingh.net/media/articles/maths-and-science/arab-code-breakers | Muslim Heritage, "Arab Origins of Cryptology" https://muslimheritage.com/arab-origins-of-cryptology/
- **kitapta:** evet, metinden okundu (1. bölüm). Araştırmacıların 1979'da başlayan araması Muslim Heritage yazısından alındı.
- **not:** Singh yazmanın 1987'de bulunduğunu yazıyor, Muslim Heritage aramanın 1979'da başladığını ve metinlerin 1987'de yayımlandığını söylüyor. Yöntemi ilk kimin düşündüğü bilinmiyor, metinde "bilinen en eski anlatım" denildi. Türkçede en sık harfin a olması genel dil bilgisi.

```
[[open]]
Önünüzde şifreli bir mektup var. Her harfin yerine başka bir işaret konmuş. Hangi işaretin hangi harf olduğunu bilmiyorsunuz, soracak kimse de yok. Nereden başlarsınız?

[[story]]
1979'da Şam'daki Arap Akademisinden üç araştırmacı, şifreler üzerine yazılmış kayıp bir Orta Çağ kitabını aramaya başladı. Onu buldular. Süleymaniye yazmaları arasından çok daha eski bir metin de çıktı. Yazarı, 9. yüzyılda Bağdat'ta yaşamış filozof ve matematikçi el-Kindî'ydi.

El-Kindî'nin devrinde mektuplar çoğunlukla basit bir yolla gizleniyordu. Diyelim her a yerine bir yıldız, her e yerine bir üçgen konuyor. Listeyi bilmeyen biri için sayfa anlamsız işaretlerle dolu. Tahmin ederek ilerlemek de umutsuz, çünkü harfleri işaretlerle eşleştirmenin akıl almaz sayıda yolu var.

El-Kindî ise mektubu bir süreliğine kenara bırakmayı öneriyordu. Aynı dilde yazılmış, bir sayfa uzunluğunda sıradan bir metin alın. Ne anlattığı önemli değil. Hangi harfin kaç kez geçtiğini sayın.

> En çok geçen harfe "birinci" deriz, ondan sonra gelene "ikinci".

Sonra şifreli sayfaya dönüp işaretleri sayın. En çok geçen işaret büyük ihtimalle "birinci" harftir.

Türkçeyle düşünelim. Uzunca bir yazıda en sık a harfine rastlarsınız, j ise neredeyse hiç görünmez. Yazıyı şifreleyen kişi a'ların hepsini yıldıza çevirdiyse, sayfa bu kez yıldızla dolar.

##Harf kılık değiştirmişti ama kalabalığı hâlâ yanındaydı.##

İlk birkaç harf yerine oturunca gerisi kelimeleri tamamlayarak geliyordu. Kısa mektuplarda sayım yanıltabiliyordu, uzun olanlarda ise şifrenin sahibi yazdıkça kendini ele veriyordu.

Simon Singh *The Code Book* kitabında bu fikrin arkasında kalabalık bir ilim hayatı görür. Bağdat'ta metinler çevriliyor, din âlimleri Kur'an'daki kelimeleri, hatta harfleri sayıyordu. Bazı harflerin ötekilerden sık geçtiği biliniyordu. Bu bilginin bir şifreyi açabileceğini ilk kim düşündü, belli değil. Elimizdeki en eski anlatım el-Kindî'nin.

850 dolaylarında yazılmış birkaç satır, yüzyıllarca güvenli sayılan bir yöntemi savunmasız bıraktı.

[[lessons]]
$$**Anlamadığınız şeyi önce sayabilirsiniz.** El-Kindî mektubun ne dediğini bilmeden işe koyuldu. Ay sonunda paranın nereye gittiğini çözemiyorsanız, yorum yapmadan önce fişleri türüne göre ayırıp saymak da böyle bir başlangıçtır.$$
$$**Görünüş değişir, sıklık kolay değişmez.** Yıldız olan a, a kadar sık çıkmaya devam etti. Bir insanın neye önem verdiğini de söylediğinden çok, haftada kaç kez vakit ayırdığı ele verir.$$
$$**Çok konuşan daha çok iz bırakır.** Kısa bir mektupta sayım yanıltır, uzun mektup kendini açar. Tek bir kırıcı mesajdan sonuç çıkarmak zordur, bir yıllık yazışmada ise düzen görünür.$$
$$**Sorunu çözen bilgi başka raftan gelebilir.** Harf saymak dil ve din çalışmalarının işiydi, şifre çözmeye yaradı. Mutfakta öğrendiğiniz hazırlık düzeni, iş yerindeki dağınık bir projeyi de toplayabilir.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Bir haftanızı dışarıdan biri saysa, en çok neyi tekrarladığınızı görürdü?
- Hangi konuda sürekli tahmin yürütüyor, bir kez oturup saymıyorsunuz?

**Yargılar ve kör noktalar**
- Kimi tek bir davranışına bakarak çözdüğünüzü sandınız?
- Bir düzen görmek için elinizdeki örnek yeterince uzun mu?

**Sorumluluk ve dönüş**
- Sayınca canınızı sıkacağını bildiğiniz için ertelediğiniz hesap hangisi?
&&Ne söylediğinize bakmadan yalnızca ne kadar sık yaptığınıza baksalar, sizin "birinci harfiniz" ne çıkardı?&&

[[use]]
%%context:self | Bir sorunun içinde dönüp duruyor, sebebini bulamıyorsunuz :: "Yorumu bırak, önce bir hafta boyunca kaç kez olduğunu say."%%
%%context:meeting | Herkes müşterilerin neden şikâyet ettiğini tahmin ediyor :: "Son yüz mesajı açıp en çok hangi kelimenin geçtiğine bakalım mı?"%%
%%context:social | Biri şifrelerin nasıl kırıldığını sordu :: "Bin yılı aşkın süre önce biri harfleri saymış. En çok geçen işaret, en çok kullanılan harfmiş."%%

[[pocket]]
@@Harfin kılığı değişir, ne kadar sık geldiği değişmez.@@
```

- **punchline:** El-Kindî şifreli mektubu okumaya çalışmadı, işaretlerini saydı ve asırlarca güvenli sanılan yöntem açıldı.
- **thirty_sec:** Eskiden mektubu gizlemek için her harfin yerine bir işaret koyuyorlar. Eşleşmeyi tahmin etmek imkânsız. 9. yüzyılda Bağdat'ta el-Kindî başka bir yol anlatıyor. Aynı dilde sıradan bir sayfa al, en çok geçen harfi bul. Sonra şifreli mektupta en çok geçen işarete bak, büyük ihtimalle aynı harf. Harf kılık değiştiriyor ama ne kadar sık geçtiği değişmiyor. Yazma İstanbul'da, Süleymaniye'de bulunuyor.
- **key_contrast:** tahmin etmek, saymak

---

## Hikâye 2: Mektuba Eklenen Son Satırlar

- **key:** the-code-book-02
- **description:** İskoç kraliçesi Mary, şifresine güvenip bir suikast planına açık açık yanıt verir. Mektubu yolda okuyan adam altına onun ağzından birkaç satır ekler.
- **hook:** Şifresi kötüydü. Asıl felaket, ona güvenmesiydi.
- **one_minute_summary:** İskoç kraliçesi Mary İngiltere'de tutsaktı. Dışarıyla şifreli mektuplarla, bira fıçısının tıpasında haberleşiyordu. 1586'da genç Anthony Babington ona Kraliçe Elizabeth'i öldürme planını yazdı, Mary de yanıtladı. Mektupları taşıyan kurye çift taraflı çalışıyordu. Her mektup önce Elizabeth'in adamlarına gidiyor, şifre uzmanı Thomas Phelippes tarafından çözülüyordu. Phelippes, Mary'nin yanıtının altına aynı şifreyle bir not ekledi ve suikastçıların adını sordu. Babington yakalandı, Mary mahkemede bu mektuplarla suçlandı ve 1587'de idam edildi. Singh'e göre zayıf bir şifre, hiç şifre olmamasından kötü olabilir. İnsana her şeyi yazma cesareti verir.
- **kaynak:** The Code Book, 1. bölüm (yayıncının OverDrive'daki ücretsiz tanıtım bölümü) https://excerpts.cdn.overdrive.com/FormatType-410/0292-1/17D/D35/81/CodeBook9780007378302.epub | British Library, "The Gallows Letter" https://www.bl.uk/stories/blogs/posts/the-gallows-letter | Wikipedia, "Babington Plot" https://en.wikipedia.org/wiki/Babington_Plot
- **kitapta:** evet, metinden okundu (1. bölüm)
- **not:** Mary'nin mektubunun aslı yok, Babington okuyup yakmış; elde çağdaş bir kopya var. British Library mektubun başka yerlerinin de değiştirildiğini yazıyor. Babington eklenen soruya yanıt veremeden yakalandı, notun işe yaradığı söylenmedi. Darağacı işareti iki kaynakta da geçiyor.

```
[[open]]
Bir bira fıçısı Chartley'deki konağın kapısından içeri giriyor. Tıpasının içi oyulmuş, deriye sarılı bir mektup saklanmış. Mektup, on sekiz yıldır İngiltere'de tutulan İskoç kraliçesi Mary için.

[[story]]
Mary, kuzeni İngiltere kraliçesi Elizabeth'in tutsağıydı. Temmuz 1586'da fıçıdan çıkan mektubu Anthony Babington adında genç bir soylu yazmıştı. Mary'yi kurtarmayı öneriyor, altı arkadaşının Elizabeth'i öldüreceğini söylüyordu.

Bunları yazabiliyordu, çünkü mektup şifreliydi. Harflerin yerinde yirmi üç ayrı işaret, sık geçen kelimeler için de otuz beş işaret daha vardı. Mary üç gün sonra aynı işaretlerle uzun bir yanıt yazdırdı. Kurtarılma planının ayrıntılarına girdi, altı adamın işe koyulmasını onayladı.

İkisi de kuryenin nereye uğradığını bilmiyordu. Gilbert Gifford her mektubu önce Elizabeth'in casuslarının başındaki Walsingham'a götürüyordu. Mühür açılıyor, metnin kopyası alınıyor, mektup yeniden mühürleniyordu.

Şifreyi çözen kişi Thomas Phelippes'ti. Kısa boylu, miyop, beş dil bilen bir adam. İşaretlerin ne sıklıkta geçtiğini sayarak hangisinin hangi harf olduğunu buluyordu. Mary'nin yanıtını okuyunca üzerine küçük bir darağacı çizdi.

Walsingham'ın elinde artık kanıt vardı ama altı kişinin adı yoktu. Phelippes yazı taklidinde de ustaydı. Mary'nin mektubunun sonuna, Mary'nin şifresiyle birkaç satır ekledi.

> Bu işi yapacak altı beyefendinin adlarını ve kim olduklarını bilmek isterim.

##Mektubun son satırlarını kraliçe yazmamıştı, ama işaretler onundu.##

Babington mektubu aldı, adları yazmaya fırsat bulamadan peşine düştüler. Ağustosta yakalandı, eylülde arkadaşlarıyla birlikte idam edildi. Ekim ayında Mary mahkemeye çıktığında planla ilgisi olduğunu reddetti. Çözülmüş mektuplar okundu. Şubat 1587'de o da idam edildi.

Simon Singh *The Code Book* kitabına bu davayla başlar. Vardığı sonuç rahatsız edicidir. Zayıf bir şifre hiç şifre olmamasından kötü olabilir. Mektubunun okunabileceğini düşünen biri imalı yazar, dolandırır, belki de hiç yazmaz. Mary ve Babington ise gizli olduklarından emindi. O yüzden her şeyi açıkça yazdılar, altına başkasının cümle ekleyebileceği de görünüşe göre akıllarına gelmedi.

[[lessons]]
$$**Güvende hissetmek, güvende olmak anlamına gelmez.** Mary şifreyi bir duvar sandı. "Bu grup aramızda" diye yazılan mesaj da tek bir ekran görüntüsüyle grubun dışına çıkar.$$
$$**Koruma arttıkça tedbir azalabilir.** Şifre olmasa ikisi de kelimelerini tartarak yazardı. Kapısında üç kilit olan bir evde pencereyi açık bırakmak daha kolay unutulur.$$
$$**Tanıdık biçim, tanıdık kişi demek değildir.** Eklenen satırlar doğru işaretlerle yazılmıştı. Bankanızın logosuyla gelen mesajın bankanızdan gelip gelmediğini de logo söylemez.$$
$$**Taşıyan kişi de zincirin halkasıdır.** Mary işaretlere dikkat etti, mektubu elden ele geçiren kuryeyi sorgulamadı. Bir sırrı anlatırken onu duyacak kişinin kime anlatacağı da hesaba girer.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Nerede "burası güvenli" diye düşünüp normalde söylemeyeceğiniz şeyleri yazıyorsunuz?
- Telefonunuzdaki hangi yazışma başkasının eline geçse sizi zor durumda bırakır?

**Yargılar ve kör noktalar**
- Bir mesajın gerçekten o kişiden geldiğini en son ne zaman başka bir yoldan doğruladınız?
- Aldığınız hangi önlem sizi korumaktan çok rahatlatıyor?

**Sorumluluk ve dönüş**
- Size güvenilip anlatılan bir sır, sizden sonra kimin eline geçti?
&&Bugün yazdıklarınızı yarın bir yabancının yüksek sesle okuyacağını bilseniz, hangi cümleyi silerdiniz?&&

[[use]]
%%context:self | Kızgınken uzun ve açık bir mesaj yazdınız, göndermek üzeresiniz :: "Bunu yalnızca o mu okuyacak, gerçekten emin miyim?"%%
%%context:family | Annenize "numaram değişti, acil para lazım" diye bir mesaj geldi :: "Yanıt yazma anne, beni bildiğin numaradan ara."%%
%%context:meeting | Ekip, parola koyduğu dosyaya her şeyi yazmaya başladı :: "Bu dosya sızsa ne olur? En hassas kısmı buraya hiç yazmayalım."%%

[[pocket]]
@@Kötü kilit hırsızı durdurmaz, ev sahibini rahatlatır.@@
```

- **punchline:** Mary şifresine güvenip her şeyi yazdı, mektubunu yolda okuyan adam altına onun ağzından bir soru ekledi.
- **thirty_sec:** İskoç kraliçesi Mary tutsak, dışarıyla bira fıçısında gizlenen şifreli mektuplarla yazışıyor. Genç bir soylu ona Kraliçe Elizabeth'i öldürme planını yazıyor, Mary de onaylıyor. Oysa kurye her mektubu önce karşı tarafa götürüyor. Thomas Phelippes şifreyi çözüyor, üstüne aynı şifreyle Mary'nin ağzından bir not ekleyip suikastçıların adını soruyor. Sonunda ikisi de idam ediliyor. Şifre onları korumuyor, daha açık yazmaya cesaretlendiriyor.
- **key_contrast:** güvende olmak, güvende hissetmek

---

## Hikâye 3: Çekmecede Kalan Çözüm

- **key:** the-code-book-03
- **description:** Charles Babbage "çözülemez" denen şifreyi kırar ama yöntemini yayımlamaz. Dokuz yıl sonra emekli bir subay aynı yolu kitap yapar, buluş onun adıyla anılır.
- **hook:** Çözülemez denen şifreyi çözdü, kimseye nasıl yaptığını söylemedi.
- **one_minute_summary:** 1854'te Thwaites adlı bir İngiliz, yeni bir şifre bulduğunu duyurdu. Matematikçi Charles Babbage bunun yüzyıllardır bilinen ve çözülemez sayılan Vigenère şifresi olduğunu söyledi. Thwaites meydan okudu, Babbage gizli anahtarı buldu. Yöntemini ise yayımlamadı. Yazmayı düşündüğü kitap da yarım kaldı. 1863'te emekli Prusyalı subay Friedrich Kasiski aynı fikri kitap olarak bastırdı, yöntem onun adıyla anıldı. Babbage'ın daha önce bulduğu, notları 20. yüzyılda incelenince anlaşıldı. Neden sustuğu bilinmiyor. Devlet sırrı olduğunu düşünenler var ama bu bir tahmin. Kesin olan, çekmecede kalan çözümün kimseye yol göstermediği.
- **kaynak:** Ole Immanuel Franksen, "Babbage and cryptography" özeti https://ideas.repec.org/a/eee/matcom/v35y1993i4p327-367.html | Wikipedia, "Vigenère cipher" https://en.wikipedia.org/wiki/Vigen%C3%A8re_cipher | Wikipedia, "Friedrich Kasiski" https://en.wikipedia.org/wiki/Friedrich_Kasiski | Simon Singh, The Black Chamber https://simonsingh.net/The_Black_Chamber/crackingprinciple.html | Simon Singh, "Unsung Heroes of Cryptography" https://simonsingh.net/media/articles/maths-and-science/unsung-heroes-of-cryptography
- **kitapta:** evet, 2. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı, bölüm metni okunmadı)
- **not:** Singh bir yazısında buluşun Kırım Savaşı yüzünden devletçe gizlenmiş olabileceğini söylüyor, kanıtı yok; hikâyede tahmin olarak verildi. Kaynaklar meydan okumadaki metin için farklı eserler veriyor (Shakespeare ya da Tennyson), ayrıntı çıkarıldı. Babbage'ın yöntemi 1846'da kullanmaya başlamış olabileceği de söyleniyor.

```
[[open]]
Üç yüz yıllık bir şifrenin Fransızca bir lakabı var: "Çözülemeyen şifre." 1854'te Londra'da bir dergiye mektup yazan Thwaites adlı bir adam, farkında olmadan onu yeniden icat ediyor.

[[story]]
Thwaites yepyeni bir şifre bulduğunu sanıyordu. Hesap makineleriyle tanınan matematikçi Charles Babbage, dergiye bunun hiç de yeni olmadığını yazdı. Vigenère adıyla bilinen eski yöntemin aynısıydı. Thwaites alındı ve meydan okudu. O kadar kolaysa çözsündü.

Şifrenin gücü bir anahtar kelimeden geliyordu. Diyelim anahtarınız KEDİ. Mektubun birinci harfini K'ye göre, ikincisini E'ye göre, üçüncüsünü D'ye göre değiştiriyorsunuz. Dördüncüden sonra başa dönüyorsunuz. Aynı a harfi böylece dört ayrı kılığa giriyor. Harf sayarak çözmeye çalışan biri eli boş kalıyor.

Babbage anahtarı buldu. Nasıl yaptığını ise dergiye açıklamadı.

Notlarını sonradan inceleyenler yolunu anladı. Anahtar kelime kısa, mektup uzundu. KEDİ dönüp dolaşıp yine KEDİ oluyordu. Mektupta sık geçen bir kelime, arada bir anahtarın tam aynı yerine denk geliyor ve iki kez aynı kılıkta çıkıyordu.

##Çözülemez denen şifre, kendini tekrar ettiği yerden açılıyordu.##

Tekrarların arasındaki uzaklık, anahtarın kaç harf olduğunu ele veriyordu. Gerisi eski usul harf saymaydı.

Babbage bir kitap yazmayı düşündü, adı da hazırdı: *The Philosophy of Decyphering*. Kitap bitmedi. 1863'te Friedrich Kasiski adında emekli bir Prusyalı subay, doksan beş sayfalık bir kitapta aynı yöntemi açıkladı. Bugün ders kitapları bu incelemeyi onun adıyla anıyor.

Babbage neden sustu? Simon Singh, buluşun Kırım Savaşı sırasında gizli tutulmuş olabileceğini düşünüyor. Bunu gösteren bir belge yok. Babbage'ın yarım bıraktığı başka büyük işler de var.

Beş yıl sonra, 1868'de, Lewis Carroll bir çocuk dergisinde aynı şifreyi kırılamaz diye tanıttı. Çözüm artık basılıydı ama duyulmamıştı. Daha eskisi ise Babbage'ın kâğıtları arasında, bir araştırmacının gelip bakmasını bekliyordu.

[[lessons]]
$$**Paylaşılmayan çözüm, çözülmemiş soru gibi durur.** Babbage'ın bulduğu yöntem yıllarca kimseye yaramadı. Ofiste yalnızca sizin bildiğiniz kısa yol da siz izne çıktığınızda ortadan kalkar.$$
$$**Tekrar, en sağlam düzenin zayıf yeridir.** Şifre, anahtarı başa döndüğü için açıldı. Her tartışmada aynı cümleye sığındığınızı en önce yakınlarınız fark eder.$$
$$**"Kimse yapamadı" sözünün bir son kullanma tarihi vardır.** Carroll şifreye kırılamaz dediğinde yöntem beş yıldır basılıydı. Bir işin imkânsız olduğunu en son ne zaman kontrol ettiğiniz önemlidir.$$
$$**Bitmiş küçük kitap, tasarlanan büyük kitaptan uzağa gider.** Kasiski'nin elinde doksan beş sayfa vardı. Yarım kalmış kusursuz rapor yerine teslim edilmiş üç sayfa, birinin işini bugün görür.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Çözdüğünüz ama kimseye anlatmadığınız gündelik bir sorun var mı?
- Hangi işiniz "biraz daha düzelteyim" diye çekmecede bekliyor?

**Yargılar ve kör noktalar**
- Hangi konuda "bu olmaz" bilgisini yıllardır yenilemediniz?
- Birinin sessizliğini bilmemesine mi yordunuz, belki de biliyordu?

**Sorumluluk ve dönüş**
- Bildiğiniz bir şeyi paylaşsanız, kimin aylarını kurtarırdınız?
&&Çekmecenizdeki hangi yarım çözüm, başkasının adıyla ortaya çıksa içiniz yanardı?&&

[[use]]
%%context:self | Bitmediği için göstermediğiniz bir işiniz var :: "Kusursuz hâlini beklemeyeyim, bugün üç sayfasını birine okutayım."%%
%%context:meeting | Ekip aylardır uğraşılan bir sorunu konuşuyor, siz bir yolunu bulmuştunuz :: "Bunu geçen yıl çözmüştüm ama yazmadım. Bugün yazıp paylaşıyorum."%%
%%context:oneonone | Bir arkadaşınız fikrini anlatıyor ama yayımlamaktan çekiniyor :: "Yarım hâliyle de işe yarar. Önce bana gönder, sonra dünyaya."%%

[[pocket]]
@@Çekmecede duran çözüm, kimsenin kapısını açmaz.@@
```

- **punchline:** Babbage çözülemez denen şifreyi kırdı, nasıl yaptığını yazmadı ve buluş başkasının adıyla anıldı.
- **thirty_sec:** 1854'te bir adam yeni bir şifre bulduğunu söylüyor. Charles Babbage bunun üç yüzyıllık, çözülemez denen şifre olduğunu yazıyor. Adam çöz o zaman diyor, Babbage çözüyor. Yalnız nasıl yaptığını açıklamıyor, yazmayı düşündüğü kitap da bitmiyor. Dokuz yıl sonra emekli bir Prusyalı subay aynı yöntemi kitap yapıyor, buluş onun adıyla anılıyor. Babbage'ın önce bulduğu, notları incelenince ortaya çıkıyor.
- **key_contrast:** çözmek, paylaşmak

---

## Hikâye 4: Hazine Avcısının Uyarısı

- **key:** the-code-book-04
- **description:** Gömülü bir hazineyi anlatan üç şifreden birini çözen adam, ötekiler uğruna yoksullaştığını yazıp okurunu uyarır. Okurlar yine de kazmaya koşar.
- **hook:** Kitapçığı yazan adam "benim gibi yapmayın" dedi. Okuyanlar kazmaya koştu.
- **one_minute_summary:** 1885'te Virginia'da çıkan bir kitapçık, Beale adlı bir adamın gömdüğü altınlardan ve geride bıraktığı üç şifreli sayfadan söz ediyordu. Adını vermeyen yazar, ikinci sayfayı Bağımsızlık Bildirgesi yardımıyla çözmüştü. Sayfa tonlarca altın ve gümüşü anlatıyordu. Yeri söyleyen birinci sayfa ise açılmadı. Yazar bu ilk başarının kendisini mahvettiğini, ailesini ihmal ettiğini anlatıp okurları uyardı. Yine de insanlar yüz yılı aşkın süre kazdı. Bugün pek çok uzman hikâyenin uydurma olduğunu düşünüyor. Mektuplarda, yazıldığı söylenen tarihe uymayan kelimeler var. Uydurmaysa bile içindeki uyarı sağlam.
- **kaynak:** The Beale Papers (1885), Wikisource https://en.wikisource.org/wiki/The_Beale_Papers | Wikipedia, "Beale ciphers" https://en.wikipedia.org/wiki/Beale_ciphers | Mental Floss, "The Quest to Break America's Most Mysterious Code" https://www.mentalfloss.com/history/mystery/beale-ciphers-buried-treasure
- **kitapta:** evet, 2. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı, bölüm metni okunmadı)
- **not:** Kitapçığın kendisi okundu. Hikâyenin gerçekliği tartışmalı ve metinde açıkça söylendi; anlatıcı da kurgu olabilir. Hazinenin güncel değeri kaynaklara göre değiştiği için verilmedi. Ağırlıklar libreden çevrildi (2.921 libre altın, 5.100 libre gümüş).

```
[[open]]
Kâğıtta yalnızca sayılar var. 115, 73, 24... Adını vermeyen bir adam bunların bir hazineyi anlattığına inanıyor. Eline geçen her kitabın harflerini numaralayıp sayılarla karşılaştırıyor.

[[story]]
Hikâye 1885'te Virginia'da basılan elli sentlik bir kitapçıkta geçer. Thomas Beale adında bir maceracı, 1820 dolaylarında dağa altın ve gümüş gömer. Bir otelciye kilitli bir kutu bırakıp ortadan kaybolur. Kutudan üç sayfa dolusu sayı çıkar. Otelci yaşlanınca bunları bir dostuna verir. Kitapçığı yazan da adını saklayan o dosttur.

Sayıların bir metne işaret ettiğini düşünür. Bir gün Amerikan Bağımsızlık Bildirgesi'ni dener. 115. kelime "instituted". İlk harfi olan I'yı bir kenara yazar, öteki sayılara geçer.

İkinci sayfa böyle açılır. Bedford bölgesinde, iki metreye yakın derinlikte bir çukur, 1.300 kilodan fazla altın, 2.300 kilo kadar gümüş. Tam yeri birinci sayfada yazar.

Birinci sayfa Bildirge'yle açılmaz. Başka hiçbir şeyle de açılmaz.

Anlatıcı, o tek başarıyı büyük bir talihsizlik sayar. Ötekilerin de kolay olacağına inanmış, bu yüzden ailesini, dostlarını, işini ihmal etmiştir. Sonunda parasız kalıp bütün kâğıtları yayımlar ve okura bir öğüt verir. Yalnızca boş vaktinizi ayırın, der. Boş vaktiniz yoksa bu işe hiç bulaşmayın.

> Boş çıkabilecek bir hayal uğruna, benim yaptığım gibi kendinizin ve ailenizin iyiliğini feda etmeyin.

Okurlar altınların geçtiği satırları daha iyi hatırladı. Yüz yılı aşkın süre Bedford'un tepelerinde çukur açtılar. Bir albay, yirmi yıl içinde bu uğurda 240 bin kilometreden fazla yol yaptı. Hayatının sonuna doğru hazinenin uydurma olduğunu söyledi.

Haklı olabilir. Beale'in mektuplarında, yazıldıkları söylenen yıllarda İngilizcede pek rastlanmayan kelimeler var. Üslubu da kitapçığı yazanınkine benziyor. Şifre uzmanlarının önemli bir bölümü işin baştan sona kurgu olduğunu düşünüyor. Kesin kanıt yok.

##Hazine de, Beale de, uyaran adam da belki hiç yaşamadı.##

Simon Singh'in *The Code Book* kitabında da yeri olan bu bilmecenin iki sayfası hâlâ açılmış değil.

[[lessons]]
$$**İlk başarı, ikincisinin sözünü vermez.** İkinci sayfa açılınca adam ötekileri de çözülmüş saydı. İlk yatırımı kâr eden biri de çoğu zaman en büyük parayı ondan sonra kaybeder.$$
$$**Harcanan yıllar, bir yılın daha gerekçesi olamaz.** Geri gelmeyecek emek, devam etmeyi mecburiyet gibi gösterir. Sevmediği bölümün üçüncü sınıfındaki öğrenci de aynı hesabın içine sıkışır.$$
$$**İnsan ödülü okur, uyarıyı atlar.** Öğüt de altın da aynı kitapçıktaydı. Bir sözleşmede kazancı üç kez okuyup ceza maddesini atlamak bundan farklı değildir.$$
$$**Merakın bir saati olabilir.** Kitapçık okura işini bitirip ateşin başına oturduktan sonra uğraşmasını söylüyor. Bulmaca akşamları keyif verir, sabahın işini yemeye başlayınca adı değişir.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- "Az kaldı" diyerek sürdürdüğünüz iş, kaç zamandır az kalmış durumda?
- Bir uğraşınızın hangi saatten sonra ailenizin vaktinden yediğini biliyor musunuz?

**Yargılar ve kör noktalar**
- Bugün sıfırdan karar verseniz, hâlâ peşinde olduğunuz neye hiç başlamazdınız?
- Size anlatılan güzel bir fırsatta hangi uyarıyı duymazdan geldiniz?

**Sorumluluk ve dönüş**
- Sizin takıntınızın bedelini sizinle birlikte kim ödüyor?
&&Çözemediğiniz o "birinci sayfayı" bugün kapatsanız, yarın sabah vaktinizi kime verirdiniz?&&

[[use]]
%%context:self | Yıllardır uğraştığınız iş yürümüyor, bırakmaya da kıyamıyorsunuz :: "Bugüne kadar harcadığımı saymasam, buna yarın yeniden başlar mıydım?"%%
%%context:meeting | Bütçeyi aşan proje "bu kadar emek verdik" diye uzatılıyor :: "Verdiğimiz emek geri gelmeyecek. Bundan sonrası değer mi, onu konuşalım."%%
%%context:family | Yakınınız kesin kazandıracağını söylediği bir işe birikimini yatırmak istiyor :: "Sana anlatılan riskleri de bana anlat, yalnızca kazancı duydum."%%

[[pocket]]
@@Çözülen ilk sayfa, ötekilerin de çözüleceğini söylemez.@@
```

- **punchline:** Üç şifreden birini çözmek adamı mahvetti, uyarısını okuyanlar yine de yüz yıl boyunca kazdı.
- **thirty_sec:** 1885'te bir kitapçık çıkıyor. Dağa altın gömülmüş, yeri üç şifreli sayfada yazıyor. Adını vermeyen yazar birini çözmüş, tonlarca altın ve gümüş çıkmış. Yeri söyleyen sayfa açılmıyor. Adam bu uğurda ailesini ihmal edip yoksullaştığını anlatıyor, sakın benim gibi yapmayın diyor. İnsanlar yüz yıldan fazla kazıyor. Bugün pek çok uzman hepsinin uydurma olduğunu düşünüyor. Uyarı ise hâlâ geçerli.
- **key_contrast:** ilk başarı, son kuruş

---

## Hikâye 5: Meksika'dan Alınan Kopya

- **key:** the-code-book-05
- **description:** 1917'de İngilizler savaşın seyrini etkileyebilecek bir telgrafı okur. Amiral Hall onu müttefikine göstermeden önce nereden bulduğunu açıklayacak başka bir yol arar.
- **hook:** Telgrafı okumuştu. Okuduğunu söylese bir daha hiçbirini okuyamayacaktı.
- **one_minute_summary:** Ocak 1917'de İngiliz şifreciler, Alman dışişleri bakanı Zimmermann'ın bir telgrafını çözdü. Almanya, ABD savaşa girerse Meksika'ya ittifak ve üç Amerikan eyaleti öneriyordu. İstihbaratın başındaki Amiral Hall bunu hemen açıklayamadı. Almanlar şifrelerini değiştirebilirdi. Üstelik telgraf Amerikan hatlarından geçmişti ve İngilizler o hatları da dinliyordu. Hall, aynı telgrafın Meksika'daki telgraf ofisine ulaşan kopyasını satın aldırdı. Haber mart başında gazetelere çıktı, Almanlar sızıntıyı Meksika'da aradı. ABD nisanda savaşa girdi. Tarihçiler telgrafın payını tartışıyor, denizaltı saldırıları daha belirleyiciydi. Hall'ın kaynağı ise gizli kaldı.
- **kaynak:** GCHQ, "Real World Impact" https://www.gchq.gov.uk/features/century-how-work-gchqs-predecessors-contributed-us-entering-world-war-i | ABD Ulusal Arşivleri, Prologue dergisi https://www.archives.gov/publications/prologue/2016/winter/zimmermann-telegram.html | İngiliz hükümetinin tarih blogu https://history.blog.gov.uk/2017/01/16/the-zimmermann-telegram-and-room-40 | CIA, Boghardt kitabı incelemesi https://cia.gov/resources/csi/static/The-Zimmermann-Telegram.pdf | Wikipedia, "Zimmermann Telegram" https://en.wikipedia.org/wiki/Zimmermann_Telegram
- **kitapta:** evet, 3. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı, bölüm metni okunmadı)
- **not:** Telgrafın ABD'yi savaşa soktuğu yolundaki yaygın iddia tarihçi Boghardt'a göre abartılı, metinde sınırı söylendi. Meksika'da kopyayı alan "Bay H"nin kimliği kesin değil. Telgrafın gönderildiği gün kaynaklarda 16 ya da 17 Ocak. Hall'ın basına yanıltıcı haber yaptırdığı iddiası doğrulanamadı, yazılmadı.

```
[[open]]
17 Ocak 1917, Londra. Deniz Bakanlığında şifrecilerin çalıştığı 40 numaralı odada bir Alman telgrafı yarım yamalak okunuyor. Okunan kadarı bile herkesi yerinden kaldırmaya yeter.

[[story]]
Telgrafı Alman dışişleri bakanı Arthur Zimmermann, Meksika'daki elçisine yollamıştı. Almanya denizaltı saldırılarını artıracaktı. Amerika bu yüzden savaşa girerse Meksika'ya ittifak önerilecek, karşılığında Teksas, New Mexico ve Arizona vadedilecekti.

İngiltere iki buçuk yıldır savaşıyor, Amerika'nın yanına gelmesini istiyordu. Elindeki kâğıdı Washington'a göstermesi yeterdi.

Deniz istihbaratının başındaki Amiral William Hall göstermedi.

İki derdi vardı. Telgraf yayımlanırsa Almanlar şifrelerinin okunduğunu anlar, hepsini değiştirirdi. İkincisi daha utandırıcıydı. Almanlar bu mesajı Amerikan diplomatik hattından geçirmişti. Hall onu ele geçirdiğini söylerse, dost ülkenin yazışmalarını da dinlediklerini itiraf etmiş olurdu.

Amirlerine haber vermesi bile 5 Şubat'ı buldu. O arada başka bir kapı aradı. Telgraf Washington'daki Alman elçiliğinden Meksika'ya sıradan bir telgraf şirketiyle iletilmiş olmalıydı. Demek ki Mexico City'deki ofiste bir kopyası daha vardı, tarihi ve başlığı biraz farklı bir kopya.

Kayıtlara "Bay H" diye geçen bir İngiliz ajanı, telgraf ofisinde çalışan birine para verip onu aldı.

##Hall artık bildiği şeyi, bilebileceği başka bir yerden biliyordu.##

Amerikan elçisine bu kopya gösterildi. Haber 1 Mart'ta gazetelere çıktı. Pek çok kişi sahte olduğunu düşündü. Tartışmayı iki gün sonra Zimmermann'ın kendisi bitirdi.

> İnkâr edemem. Doğru.

Almanlar sızıntıyı Meksika'daki elçiliklerinde aradı. Şifrelerinden kuşkulanmadılar.

Amerika nisanda savaşa girdi. Bunu tek bir telgrafa bağlamak kolay ama yanıltıcı. Batırılan gemiler de vardı, tarihçilerin bir bölümü asıl onların belirleyici olduğunu söylüyor.

Simon Singh'in *The Code Book* kitabında da yer alan bu olayın bir gölgesi var. Hall kaynağını korurken Amerikalılara da gerçeğin tamamını söylemedi. Hatlarının dinlendiğini uzun yıllar öğrenemediler.

[[lessons]]
$$**Bilmek ile söyleyebilmek arasında bir iş daha vardır.** Hall telgrafı ocakta biliyordu, gösterebileceği bir kopyayı şubatta buldu. Size sır olarak anlatılan bir derdi çözmek isterken de önce anlatanı ele vermeyecek yolu ararsınız.$$
$$**Kaynağını yakan, bir sonraki haberi alamaz.** Tek bir telgraf için bütün şifreleri kaybedebilirdi. "Bunu bana Ayşe söyledi" dediğiniz gün Ayşe'nin size anlattığı son gün olabilir.$$
$$**Açıklama, dinleyenin inanacağı yerden gelmeli.** Meksika'daki kopya gerçekti ve sorulduğunda gösterilebiliyordu. Bir iddiayı kanıtlarken karşınızdakinin kendi eliyle kontrol edebileceği bir belge, sizin sözünüzden ağır basar.$$
$$**Korunan sırrın da bir bedeli olur.** Hall dostunu dinlediğini gizledi. Bir arkadaşınızı üzmemek için sakladığınız şeyin, öğrenildiğinde onu daha çok üzeceği günler de vardır.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Birinden duyduğunuz şeyi aktarırken adını kaç kez düşünmeden söylediniz?
- Hemen söylemek istediğiniz hangi bilgi, birkaç gün beklese daha çok işe yarardı?

**Yargılar ve kör noktalar**
- "Nereden biliyorsun?" sorusuna dürüst yanıt veremeyeceğiniz bir şey biliyor musunuz?
- Bir haberin kaynağı size söylenmediğinde bunu saygı mı, saklama mı sayıyorsunuz?

**Sorumluluk ve dönüş**
- Koruduğunuz bir sır yüzünden, bilmeye hakkı olan biri karanlıkta mı kalıyor?
&&Bildiğiniz bir gerçeği söylerken onu size emanet eden kişiyi nasıl korursunuz?&&

[[use]]
%%context:self | Bir arkadaşınızın sırrını bilerek konuşmanın içindesiniz :: "Bunu söylersem kimden duyduğum anlaşılır mı?"%%
%%context:oneonone | Yöneticinize ekipteki bir sorunu iletmeniz gerekiyor, size anlatan adının geçmesini istemiyor :: "Bana anlatanın adını veremem ama kendiniz de görebilirsiniz, geçen ayın kayıtlarına bakın."%%
%%context:social | Biri Birinci Dünya Savaşı'ndaki bir casusluk hikâyesini soruyor :: "Telgrafı çözüyorlar ama söyleyemiyorlar. Gidip Meksika'dan bir kopyasını daha satın alıyorlar."%%

[[pocket]]
@@Doğruyu söylemeden önce, onu size kimin emanet ettiğini hatırlayın.@@
```

- **punchline:** İngilizler Alman telgrafını okudu, okuduklarını saklamak için aynı telgrafı bir de Meksika'dan satın aldı.
- **thirty_sec:** 1917'de İngilizler bir Alman telgrafını çözüyor. Almanya Meksika'ya Amerikan toprağı vadediyor. Hemen gösterseler Almanlar şifreyi değiştirecek, Amerikalılar da kendi hatlarının dinlendiğini anlayacak. Amiral Hall aynı telgrafın Meksika'daki kopyasını satın aldırıyor, onu gösteriyor. Almanlar sızıntıyı Meksika'da arıyor. Amerika nisanda savaşa giriyor, tek sebep bu değil ama telgraf büyük gürültü koparıyor. İngilizler de okumaya devam ediyor.
- **key_contrast:** bilmek, söyleyebilmek

---

## Hikâye 6: Fazla Kolay Bir Tahmin

- **key:** the-code-book-06
- **description:** Marian Rejewski, Enigma'nın içindeki kabloların sırasını ararken herkesin denemeye değmez bulduğu olasılığı dener: A, B, C, D.
- **hook:** İngiliz uzmanlar bunu düşünmüştü. O kadar basitti ki denemediler.
- **one_minute_summary:** 1932'de genç Polonyalı matematikçi Marian Rejewski, Alman ordusunun Enigma şifre makinesini hiç görmeden çözmekle görevlendirildi. Makinenin işleyişini denklemlere döktü, Fransızların bir casustan aldığı belgeler bilinmeyenleri azalttı. Yine de sonuç çıkmıyordu. Tuşlar makinenin içine hangi sırayla bağlanmıştı? Klavye sırası tutmuyordu. Rejewski alfabe sırasını denedi ve ilk çarkın kabloları kâğıtta belirdi. İngilizler aynı olasılığı fazla basit bulup denememişti. 1939'da, savaştan birkaç hafta önce Polonyalılardan öğrendiklerinde şaşırdılar. Rejewski'nin başarısı yalnızca bu tahminden gelmiyordu. Tahmin, ağır bir matematiğin önündeki son engeli kaldırdı.
- **kaynak:** Wikipedia, "Marian Rejewski" https://en.wikipedia.org/wiki/Marian_Rejewski | Wikipedia, "Cryptanalysis of the Enigma" https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma | Wikipedia, "Peter Twinn" https://en.wikipedia.org/wiki/Peter_Twinn | BBC haberinin özeti, History News Network https://www.hnn.us/article/103821 | "Three mathematicians from Poznan" https://michalbrennek.github.io/weather/hpc/history/2026/04/12/Three-mathematicians-from-Poznan.html
- **kitapta:** Rejewski ve Enigma 4. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı). Alfabe sırası tahmininin kitapta geçip geçmediği doğrulanmadı.
- **not:** Rejewski'nin sözü Wikipedia'da aktarılan kendi anlatısından. İngilizlerin olasılığı reddettiği mi yoksa hiç denemediği mi kaynaklara göre değişiyor, "denemeye değer bulmadılar" denildi. Almanların düzen sevgisinden yola çıktığı bir yorum olduğu için dışarıda bırakıldı. Casus belgeleri olmadan çözümün mümkün olup olmadığı tartışmalı.

```
[[open]]
1932 sonbaharı, Varşova. Yirmi yedi yaşındaki matematikçi Marian Rejewski'ye bir Alman şifre makinesi veriliyor. Daha doğrusu makinenin kendisi ortada yok. Elinde onunla yazılmış anlamsız mesajlar, bir de dükkânda satılan eski bir modeli var. Bu görevden iş arkadaşlarına bile söz etmeyecek.

[[story]]
Makinenin adı Enigma'ydı. Daktiloya benziyordu. A tuşuna basınca başka bir harf yanıyor, A'ya bir daha basınca bu kez bambaşka bir harf yanıyordu. İçinde kablolarla örülü çarklar vardı ve her tuşta dönüyorlardı. Kabloların nereden nereye gittiğini bilmeyen, mesajı okuyamazdı.

Rejewski işi matematiğe çevirdi. Makinenin yaptığı her değişikliği bir denkleme yazdı. Bilinmeyenler çok fazlaydı. Aralık ayında Fransız istihbaratı imdadına yetişti. Almanya'daki bir casustan alınan belgeler, iki ayın günlük ayarlarını gösteriyordu.

Denklemler sadeleşti ama yine çözülmedi. Hesapta yanlış bir şey vardı.

Geriye küçük bir ayrıntı kalıyordu. Klavyedeki tuşlar, makinenin içindeki ilk halkaya hangi sırayla bağlıydı? Enigma'nın dükkânda satılan eski modelinde sıra, Alman klavyesindeki gibiydi: Q, W, E, R, T, Z. Rejewski de böyle varsaymıştı. Askerî modelde sıra değiştirildiyse ihtimallerin sonu yoktu.

En basitini denedi. A birinci, B ikinci, C üçüncü.

> Kalemimden, sihirle çıkar gibi, çarkın bağlantılarını gösteren sayılar dökülmeye başladı.

Yıl bitmeden çarkların hepsinin içini biliyordu. Hiç görmediği makinenin kopyası artık yapılabilirdi.

Temmuz 1939'da, savaşın başlamasına haftalar kala, Polonyalılar bildiklerini İngilizlere ve Fransızlara anlattı. İngiltere'nin en tecrübeli şifrecilerinden Dilly Knox da aynı soruya takılmıştı. Yanıtı duyunca şaşırdı, öfkelendiğini yazanlar da var. Ekibinden Peter Twinn sonradan alfabe sırasının fazla bariz göründüğünü, bu yüzden kimsenin denemeye değer bulmadığını anlattı.

##Yanıt, uzmanların fazla kolay bulup geçtiği yerde duruyordu.##

Tahmin tek başına yetmezdi. Arkasında haftalarca süren hesap ve bir casusun belgeleri vardı. Ama o hesap da A, B, C denenene kadar yerinde saymıştı.

[[lessons]]
$$**Bariz olanı elemek için de denemek gerekir.** İngilizler alfabe sırasını düşünmüş, sınamadan geçmişti. Yazıcı çalışmıyorsa fişine bakmak on saniye sürer, o on saniyeyi atlamak bir öğleden sonraya mal olur.$$
$$**Uzmanlık, basit yanıtı küçümsetebilir.** Karşınızdaki makine karmaşıksa her parçasının karmaşık olduğunu sanırsınız. Aylardır uyuyamayan birinin sorunu da akşam altıdaki kahve olabilir.$$
$$**Hesap tutmuyorsa varsayıma bakın.** Rejewski'nin denklemleri doğruydu, başta kabul ettiği klavye sırası yanlıştı. Bütçe her ay şaşıyorsa toplamayı bırakıp "bunu zaten biliyoruz" dediğiniz kalemi kontrol edin.$$
$$**Şanslı tahmin hazırlıklı olana yarar.** A, B, C'yi herkes deneyebilirdi. Sonucu görebilmek için önünde hazır denklemler olması gerekiyordu.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Uğraştığınız bir sorunda "o kadar da basit olamaz" deyip atladığınız ne var?
- Bir aksilikte önce en kolay ihtimale mi bakarsınız, en kötüsüne mi?

**Yargılar ve kör noktalar**
- Kimin önerisini fazla sıradan bulduğunuz için dinlemediniz?
- Bir konuda baştan doğru kabul edip hiç sınamadığınız şey hangisi?

**Sorumluluk ve dönüş**
- Basit bir soruyu sormaya utandığınız için uzattığınız bir iş oldu mu?
&&Bugün takıldığınız sorunun A, B, C'si ne olurdu, onu gerçekten denediniz mi?&&

[[use]]
%%context:self | Bir sorunu günlerdir çözemiyor, gittikçe karmaşık yollar arıyorsunuz :: "Utanılacak kadar basit olan ihtimali denedim mi?"%%
%%context:meeting | Ekip pahalı ve karmaşık bir çözüme doğru gidiyor :: "Belki safça bir soru ama en kolay ihtimali biri kontrol etti mi?"%%
%%context:family | Çocuğunuz matematik sorusunda bir saattir takılı kaldı :: "Gel en başa dönelim, ilk satırı doğru mu yazmışız?"%%

[[pocket]]
@@Denemediğiniz kolay yanıt, elediğiniz yanıt sayılmaz.@@
```

- **punchline:** Rejewski Enigma'nın kablolarını, uzmanların denemeye değmez bulduğu sırayla açtı: A, B, C.
- **thirty_sec:** 1932'de genç matematikçi Marian Rejewski, hiç görmediği Enigma makinesinin içini hesapla bulmaya çalışıyor. Denklemler tutmuyor. Tuşlar içeriye hangi sırayla bağlı, bilmiyor. Klavye sırası olmuyor. En basitini deniyor, A, B, C. Kablolar kâğıtta beliriyor. Yıllar sonra İngilizler öğreniyor. Aynı şey onların da aklına gelmiş, fazla kolay diye denememişler.
- **key_contrast:** akla gelmek, denenmek

---

## Hikâye 7: Yirmi Daktilocu İçin Başbakana

- **key:** the-code-book-07
- **description:** Savaşın en gizli merkezinde iş, birkaç memur eksik diye aksar. Aralarında Alan Turing'in de olduğu dört şifreci, amirlerini atlayıp Churchill'e mektup yazar.
- **hook:** Enigma'yı okuyabiliyorlardı. Yazdıracak daktilocu bulamıyorlardı.
- **one_minute_summary:** Ekim 1941'de İngilizler Alman Enigma mesajlarını okuyabiliyordu ama personel yetmiyordu. Yirmi kadar memur, yirmi kadar da daktilocu eksikti. Aylarca olağan yollardan istediler, sonuç alamadılar. Alan Turing ile üç arkadaşı amirlerini atlayıp Başbakan Churchill'e yazdı. Mektupta kimseyi suçlamadılar, neyin neden geciktiğini ve tam olarak ne istediklerini anlattılar. Mektubu Stuart Milner-Barry trenle Londra'ya götürüp kapıyı çaldı. Churchill ertesi gün istediklerinin hepsinin öncelikle verilmesini emretti. İstihbaratın başındaki Menzies bu çıkışa kızdı. Bir ay içinde ihtiyaçlar hızla karşılanıyordu.
- **kaynak:** İngiltere Ulusal Arşivleri, HW 1/155 https://www.nationalarchives.gov.uk/explore-the-collection/stories/a-dramatic-plea-for-churchills-help/ | Mektubun metni, Virginia Üniversitesi https://www.cs.virginia.edu/evans/paradise/turing/ | Wikipedia, "Action This Day (memo)" https://en.wikipedia.org/wiki/Action_This_Day_(memo) | International Churchill Society https://winstonchurchill.org/publications/finest-hour/finest-hour-195/action-this-dayfour-scientists-who-made-a-difference/
- **kitapta:** evet, 4. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı, bölüm metni okunmadı)
- **not:** Mektubun metni birincil kaynaktan okundu. Mektubu yalnızca Turing'in yazdığı sanılır; dört imza var, Wikipedia'ya göre taslağı Welchman hazırladı. Mektubun savaşı kısalttığı gibi iddialar yazılmadı.

```
[[open]]
21 Ekim 1941. Stuart Milner-Barry, Londra'da Başbakanlığın kapısını çalıyor. Elinde kendisinin ve üç arkadaşının imzaladığı bir mektup var. İçinde yazanları kapıdaki görevliye söyleyemez. Yalnızca çok gizli olduğunu, başbakana elden vermesi gerektiğini söylüyor.

[[story]]
Milner-Barry, Bletchley Park'ta çalışıyordu. Orada Alman ordusunun Enigma makinesiyle şifrelediği mesajlar çözülüyordu. Mektuptaki öteki imzalar Alan Turing, Gordon Welchman ve Hugh Alexander'a aitti.

O günlerde en büyük dertleri memur bulmaktı.

Kart makinelerinin başındaki ekip hem eksik hem yorgundu, gece vardiyasını bırakmıştı. Donanma mesajlarının anahtarı bu yüzden her gün en az on iki saat geç bulunuyordu. Çözüm, deneyimi bile gerekmeyen yirmi kadar memurdu. Orta Doğu'dan gelen mesajların bir bölümü mayıstan beri çözülemeden bekliyordu. Orada da yirmi kadar daktilocu eksikti.

Aylarca olağan yollardan istemişlerdi. Kurum küçük ve gizliydi. Ne işe yaradığını açıkça söyleyemiyor, sırada hep geride kalıyordu.

Churchill eylülde onları ziyaret etmiş, teşekkür etmişti. Dördü, amirlerini atlayıp doğrudan ona yazmaya karar verdi. Mektubu taşımak da Milner-Barry'ye düştü. İçlerinde en kolay gözden çıkarılabilecek kişi olarak o seçilmişti.

Mektup neyin geciktiğini, sebebini ve kaç kişi gerektiğini sıralıyordu. Kimseye kabahat yüklemiyor, onlara destek olan amirlerini açıkça savunuyordu.

> Bu mektubu tamamen kendi inisiyatifimizle yazdık.

Churchill ertesi gün kurmayına bir not gönderdi.

> İstedikleri her şeyi en yüksek öncelikle alsınlar, yapıldığını da bana bildir.

##Aylarca kimseyi kımıldatamayan istek, doğru masaya konunca bir günde yanıt buldu.##

Hepsi bedelsiz olmadı. İstihbarat servisinin başındaki Stewart Menzies, sıra atlandığı için çok kızdı ve Welchman'ı azarladı. Ama kasım ortasında o da başbakana personelin hızla tamamlandığını bildiriyordu. Milner-Barry sonradan, neredeyse o günden başlayarak işlerin yoluna girdiğini söyledi.

Simon Singh'in *The Code Book* kitabında da yer verdiği bu mektup bugün Ulusal Arşivlerde duruyor. Tarihin en ünlü şifrecilerinden bazılarının imzası var altında, istedikleri şeyse yirmi memurla yirmi daktilocu.

[[lessons]]
$$**Büyük iş, küçük bir eksikte takılabilir.** Enigma çözülüyordu, mesajı temize çekecek el yoktu. Harika bir yemek planı da evde tuz olmadığı için yarım kalır.$$
$$**İsteğin sayısı olunca reddetmek zorlaşır.** "Çok yoğunuz" demek yerine kaç kişi, hangi iş ve kaç saat gecikme olduğunu yazdılar. Siz de "bana yardım etmiyorsun" yerine "salı ve perşembe bulaşık senin" diyebilirsiniz.$$
$$**Suçlamadan da şikâyet edilir.** Mektup amirlerini koruyarak sorunu anlattı. Okuyan kişi böylece kimi cezalandıracağını düşünmeden neyi çözeceğine bakabildi.$$
$$**Sıra atlamak son çaredir ve bedeli vardır.** Dördü önce aylarca olağan yolu denedi, sonra da azar işitmeyi göze aldı. İlk hafta genel müdüre yazılan mektup aynı etkiyi yapmaz.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Hangi büyük işiniz, söylemeye çekindiğiniz küçük bir ihtiyaç yüzünden aksıyor?
- Yardım isterken ne istediğinizi sayıyla ve günle söylüyor musunuz?

**Yargılar ve kör noktalar**
- "Kaç kere söyledim" dediğiniz şeyi, karar verebilecek kişiye hiç söylediniz mi?
- Size gelen bir şikâyetin içindeki basit isteği duymadan savunmaya geçtiniz mi?

**Sorumluluk ve dönüş**
- Sizden aylardır küçük bir şey bekleyen biri var mı?
&&Doğru kapıyı çalıp tek bir şey isteyecek olsanız, bugün kimden ne isterdiniz?&&

[[use]]
%%context:self | Aylardır aynı eksikten yakınıyor ama sonuç alamıyorsunuz :: "Bunu gerçekten çözebilecek kişi kim, ona tam olarak ne istediğimi yazdım mı?"%%
%%context:meeting | Ekibinizin işi personel eksikliğinden gecikiyor :: "İki kişi eksiğiz, bu yüzden siparişler her gün yarım gün geç çıkıyor. İki kişi gelirse düzelir."%%
%%context:family | Evdeki işlerin hepsi size kaldı, artık yoruldunuz :: "Kimseyi suçlamıyorum. Çamaşırı bu haftadan itibaren sen alır mısın?"%%

[[pocket]]
@@Doğru kapıya, belli bir istekle gidin.@@
```

- **punchline:** Enigma'yı çözen dört adam Churchill'e yazdı, istedikleri yirmi memurla yirmi daktilocuydu.
- **thirty_sec:** 1941'de Bletchley Park'ta Enigma mesajları çözülüyor ama yazacak daktilocu, çalışacak memur yok. Aylarca istiyorlar, olmuyor. Alan Turing ve üç arkadaşı amirlerini atlayıp Churchill'e yazıyor. Kimseyi suçlamıyorlar, neyin kaç saat geciktiğini ve kaç kişi gerektiğini söylüyorlar. Biri mektubu trenle götürüp kapıyı çalıyor. Churchill ertesi gün hepsini verin diyor. İstihbarat şefi çok kızıyor, ama personel geliyor.
- **key_contrast:** yakınmak, istemek

---

## Hikâye 8: Yasak Dilden Çıkan Kod

- **key:** the-code-book-08
- **description:** Chester Nez çocukken okulda Navajo dilini konuşamıyordu. 1942'de bir subay onu bir odaya kilitleyip o dille savaşın en sağlam kodlarından birini yapmasını ister.
- **hook:** Okulda yasaklanan dilini, savaşta gizli silah olarak istediler.
- **one_minute_summary:** Chester Nez, Navajo çocuklarının gönderildiği devlet okulunda anadilini konuşamıyordu. 1942'de deniz piyadelerine katıldı. Eğitimden sonra bir subay onu ve yirmi sekiz arkadaşını bir odaya aldı, kendi dillerinde bir kod yapmalarını istedi, kapıyı kilitleyip gitti. Gündelik kelimelerle bir alfabe ve askerî sözlük kurdular. Savaş uçağı sinekkuşu, bomba yumurta oldu. Kod savaş boyunca çözülemedi. Eve döndüklerinde ne yaptıklarını anlatmaları yasaktı, gizlilik 1968'de kalktı. Nez'in yaşadığı New Mexico'da yerliler 1948'e kadar oy bile veremiyordu. Yıllar sonra dilinin yaptığı işten gurur duyduğunu söyledi.
- **kaynak:** ABD Gaziler Bakanlığı, Nez'in Kongre Kütüphanesi'ndeki 2003 tarihli sözlü tarih görüşmesi https://news.va.gov/32455/chester-nez-a-native-american-veteran/ | NPR söyleşisi, 2011 https://www.npr.org/transcripts/142849647 | NPR, 2014 https://www.npr.org/2014/06/05/319030285/chester-nez-last-of-navajo-code-talkers-dies-at-93 | American Legion, son söyleşisi https://www.legion.org/information-center/news/magazine/2014/july/last-of-the-code-talkers | CIA, "Navajo Code Talkers" https://cia.gov/stories/story/navajo-code-talkers-and-the-unbreakable-code
- **kitapta:** Navajo kod konuşmacıları 5. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı). Chester Nez'in kitapta geçip geçmediği doğrulanmadı, ayrıntılar kendi söyleşilerinden.
- **not:** Subayın sözü Nez'in 61 yıl sonraki anlatımından, dolgu sözcükleri çıkarılarak çevrildi. Kodu yapma süresi kaynaklara göre değiştiği için yazılmadı. "Navajolar olmasa Iwo Jima alınamazdı" sözü bir subaya atfediliyor, kullanılmadı.

```
[[open]]
1942, Kaliforniya'da bir askerî kamp. Yirmi dokuz Navajo genci büyük bir odada bekliyor. Neden burada olduklarını bilmiyorlar. İçeri bir binbaşı giriyor, kısacık bir şey söylüyor, çıkarken kapıyı arkalarından kilitliyor.

[[story]]
O gençlerden biri Chester Nez'di. Binbaşının sözünü yıllar sonra şöyle anlattı:

> Kendi dilinizde bir kod geliştireceksiniz.

Nez bu dili konuştuğu için cezalandırılabileceği bir okuldan geliyordu. Navajo çocukları devletin yatılı okullarına gönderiliyor, orada yalnızca İngilizce konuşmaları isteniyordu. Nez anadilini, ortalıkta okuldan kimse yokken konuşmaya çalışırdı.

Şimdi aynı devlet, düşmanın anlamayacağı bir dil arıyordu. Navajo'yu dışarıdan bilen çok az kişi vardı, yazısı da yaygın değildi. Yine de dili olduğu gibi kullanmak yetmezdi. Odadakiler bir kat daha eklediler.

İngilizce harflerin her birine Navajo dilinde bir kelime verdiler. A için karınca, B için ayı, C için kedi, çünkü bunların İngilizcesi o harflerle başlıyordu. Bir yer adını harf harf söylemek gerektiğinde telsizden art arda hayvan adları geçiyordu. Dilde karşılığı olmayan silahlara da gündelik adlar buldular. Savaş uçağı sinekkuşu, bomba yumurta oldu. Navajo bilen biri dinlese bile kuşlardan ve yumurtalardan söz edildiğini duyardı.

Guadalcanal adasına çıktıklarında kod hazırdı. Nez gönderdiği ilk mesajı doksan üç yaşında hâlâ ezbere söylüyordu. Sağ kanatta bir düşman makineli tüfeği olduğunu bildiriyordu.

Japonlar kodu savaş boyunca çözemedi.

##Okulda susturulan kelimeler, cephede emir taşıyordu.##

Savaş bitince onlara bu işten kimseye söz etmemeleri söylendi. Ailesi sordu, Nez sustu. Yaşadığı New Mexico'da yerlilerin oy hakkı ancak 1948'de tanındı. Gizlilik 1968'de kalktı. İlk yirmi dokuz kişiye Kongre'nin altın madalyası verildiğinde 2001 yılına gelinmişti, çoğu ölmüştü.

Simon Singh'in *The Code Book* kitabı da Navajo koduna yer verir. Nez için mesele kişiseldi. Doksan yaşında bir radyo söyleşisinde okul yıllarını hatırladı, o dili konuşmamaya çalışmanın ne kadar zor olduğunu anlattı. Savaşta kullandıkları da aynı dildi. Bununla çok gurur duyduğunu söyledi.

[[lessons]]
$$**Bir dili susturan, içindekini de öğrenemez.** Okul o dilde yalnızca bir engel gördü. Bir çocuğun aksanını düzeltmeye çalışırken onun iki dünyayı birden taşıdığını kaçırmak kolaydır.$$
$$**İşe yaramak, saygı görmenin şartı olamaz.** Navajo dili savaştan önce de değerliydi. Birinin kültürüne ancak size faydası dokununca ilgi duyuyorsanız, ona hâlâ tam bakmıyorsunuz.$$
$$**Gurur ile kırgınlık aynı kişide durabilir.** Nez hem ülkesine hizmetiyle övündü hem okulda yaşadığını unutmadı. Sizi inciten bir aileyi de sevebilirsiniz, biri ötekini silmez.$$
$$**Teşekkürün geç kalanı da eksik kalır.** Madalya geldiğinde arkadaşlarının çoğu yoktu. Birinin emeğini fark ettiyseniz, söylemek için tören günü beklemeyin.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Evde konuşup dışarıda sakladığınız bir kelime, şive ya da âdet var mı?
- Büyüklerinizin dilinden sizde ne kaldı, onu en son kiminle konuştunuz?

**Yargılar ve kör noktalar**
- Kimin konuşma biçimine bakıp ne bildiği hakkında karar verdiniz?
- Bir farklılığa, işinize yaradığı gün mü değer vermeye başladınız?

**Sorumluluk ve dönüş**
- Emeğini herkesin bildiği ama kimsenin yüzüne söylemediği biri kim?
&&Size vaktiyle "bırak bunu" denilen hangi parçanız, bugün en çok güvendiğiniz yanınız?&&

[[use]]
%%context:self | Şivenizden ya da geldiğiniz yerden utandığınız bir an :: "Bunu saklamak zorunda değilim. Bende başkasında olmayan bir şey var."%%
%%context:family | Çocuğunuz büyükannesinin dilini konuşmaktan çekiniyor :: "Babaannenle o dilde konuş. O kelimeleri senden başka kimse taşımayacak."%%
%%context:oneonone | Ekipteki sessiz bir arkadaşınızın emeği hep görünmez kalıyor :: "Bunu senin yaptığını biliyorum. Geç kalmadan söylemek istedim, teşekkür ederim."%%

[[pocket]]
@@Bir dilin değeri, ona ihtiyaç duyulan gün başlamaz.@@
```

- **punchline:** Chester Nez'e okulda yasaklanan dil, savaşta Japonların çözemediği kod oldu.
- **thirty_sec:** Chester Nez Navajo, yatılı okulda kendi dilini konuşması yasak. 1942'de orduya katılıyor. Bir binbaşı onu ve yirmi sekiz arkadaşını odaya kilitliyor, kendi dilinizde bir kod yapın diyor. Savaş uçağına sinekkuşu, bombaya yumurta diyorlar. Kod savaş boyunca çözülemiyor. Eve dönünce anlatmaları yasak. Gizlilik 1968'de kalkıyor, madalya 2001'de geliyor. O gün çoğu hayatta değil.
- **key_contrast:** susturulmak, yardıma çağrılmak

---

## Hikâye 9: Sigara Kartonunda 180 Bin Kart

- **key:** the-code-book-09
- **description:** Alice Kober, hangi dilde olduğu bilinmeyen bir yazının işaretlerini akşamları yemek masasında karşılaştırır. Tahmin yürütmeyi reddeder, kurduğu tabloyu başkası tamamlar.
- **hook:** Yazıyı okuyamadı. Okunmasını sağlayan tabloyu kurdu.
- **one_minute_summary:** Girit'te bulunan Linear B tabletlerini kimse okuyamıyordu, dili de bilinmiyordu. New York'ta öğretmenlik yapan Alice Kober akşamları işaretleri inceledi. Savaşta kâğıt azdı. Eski tebrik kartlarını, sınav defterlerini kesip 180 bin kadar kart hazırladı, sigara kartonlarına dizdi. Başkaları dili tahmin ederken o tahmini reddetti. Aynı başlayıp farklı biten kelimeler buldu ve sesini bilmediği işaretlerin hangilerinin ortak ses taşıdığını gösterdi. 1950'de, kırk üç yaşında öldü. İki yıl sonra mimar Michael Ventris onun yolunu genişleterek yazıyı çözdü. Dil eski Yunancaydı.
- **kaynak:** Wikipedia, "Alice Kober" https://en.wikipedia.org/wiki/Alice_Kober | Teksas Üniversitesi PASP arşivi https://sites.utexas.edu/scripts/about-pasp/pasp-archives-and-finding-aids/ | Palaima ve Trombley, Austin American-Statesman, 2003 https://sites.utexas.edu/tpalaima/wp-content/uploads/sites/2718/2021/05/20031027-TGPwST-Archivesreviveinterestinforgottenlife-o.pdf | The World, Margalit Fox söyleşisi https://www.theworld.org/stories/2013/08/15/how-american-linguist-helped-unlock-secrets-linear-b
- **kitapta:** evet, 5. bölümde (Alberta Üniversitesi'nin kitap için hazırladığı ders notlarından doğrulandı, bölüm metni okunmadı). Eski yazılarla şifreler arasındaki benzetme önsözden, metinden okundu
- **not:** Kart sayısı kaynaklara göre 180 bin ile 186 bin arasında. Ölüm nedeni kayıtlarda yok, kanser olduğu aile rivayeti ve arşivcilerin yorumu; yazılmadı. "Kitap" örneği Türkçe okur için uyduruldu, Kober'e ait değil. Kober yaşasaydı yazıyı çözerdi iddiası dışarıda bırakıldı.

```
[[open]]
Brooklyn'de bir yemek masası, 1940'lar. Alice Kober öğrencilerinin kâğıtlarını okumayı bitirmiş, eline makası almış. Eski bir tebrik kartını küçük dikdörtgenlere bölüyor. Yanında, içi böyle kâğıtlarla dolu sigara kartonları var.

[[story]]
Kober kartlara Linear B denen yazının işaretlerini döküyordu. Bu yazı Girit'te, üç bin yıldan eski kil tabletlerde bulunmuştu. Ne dediği bilinmiyordu, hangi dilde olduğu da.

Çoğu araştırmacı işe dili tahmin ederek başlıyordu. Biri bir dil öneriyor, işaretleri ona uydurmaya çalışıyordu. Kober bunu reddetti. Hiçbir işarete ses yakıştırmayacak, yalnızca tabletlerin gösterdiğine bakacaktı. Hangi işaret nerede geçiyor, yanında kim var, kelimenin başında mı sonunda mı?

Gündüzleri Brooklyn College'da tam gün ders veriyordu. Savaş yüzünden kâğıt zor bulunuyordu. Zarfları, sınav defterlerinin kapaklarını, kütüphanenin ödünç fişlerini kesti. Kartların sayısı 180 bini buldu.

Sonra bir düzen gördü. Bazı kelimeler aynı işaretlerle başlıyor, farklı işaretlerle bitiyordu.

Türkçeyle deneyelim. Her hecenin tek işaretle yazıldığını düşünün. "Kitaba" kelimesinin son işareti BA, "kitabı" kelimesininki BI olsun. İki ayrı işaret. Ama ikisi de aynı kökün sonunda duruyor, demek ki aynı sessiz harfle başlıyor olmalılar. Bunu söylemek için o harfin b olduğunu bilmeniz gerekmez.

##Kober, seslerini bilmediği işaretlerin akrabalığını gösterdi.##

Bu ilişkileri 1948'de on işaretlik küçük bir tabloya döktü. Hangileri aynı sessizi, hangileri aynı sesliyi paylaşıyor, tabloda görünüyordu. Seslerin yeri boştu.

Boşlukları dolduramadı. 1949'da hastalandı, ertesi yıl kırk üç yaşında öldü. Son yıllarında kendi araştırmasını kenara koymuş, yaşlı bir meslektaşının tabletleri yayımlamasına yardım ediyordu.

1952'de mimar Michael Ventris, aynı yöntemle büyüttüğü tabloya bazı Girit şehirlerinin adını yerleştirmeyi denedi. Sesler yerine oturdu. Dil, kendisinin de beklemediği biçimde eski Yunancaydı. Çalışma arkadaşı John Chadwick, Ventris'ten önceki en değerli katkının Kober'den geldiğini yazdı.

Simon Singh, Kober'e de yer verdiği *The Code Book* kitabında eski yazıları çözmeyi şifre kırmaya benzetir. Arada bir fark vardır. O tabletleri yazan kimse bir şey saklamıyordu.

[[lessons]]
$$**"Henüz bilmiyorum" da bir yöntemdir.** Kober tahmin yürütmeyi zayıflık saydı ve bilmediğini boş bıraktı. Bir arkadaşınızın neden sustuğunu bilmiyorsanız, hikâye uydurmadan o boşluğu taşıyabilirsiniz.$$
$$**Anlamı bilmeden de ilişki görülebilir.** Seslerini bilmediği işaretlerin akrabalığını buldu. Bir gerginliğin sebebini bilmeseniz de hep aynı misafirden sonra çıktığını fark edebilirsiniz.$$
$$**Temeli atan, evi göremeyebilir.** Tablo Kober'indi, okunan ilk kelimeler Ventris'in. Yıllar önce yazdığınız düzgün bir kılavuz, hiç tanımadığınız birinin ilk iş gününü kurtarıyor olabilir.$$
$$**Koşullar darsa iş küçük parçaya bölünür.** Kâğıt yoktu, zarf vardı. Boş bir haftayı bekleyen tez ilerlemez, her akşam yazılan bir paragraf ilerler.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Ders saatlerinden, mesaiden arta kalan vakitte sabırla biriktirdiğiniz bir şey var mı?
- Elinizde ne olmadığı için başlamadığınız işe, elinizdekiyle başlayabilir misiniz?

**Yargılar ve kör noktalar**
- Kimin davranışındaki boşluğu kendi tahmininizle doldurdunuz?
- Bugün rahatça kullandığınız hangi bilginin arkasında adını bilmediğiniz biri var?

**Sorumluluk ve dönüş**
- Üzerine kendi işinizi kurduğunuz kişiye bunu hiç söylediniz mi?
&&Sonucunu göremeyeceğinizi bilseniz, yine de her akşam masasına oturacağınız iş hangisi olurdu?&&

[[use]]
%%context:self | Bir konuda acele bir sonuca varmak üzeresiniz :: "Buraya şimdilik boşluk bırakıyorum. Gördüğümü yazayım, tahminimi değil."%%
%%context:meeting | Bir proje bitti, alkış son halkadaki kişiye gidiyor :: "Bu tablonun ilk hâlini iki yıl önce Selma kurmuştu, onu da analım."%%
%%context:social | Sofrada unutulmuş bir bilim insanından söz açıldı :: "180 bin kartı elle kesip sigara kartonuna dizmiş. Yazıyı başkası çözmüş ama onun tablosuyla."%%

[[pocket]]
@@Bilmediğiniz yere tahmin yazmayın, boşluk bırakın.@@
```

- **punchline:** Alice Kober okuyamadığı yazının tablosunu 180 bin kartla kurdu, iki yıl sonra başkası o yoldan okudu.
- **thirty_sec:** Girit'te bulunan bir yazıyı kimse okuyamıyor. New York'ta öğretmen Alice Kober akşamları işaretleri karşılaştırıyor. Kâğıt yok, eski zarfları, tebrik kartlarını kesiyor. 180 bin kart yapıp sigara kartonlarına diziyor. Tahmin yürütmüyor. Seslerini bilmediği işaretlerin hangilerinin akraba olduğunu buluyor. Kırk üç yaşında ölüyor. İki yıl sonra Michael Ventris aynı yöntemi genişletip yazıyı çözüyor. Dil eski Yunanca çıkıyor.
- **key_contrast:** tahmin etmek, boşluk bırakmak

---

## Hikâye 10: Güzel Bir Bilmece

- **key:** the-code-book-10
- **description:** Yeni işe giren genç matematikçi Clifford Cocks'a yıllardır çözülemeyen bir bilmece anlatılır. O akşam evde düşünür, sabaha internet güvenliğinin temelindeki fikri bulmuştur.
- **hook:** Kurumun yıllardır çözemediği soruyu yeni gelene bilmece diye anlattılar.
- **one_minute_summary:** İki kişinin önceden anahtar paylaşmadan gizlice yazışması imkânsız sayılıyordu. İngiliz istihbaratından James Ellis 1969'da bir yol hayal etti. Alıcı herkese açık asma kilitler dağıtır, anahtarı kendinde tutar. Bunun matematiğini kimse bulamadı. 1973'te kurumda yeni işe giren Clifford Cocks'a soru anlatıldı. Cocks o akşam evde, iki büyük asal sayıyı çarpmanın kolay, çarpımdan geri dönmenin çok zor olduğunu düşündü. Kilit buydu. Ondan önce kaç kişinin uğraştığını pek bilmiyordu. Buluş gizli kaldı, birkaç yıl sonra Amerika'da yeniden bulundu ve ünlendi. Cocks'un payı 1997'de açıklandı, Ellis bundan bir ay önce ölmüştü.
- **kaynak:** Chalkdust, "In conversation with Clifford Cocks" https://chalkdustmagazine.com/interviews/clifford-cocks/ | Simon Singh, "Unsung Heroes of Cryptography" https://simonsingh.net/media/articles/maths-and-science/unsung-heroes-of-cryptography | GCHQ, "James Ellis" https://www.gchq.gov.uk/person/james-ellis | Wikipedia, "Clifford Cocks" https://en.wikipedia.org/wiki/Clifford_Cocks
- **kitapta:** evet, 6. bölümde; Singh önsözde bu araştırmacılarla görüştüğünü yazıyor (önsöz okundu, bölüm Alberta Üniversitesi'nin ders notlarından doğrulandı)
- **not:** Cocks yaşıyor, sözleri kendi söyleşisinden. Süre için kaynaklar farklı (Singh "bir saatten az", Chalkdust "bir gecede"), "o akşam" denildi. Singh Ellis'in fikrini 1969'a, NSA 1970'e tarihliyor. GCHQ yöntemi o yıllarda pahalı olduğu için kullanmadı. Buluşu açıklamayı geciktiren Spycatcher olayı dışarıda bırakıldı.

```
[[open]]
1973, İngiltere. Clifford Cocks istihbarat kurumu GCHQ'da işe başlayalı birkaç hafta olmuş. Bir öğleden sonra ona yol gösteren meslektaşı, kimsenin pek yol alamadığı güzel bir bilmece olduğunu söyleyip kurumdaki eski bir soruyu anlatıyor.

[[story]]
Soru şuydu. Hiç tanışmamış iki kişi, herkesin dinlediği bir hatta nasıl gizlice yazışır?

O güne kadar tek yol önceden anahtar paylaşmaktı. Bankalar kilitli çantalarla kurye yolluyor, devletler anahtarları ton ton taşıyordu. Şifre ne kadar iyi olursa olsun, anahtarı birinin elden götürmesi gerekiyordu.

Kurumun parlak ve biraz tuhaf araştırmacısı James Ellis 1969'da işi tersine çevirmişti. Simon Singh bunu asma kilitle anlatır. Diyelim size mektup gelsin istiyorsunuz. Bir sürü asma kilit yaptırıp açık hâlde her postaneye bırakıyorsunuz. Yazan kişi mektubunu kutuya koyup sizin kilidinizi kapatıyor. Kilidi herkes kapatabilir. Açacak tek anahtar sizde ve evinizden hiç çıkmadı.

Fikir güzeldi ama kilidin matematikte bir karşılığı gerekiyordu. Kolayca kapanan, anahtarsız açılmayan bir işlem. Kurumda uğraşanlar bulamadı, bazıları fikri çılgınca buldu.

Cocks o akşam evde soruyu kafasında çevirdi. Üniversitede sayılar kuramı çalışmıştı. 101 ile 113'ü çarpmak kolaydır, 11.413 çıkar. Peki size yalnızca 11.413 verilse, hangi iki sayıdan geldiğini bulmak ne kadar sürer? Sayılar yüzlerce basamaklı olursa ömür yetmez.

##Çarpmak kilidi kapatıyordu, geri dönmek için anahtar gerekiyordu.##

Yıllar sonra bunu nasıl başardığını soranlara alçakgönüllü bir yanıt verdi. Doğru zamanda doğru yerdeydi, soru ona doğru biçimde anlatılmıştı. Bir de şu vardı:

> Geçmişte kaç kişinin bununla uğraşıp bir yere varamadığını pek fark etmemiştim.

Buluş gizli damgası yedi. Birkaç yıl sonra Amerika'da üç araştırmacı aynı yöntemi kendi başlarına bulup yayımladı. Bugün RSA diye onların baş harfleriyle anılan yöntem, internetteki güvenliğin temel taşlarından oldu. Cocks haberi, öğle arasında okuduğu bir bilim dergisinden aldı.

GCHQ gerçeği Aralık 1997'de açıkladı. Singh *The Code Book* kitabını yazarken bu ekipten iki kişiyle görüşebildi. Ellis ise açıklamadan bir ay önce ölmüştü.

[[lessons]]
$$**Taze göz, eski yenilgileri taşımaz.** Cocks kaç kişinin uğraşıp vazgeçtiğini pek bilmiyordu. Yeni gelene bir işi anlatırken "bunu denedik, olmuyor" cümlesini sona saklamak işe yarayabilir.$$
$$**İyi sorulmuş soru, yolun yarısıdır.** Ona karmaşık bir gizlilik sorunu yerine, kolay yapılıp zor geri alınan bir işlem aradıklarını anlattılar. Doktora "kötüyüm" demekle "merdivende sol dizim ağrıyor" demek arasında da böyle bir fark var.$$
$$**Tıkanan işi ters çevirin.** Herkes anahtarı güvenle taşımanın yolunu ararken Ellis anahtarı evde bıraktı. Çocuğa ödevini yaptıramıyorsanız, bir akşam da o size dersi anlatsın.$$
$$**Emeğin karşılığı alkışla ölçülmeyebilir.** Cocks yirmi dört yıl sustu, işine devam etti. Kimsenin bilmediği iyi bir iş, yapılmamış sayılmaz.$$

[[reflect]]
**Günlük hayat ve alışkanlıklar**
- Hangi sorununuzu, geçmişini hiç bilmeyen birine baştan anlatmayı denediniz?
- Sorunlarınızı anlatırken çözülecek kısmı mı söylüyorsunuz, yorgunluğunuzu mu?

**Yargılar ve kör noktalar**
- Yeni gelen birinin sorusunu "o iş öyle değil" diye kaç kez kestiniz?
- Neyin imkânsız olduğunu kimden duydunuz, o kişi gerçekten denemiş miydi?

**Sorumluluk ve dönüş**
- Fikri size ait olmayan bir başarıda, ilk düşünenin adını andınız mı?
&&Daha önce kimlerin başaramadığını bilmeseydiniz, bu akşam hangi soruya otururdunuz?&&

[[use]]
%%context:self | "Benden iyileri yapamamış" diye bir işten vazgeçmek üzeresiniz :: "Kimin yapamadığını bir akşamlığına unutayım, soruya baştan bakayım."%%
%%context:oneonone | Ekibe yeni katılan birine çözülemeyen bir işi veriyorsunuz :: "Sana denediklerimizi sonra anlatırım. Önce sen bak, aklına ne geliyor?"%%
%%context:meeting | Toplantı hep aynı çıkmazda dönüyor :: "Tersinden bakalım. Bunu biz değil de karşı taraf yapsa ne olurdu?"%%

[[pocket]]
@@Yeni gelene önce soruyu verin, yenilgileri sonra anlatın.@@
```

- **punchline:** Cocks'a kurumun çözemediği soruyu güzel bir bilmece diye anlattılar, o akşam evde çözdü.
- **thirty_sec:** İki kişi önceden anahtar paylaşmadan nasıl gizli yazışır? James Ellis bir fikir buluyor, sen açık asma kilitlerini herkese dağıt, anahtar sende kalsın. Matematiğini yıllarca kimse bulamıyor. 1973'te yeni işe giren Clifford Cocks'a anlatıyorlar, o akşam evde çözüyor. İki büyük sayıyı çarpmak kolay, geri dönmek çok zor. Buluş gizli kalıyor, Amerikalılar yeniden bulup ünleniyor. Cocks'un adı 1997'de açıklanıyor.
- **key_contrast:** taze göz, eski yenilgi

---
