# Hikâye yazım hattı: inceleme raporu

Tarih: 2026-12-25. Kapsam: `hikaye-moderator`, `hikaye-brief`, `hikaye-yaz`, `hikaye-denetle`, `hikaye-yayin` skill'leri ve referans dosyaları, `scripts/p1/` altındaki denetim ve yayın script'leri, uygulamanın okuma ekranı, bu turda yazılan 40 hikâye dosyası, komşu hatlar (`hikaye-pipeline`, `hikaye-loop`, `vaka-p1-donusum`) ve ilgili belgeler. Bu oturumdaki dört düzeltme turun ve verdiğin örnekler ölçüt alındı.

## Özet

Son bölümleri iki turda reddetmenin asıl nedeni yazar promptu değil, hattın kuruluşu. Dersin, soruların ve cep cümlesinin içeriğine İngilizce brief karar veriyor, sen ise Türkçe metni okuyorsun. İlk gördüğün an, 10 hikâyenin 4 dilde yazılıp bittiği an. Script'ler senin reddettiğin hiçbir şeyi ölçmüyor.

İkinci büyük bulgu uygulamayla ilgili. Yeni biçimdeki üç soru katmanı, cep cümlesi ve iki sohbet kartı okuma ekranında hiç çizilmiyor. Okur yalnızca son soruyu ve bir kartı görüyor. Sen metni her şeyi gösteren HTML sayfasında onayladın, uygulamada değil.

Üçüncüsü: yeni biçim şu an yayımlanamıyor. Yayın script'i beş ders kartlı dosyayı reddediyor.

Diğer 9 hikâyeye ve üç dile geçmeden önce aşağıdaki kararların verilmesi gerekiyor. Yoksa 39 dosya yine boşa yazılır.

## Benim bu oturumdaki hatalarım

1. **"Uygulama bu biçimi zaten gösterebiliyor" dedim, yanlıştı.** Ayrıştırıcı metni çözüyor, ama okuma ekranı son kartı `StoryEnding` ile çiziyor ve bu bileşen yalnızca `&&` sorusunu ve `self` kartını alıyor (`src/components/story/CardReader.js:57-60, 185`, `StoryEnding.js:30-35`). Platon'un Türkçesinde 618 kelimenin yaklaşık 147'si ekranda görünmüyor: üç katman başlığı, yedi sorudan altısı, iki sohbet kartı ve "Cebinize koyun" cümlesi. Aynı yanlış cümleyi `scripts/p1/lang-config.mjs:148` içine yorum olarak da yazdım.
2. **Yeni biçim yayımlanamıyor.** `apply-writer.mjs:70` doğrulayıcıyı brief'siz çağırıyor. Brief olmadan beş kart "bilinmeyen biçim" sayılıyor ve dosya atlanıyor. Daha kötüsü: `hikaye-yayin` önce `add-story.mjs` ile DB'ye boş hikâye satırı açıyor, hata ondan sonra görünüyor.
3. **Onayladığın Platon metninde brief'te olmayan iki ayrıntı var.** Birinci kartta "çünkü duvardan başka bir şey bilmiyorlar" bir neden ekliyor, brief ise bunun Platon'un sözü olmadığını söylüyor. Dördüncü kartta "eski arkadaşları gülüyor" diyor, brief'te ne arkadaş var ne gülme. Ders kartları olguyu ikinci kez anlatıyor ve bu ikinci anlatımı hiçbir şey denetlemiyor.
4. **"3 dakika" kararını bir gün sonra sessizce bozdum.** 24 Aralık notu en uzun dilin 700 kelimenin altında kalmasını istiyordu. Yeni üst sınırlar 720–950 kelime, yani uygulama 4–5 dakika gösterecek.
5. **Kuralları dört kez, pilot onayı almadan değiştirdim.** Script'leri ve testleri senin ilk okumandan önce dondurdum. Test şu an senin reddettiğin kartı (iddia artı açıklama, okura hitap yok) doğru sayıyor.

## Senin kararını bekleyenler

| # | Karar | Seçenekler | Önerim |
|---|---|---|---|
| 1 | Üç soru katmanı uygulamada görünsün mü? | (a) Okuma ekranına bir "sorular" kartı eklenir. (b) İçerikte tek soru kalır, katmanlar başka bir ekrana ya da "daha fazla soru" sayfasına gider. | (a). Senin örneğin bunu istiyor. Uygulama değişmeden başka hikâye yazılmamalı. |
| 2 | Sohbet kartlarının (`[[use]]`) işi ne? | (a) Başkasına söylenecek cümle (sohbet ekranı bunu bekliyor). (b) Okurun kendine sorusu (şimdiki hâl). (c) Yalnızca tek `self` kartı kalır. | Sorular artık `[[reflect]]` içinde. Kartlar ya (a)'ya döner ya (c) olur. Şimdiki hâl dördüncü bir soru katmanı. |
| 3 | Son bölümleri kim yazar? | (a) Önce Türkçe yazılır, sen onaylarsın, sonra diğer diller o içerikten yazılır. (b) Brief İngilizce cümleleri verir, dört dil çevirir (şimdiki hâl). | (a). |
| 4 | Yeni ölçütün kapsamı | (a) Yalnızca yeni hikâyeler. (b) Bu tur ve bekleyen 2411–2415. (c) Katalogun tamamı. | Önce (b). Katalogda 1120 tek dersli, 197 üç dersli hikâye var, yeni biçimde sıfır. |
| 5 | Okuma süresi | (a) Süre yalnızca ekranda çizilen bölümlerden hesaplanır. (b) 4–5 dakika kabul edilir. (c) Ders ve soru sayısı azaltılır. | (a). Senin istediğin beş ders ve yedi soru kalır. |
| 6 | Gerçek kişilerin hikâyelerinde aynalama | Anne Frank gibi hikâyelerde okur olayın içine konmaz, yalnızca kişinin yaptığı hareketin okurdaki karşılığı sorulur. | Kabul edersen kural olarak yazılır. Şu anki kural "Gizli bölmede siz olsaydınız" sorusunu üretir. |
| 7 | Vaka hikâyeleri aynı ölçüte geçsin mi? | Evet ya da hayır. | Sen karar ver. `vaka-p1-donusum` hâlâ "ilke + gündelik örnek" öğretiyor. |
| 8 | Ana ekrandaki "Bugün hayatına taşı" bloğu | Bu hattın hikâyelerinde hiç görünmüyor, çünkü `variants.question` kural gereği boş. Günlük hayat katmanından bir soru oraya yazılabilir. | Yazılsın. |
| 9 | Türkçe metinde kitap adı | Türkçe hikâyeler *The Republic*, *A Brief History of Time* diyor. Brief'e dil başına yayımlanmış ad eklenebilir. | Eklensin: *Devlet*, *Zamanın Kısa Tarihi*. |
| 10 | Bellekteki "genel ders örnekleri serbest" kuralı | Bu kural, reddettiğin eşya benzetmeli dersi koruyor. | Güncelleyeyim: okurun hayatından adsız bir iç hareket serbest, yalnızca benzeyen eşya sahnesi kusur. |

## Neden dört tur sürdü

1. **Onay kapısı yok.** Brief ile 40 dosya arasındaki tek kapı biçim denetimi. Son bölüm fikirlerini ilk kez her şey yazıldıktan sonra gördün. Pilot sırası da `en` ile başlıyor, sen ise Türkçe okuyorsun (`hikaye-moderator/SKILL.md:106-110, 157`, `references/kuyruk-turu.md:4`).
2. **İçerik brief'te, üslup yazarda.** `hikaye-yaz` yalnızca brief'teki fikri cümleye döküyor. Bu yüzden "hangi dosyayı iyileştireyim" sorusunun dürüst cevabı iki dosya: `hikaye-brief/SKILL.md` ve `hikaye-yaz/SKILL.md`. Yalnızca birini düzenlemek sonucu değiştirmez.
3. **Senin sözlerin hiçbir dosyada durmuyor.** Yapıştırdığın prompt, Platon örneğin, cep ve vurucu cümlen repoda yok. Skill'lerde bunların İngilizce yeniden anlatımı var, üç ayrı dosyada. Her düzeltmen üç yere İngilizceye çevrilerek işlendi.
4. **Script'ler reddettiğin şeyi ölçmüyor.** İlk tur bütün denetimlerden geçmişti. Aynalama, evet/hayır sorusu, katman başlıkları, olay cümlesi olan cep cümlesi: hiçbiri denetlenmiyor.
5. **Eski kurallar referans dosyalarında yaşıyor.** Yazarın okumak zorunda olduğu sekiz kategori dosyası hâlâ "pencere önündeki saksı", "misafir gelmeden çöken kek" gibi eşya sahnelerini ders örneği olarak veriyor. Bu, ilk reddettiğin şeyin kaynağı.

## Bulgular

### 1. Uygulama uyumu

- **Katmanlar, cep cümlesi ve iki kart çizilmiyor.** Yukarıda anlatıldı. Karar 1'e bağlı.
- **Paragraf içindeki `##vurgu##` uygulamada ham `##` olarak görünüyor.** Ayrıştırıcı işareti yalnızca satır başında tanıyor (`src/utils/storyMarkup.js:192-196, 225`). Platon dosyasında bunu kendim de çalıştırıp doğruladım: vurgu bölümü sıfır, düz metinde `##` kalıyor. Bu turdaki 10 Türkçe dosyanın 7'si böyle. Yayındaki katalogda da aynı durum var: Türkçede 114, dört dilde yaklaşık 508 satır. Bu, bu turdan bağımsız, yayındaki bir hata.
- **Sohbet ekranı kartı "söylenecek cümle" diye sunuyor.** Kartı tırnak içinde, konuşma süresi, Kopyala düğmesi ve ses provasıyla gösteriyor (`UseInConversationScreen.js:80-88, 596-604`). Skill ise aynı paragrafta "söylenecek cümle yazma" diyor. Platon'un "Sosyal" kartı, okurun arkadaşlarına söyleyeceği bir cümle gibi görünecek.
- **Cep ve vurucu cümle senin okuduğun yerde değil.** Cep cümlesi okuma ekranında yok, yalnızca paylaşım kartında ve Gündem sayfasında. Vurucu cümle sohbet ekranına hiç ulaşmıyor, yalnızca ana ekranda hikâye bitince alt yazı olarak çıkıyor. `mv_punchline: 'Vurucu Cümle'` etiketi i18n'de var ama hiçbir ekran kullanmıyor.
- **Beş ders üç sayfaya bölünüyor, üçü de aynı başlıkla ve numarasız.** Son sayfada tek kısa ders kalıyor. "Bu çıkarımı sakla" düğmesi yalnızca birinci dersin altında ve okurun görmediği cep cümlesini kaydediyor. Paylaşım kartı yalnızca birinci dersin başlığını alıyor.
- **"İlk adımın" başlığı altında adım değil, ikinci bir soru var.** Uygulamanın sabit metinleri "sen" diyor ("Şimdi sana dönelim", "İlk adımın"), hikâye metni "siz". Aynı kartta ikisi karışıyor.
- **Web hikâye sayfası birinci dersi hikâyenin üstünde gösteriyor.** Aynalama kuralıyla birinci kart artık hikâyedeki bir anla açılıyor. Hikâyeyi okumamış ziyaretçi tanımadığı kişileri görüyor, anekdotta sonuç ele veriliyor.
- **Önizleme sayfası uygulama değil.** `staging/p1-okuma.html` her bölümü gösteriyor. Uygulamanın kendi ayrıştırıcısını yazar çıktısında çalıştıran hiçbir denetim yok. Yukarıdaki iki hata bütün denetimlerden ve iki okumandan geçti.

### 2. `hikaye-yaz/SKILL.md`: düzenleyeceğin dosya

Satır numaraları dosyanın şu anki hâline göre.

- **Bölümlerin ne işe yaradığı yazmıyor.** Dosya yasak yığıyor, amacı söylemiyor. Senin niyetin ("okuyucuyu hikâyenin içine çek, kendi hayatından bir soru cevap bulsun") yalnızca mekanik kural olarak var. §5'ten önce 5–8 satırlık bir blok eksik: okur kim, her parça uygulamada nerede görünüyor, niyet ne. Bu blok karar 1'den sonra yazılmalı.
- **Bütün örnekler Platon.** Satır 197-198, 212-218, 240-241, 256-261, 274-277, 313-314. Katman tanımları da mağaranın olay örgüsüne daraltılmış ("çerçeveyi bozan", "geri taşımak"). Başka tek biçim gösterilmediği için diğer hikâyeler gölge, ışık, yokuş kalıbını taklit eder. Senin katman tanımların daha geneldi: çevre baskısı, bedel. Her kural önce soyut yazılmalı, sonra iki farklı türden örnek gelmeli: Platon ve senin onayladığın bir anekdot.
- **Örnekler İngilizce geri çeviri.** Sen cep ve vurucu cümleyi Türkçe verdin. Türkçe yazar ritmi İngilizce cümleden öğreniyor. Senin cümlelerin aynen duracağı bir `references/ton-tr.md` gerekiyor.
- **Üslup yasakları senin onayladığın cümleleri yasaklıyor.** Satır 291-293 "X değil, Y" yapısını bir kereyle sınırlıyor, senin cep cümlen bunu kullanıyor. Satır 303-304 "insanların her zaman yaptığı şey hakkında iddia" yasaklıyor, cep cümlen "insanın en eski refleksidir" diyor. §7 açıkça `[[open]]` ve `[[story]]` ile sınırlanmalı. Ders iddiası, cep ve vurucu cümle karşıtlığın ve özdeyişin istendiği yerler.
- **Kural ile kendi örneği çelişiyor.** Satır 242-243 "cevap görüş değil, anıdır" diyor, altındaki üç örnek soru ise varsayım ("Zinciriniz bugün çözülse…"). Satır 190 ve 205 "herkesin bildiği ahlak dersi olmaz" diyor, iyi örnek "Gerçek ilk anda acıtır." Doğrusu: cevap okurun kendi hayatından belirli bir şeydir, bir anı ya da bedeli olan somut bir seçim.
- **"No echo" kuralı uygulanamaz.** Satır 250-251 ve 279-282. Ders de soru da aynı anı aynalayınca soru dersi tekrar ediyor. Onayladığın metinde ikinci kart ile bir soru aynı şeyi soruyor. Yerine iş bölümü yazılmalı: kart hareketi adlandırır, soru kartın adlandırmadığı örneği ister (kim, hangi cümle, neye mal oldu).
- **"Mirror" iki zıt şeyin adı.** Satır 145'te hikâye içinde okura hitap etmeyen bir an, 191-193'te okura hitap eden cümle. Birinin adı değişmeli.
- **"May ya da sometimes ile yer bırak" kuralı (satır 200) Türkçede tek kalıp üretiyor.** Platon'un beş kartından üçü "olabilirsiniz" ile, biri "gelebilir" ile bitiyor. Türkçe fiil sonda olduğu için on hikâyede elli kart aynı ekle biter. Yumuşatma çeşitlenmeli: belki, bazen, düz cümle.
- **Kartların sayısına kim karar veriyor belli değil.** Satır 185 "brief'teki her kayıt için bir kart" diyor, 202-203 "ikisi aynı başlığı taşıyabiliyorsa birleştir". Birleştirirse sayı brief'le tutmaz. Tek örnek beş kartlı olduğu için her brief beşe gidecek. Karar brief'e taşınmalı: üçle başla, dördüncüyü yalnızca farklı bir cevap getiriyorsa ekle.
- **Olgu sınırı yazmıyor.** Kartın hikâyeyi anan cümlesi brief'teki olguya neden, kişi ya da duygu ekleyemez. İddia ve okur yarısı yorumdur. Bu ayrım dosyada yok, hatam 3 bundan çıktı.
- **Eski biçimden kalıntılar.** Giriş "try one idea" diyor (satır 13-14). Satır 100 "kendi örneğin yalnızca derste, soruda ve kartta yaşar" diyor, 199-200 "uydurma sahne yazma". `references/ornek-<LANG>.md` okunması isteniyor, böyle bir dosya yok.
- **Cep cümlesi sınırı senin cümlenle aynı.** Üst sınır her dilde 20 kelime ve hata sayılıyor. Senin cep cümlen tam 20 kelime. Aynı iki yarımlı cümle İspanyolcada yaklaşık 25 kelime tutar ve reddedilir. Vurucu cümlenin hiç sınırı yok.
- **Model satırı gerçeği yansıtmıyor.** Dosya `claude-opus-5-5` ve Türkçe için `claude-sonnet-5-5` diyor. Bu oturumda alt ajanlara satırı yok saymaları söylendi. Senin okuduğun dil kâğıt üstünde alt kademede. Hangi modelin 40 dosyayı yazdığı kayıtlı değil.

Referans dosyaları:

- Sekiz `kat-*.md` dosyasındaki "Lesson example field" satırı silinmeli. `kat-iletisim.md:19` "kartlar söylenecek cümledir" diyor, `kat-gelisim-verimlilik.md:27` "ilk adım bu hafta denenecek kadar küçük olsun" diyor. İkisi de şimdiki kuralla çelişiyor.
- Her kategori dosyasının yarısından fazlası brief ajanı için yazılmış (açılış hamleleri, orta kanca türü). "Brief için" ve "Yazar için" diye ayrılmalı.
- `tur-kavram.md:22-23` ve `tur-anekdot.md:20` tek dersi anlatıyor. Birkaç kart için yeniden yazılmalı. Anekdotta her kart başka bir eyleme, kavramda mekanizmanın başka bir adımına dayanmalı.

### 3. Brief ve akış

- **`validate-brief.mjs` yeni şemayı bilmiyor.** Yalnızca `lessons[0]` alanına bakıyor. Tek dersli, sorusuz dokuz eski brief "OK" alıyor. O brief'lerle yazım başlarsa dört yazar eksik dersleri ve bütün soruları kendi başına uyduracak.
- **Eski kurallarla yazılmış 39 dosya "geçti" görünüyor.** Tek kartlı dosya hâlâ `p1v2, strict` diye geçiyor. Defterde Platon'un dört dili de aynı `gecti-strict` etiketini taşıyor, oysa üçü eski biçimde. Biri "DB'ye yaz 304-06" derse reddettiğin metin yayımlanır.
- **"Soru kendi olgusundan çıksın" kuralı soruyu yan ayrıntıya itti.** `validate-brief.mjs:55-59` sorunun, dersin olgusundan başka bir olgudan çıkmasını zorluyor. İkinci turdaki şikâyetinin ("sorular yan ayrıntıya takılmış") bir nedeni bu. Kural kaldırılmalı, yerine "son soru hikâyenin ana geriliminde durur" gelmeli.
- **Yalnızca son bölümleri yeniden yazmanın yolu yok.** İki araç var: en çok dört düzeltmelik yama ya da hikâyeyi baştan yazmak. Sen hikâye gövdesini hiç reddetmedin. `hikaye-yaz`'a "yalnızca son bölümler" kipi eklenmeli: `[[open]]` ve `[[story]]` harfi harfine kalır.
- **`hikaye-brief` hâlâ eşya sahnesi istiyor.** `mirror_moment.reader_parallel` alanı zorunlu, kategori dosyasındaki örnek listesine yönlendiriyor (`hikaye-brief/SKILL.md:175-182`), aynı madde eşya sahnesini de yasaklıyor. Yazar bu alanı artık kullanmıyor.
- **Dört dil aynı dersi taşımıyor.** Platon'un Türkçesi beş aynalı kart, İngilizcesi "Sleep on what you don't want to hear." diyen tek öğüt kartı. Uygulama dili genel olduğu için okur iki dili yan yana görmez, ama diğer üç dil senin onaylamadığın iddiaları taşır. Bir hikâyenin dört dilini birbiriyle ya da brief'le karşılaştıran denetim yok.
- **`hikaye-denetle` aynalamayı kimin denetlediği konusunda kendiyle çelişiyor.** Satır 30-35 moderatöre okutuyor, 101-102 "aynalama bu adımda denetlenmez, kullanıcı okurken görür" diyor. Yerine sabit kontrol listeli ayrı bir editör adımı gerekiyor, brief'in son bölüm fikirleri ve Türkçe dosya üzerinde.
- **Defter durumu belgelenmemiş.** 30 anahtarın 24'ü `okuma-bekliyor` durumunda, bu değer skill'deki listede yok. Kuyruk turu bu başlıkları yeniden seçebilir ve okumanı bekleyen dosyaların üzerine yazabilir.
- **Başlık, açıklama ve kanca senin onayından sonra, en alt kademe modelle yazılıp okunmadan DB'ye gidiyor.** Bunlar kullanıcının ilk gördüğü metinler. Okuma sayfana girmeli.
- **`apply-writer.mjs` anahtar verilmezse klasördeki her şeyi yazıyor.** Aynı klasörde yayımlanmış 303 hikâyenin kopyası duruyor. Anahtarsız tek çağrı hepsinin sürüm etiketini ve okuma süresini değiştirir, DB'de sonradan düzeltilmiş metinlerin üzerine yazar. Anahtar zorunlu olmalı.

### 4. Denetim script'leri

- **Aynalama denetlenmiyor.** Platon'un iki kartından okura hitap eden cümleyi silince doğrulayıcı sıfır hata veriyor. Tek cümlelik kart serbest, oysa aynalama en az iki cümle ister.
- **Soru denetimi yalnızca soru işaretine bakıyor.** Katman başlığını `**Bölüm bir**` yapıp bir soruyu "Platon haklı mıydı?" ile değiştirince dosya geçiyor. Başlıklar skill'de sabit, script'te değil. Başlık tablosu `lang-config.mjs` içine taşınmalı.
- **"değil" kuralları senin cep cümleni bulgu sayıyor.** İki uyarının biri senin cümlen, diğeri "henüz hüküm vermiş değil. Hüküm ağır oluyor." gibi düz bir olumsuzluk. Denetim düzeltme ajanını senin cümleni değiştirmeye yollar. Sayım `[[open]]` ve `[[story]]` ile sınırlanmalı.
- **`check-group.mjs` yeni kalıbı göremiyor.** Yalnızca ilk başlığa ve cümle başlarına bakıyor. Türkçede kalıp cümle sonunda belli olur.
- **Varyant dosyası yalnızca JSON mu diye bakılıyor.** Boş vurucu cümle, 20 kelimelik anlatım ya da cepten kopyalanmış vurucu cümle geçiyor. Boş vurucu cümle DB'ye sessizce yazılıyor.
- **`check-docs.mjs` çalışmıyor.** Taşınmış bir dosya yolunda çöküyor (`HIKAYE_DONUSUM_PLANI.md`). Çalışsaydı tek dersli eski skill metnini doğrulayacaktı. Hiçbir skill onu çağırmıyor.
- **Yeni dalın testi neredeyse yok.** Tek test var. Eski dalın artık yazara gösterilmeyen yedi sabiti hâlâ uygulanıyor.

Öneri: uygulamanın kendi ayrıştırıcısını çalıştıran salt okunur bir `app-preview` script'i. Her kartta okurun ne gördüğünü ve neyin düştüğünü yazsın, okuma sayfan bu çıktıdan üretilsin.

### 5. Çıktı kalitesi

**Dokuz eski Türkçe hikâyede tekrar eden kusurlar** (kuralların hangisinin önemli olduğunu gösteriyor):

- Aynı hareket yerine eşyalı uydurma sahne. 304-06 para hikâyesi, dersi "ayraç haftalarca aynı sayfada durabilir… bulaşık lavaboda bekler" diyor. 242-02 "Telefon bir hafta mutfakta kalınca…" diyor.
- Yan olguya dayanan, varsayımlı görüş sorusu. Dokuz sorunun yedisi "…olsaydı ne yapardınız" biçiminde.
- Olay cümlesi olan cep cümlesi. Dokuzunda da özel ad var.
- Bunların kaynağı yazar değil brief. Dokuz hikâye yeni metin değil, yeni brief istiyor.

**Onayladığın Platon'da kalan zayıflıklar:**

- Beş kart tek iskelette: hikâye cümlesi, sonra "-ebilirsiniz" ile biten "siz" cümlesi.
- Sorular dersleri yeniden soruyor. Beşinci kart ile "Kimin tökezleyişine bakıp…" sorusu aynı. En taze soru, hiçbir dersin kullanmadığı olgudan çıkan soru ("kimin 'aferin'ini kaybetmemek için…").
- Cep ve vurucu cümlen aynı yarımla açılıyor: gölge rahat, ışık acıtır. 30 saniyelik anlatım ve "karşıtlık" eski hâlinde kaldı, yeni vurucu cümleyle uyuşmuyor.
- Art arda dört soru suçluluk varsayıyor ("kimi yargıladınız", "neden sormadınız"). Tek hikâyede kabul edilir, her hikâyenin tonu olursa azar gibi okunur.

Bu maddeleri sen onayladığın için kusur saymıyorum. On hikâye yan yana gelince göze batacak şeyler olarak not ediyorum.

**Hikâye gövdesi** (şikâyet etmedin, ama sırayla okununca duyuluyor): on hikâyenin sekizinde orta kanca aynı kalıpta: "henüz …-mamıştı". Kaynağı brief'teki tek model cümle.

### 6. Komşu hatlar ve belgeler

- **"Yeni hikâye üret" isteğine üç giriş cevap veriyor.** `hikaye-pipeline`, `hikaye-moderator` ve `story-producer` aynı tetikleyici sözleri taşıyor. İkisi eski satır içi biçimi yazıyor. Yanlış olan seçilirse hikâye bölümsüz, kartsız ve cep cümlesiz yazılır.
- **Beş son bölüm parçasının 9 yerde 24 ayrı tanımı var.** Ders için yedi tanım. Senin ölçütünün tek bir evi olmalı.
- **Yeni biçim belgelenmiş bir kararı tersine çeviriyor.** 28 Ekim okuma sayfası kararı "tam bir ders, bir soru" diyor, uygulama buna göre kurulmuş. Değişikliği sen istedin, ama tarihli bir karar olarak hiçbir yere yazılmadı. `AGENTS.md:117-119` hâlâ "yeni hikâyeler için bir ders, bir soru" diyor.
- **Kural değişikliğinin nasıl yayılacağını söyleyen dosya yok.**

## Önerilen sıra

1. Karar 1, 2 ve 3'ü ver. Diğer her şey bunlara bağlı.
2. Senin promptunu, Platon örneğini, cep ve vurucu cümleni Türkçe olarak tek dosyaya koy: örneğin `.claude/skills/hikaye-yaz/references/son-bolumler.md`. `hikaye-brief`, `hikaye-yaz` ve `hikaye-denetle` kuralı yeniden anlatmak yerine bu dosyayı okusun. Bundan sonra senin tek düzenlemen üç adıma birden ulaşır.
3. Uygulama tarafı: okuma ekranında katmanların çizimi (karar 1'e göre) ve paragraf içi `##` hatası. İkincisi yayındaki katalogu da etkiliyor.
4. Yayın yolu: `apply-writer.mjs` brief'i okusun, anahtar zorunlu olsun, boş satır açan adım doğrulamadan sonraya alınsın.
5. `validate-brief.mjs` yeni alanları zorlasın. Dokuz hikâyenin brief'lerinde yalnızca son bölüm alanları yeniden yazılsın, olgular kalsın.
6. Pilot kuralı: skill ya da sınırlar değiştiyse sonraki çalışma tek hikâye, yalnızca Türkçe. Sen okursun. Onayın deftere yazılır, onaylanan dosya örnek ve test verisi olur.
7. İkinci pilot bir anekdot olsun (örneğin 413-07). Platon bir alegori, kuralların gerçek kişi hikâyesinde çalıştığı henüz görülmedi.
8. Ondan sonra kalan Türkçe hikâyeler "yalnızca son bölümler" kipiyle, sonra diğer üç dil.

## İncelemenin kapsamı ve sınırları

- Altı alt ajan altı açıdan okudu: yazar promptu, brief ve akış, script'ler, uygulama uyumu, çıktı kalitesi, komşu hatlar. Üç ayrı ajan 70 bulguyu dosyaları açıp çürütmeye çalıştı: 48'i doğrulandı, 22'si kısmen doğru çıktı ve düzeltildi, çürütülen olmadı. Bir ajan da gözden kaçanları aradı ve altı bulgu ekledi. Bu rapor düzeltilmiş hâlleri kullanıyor. Hiçbir ajan dosya değiştirmedi.
- Uygulama bulgularının ikisini kendim de çalıştırıp gördüm: `StoryEnding` yalnızca son soruyu ve `self` kartını alıyor, paragraf içi `##` ayrıştırılmıyor.
- Simülatörde ekran açılmadı. Uygulama bulguları kod okumaya ve ayrıştırıcıyı dosya üzerinde çalıştırmaya dayanıyor.
- Anne Frank ve diğer anekdotlar için yazılanlar öngörü. Yeni biçimde yalnızca Platon'un Türkçesi var.
- "Elli kart aynı ekle biter" tek dosyadan yapılmış bir tahmin.
- Bu incelemede hiçbir skill, script, hikâye ya da DB değiştirilmedi.
