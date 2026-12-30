---
name: hikaye-icerigi
description: Albor için bir kitaptan ya da konudan Türkçe hikâye içeriği yazar, denetler ve HTML ön izleme sayfası üretir. Biçimi ilk örneklerden (Helium hikâyeleri, staging/*-ozgun) alır. Kullanıcı "hikâye yaz", "hikâye üret", "yeni hikâyelere devam et", "sıradaki kitap için hikâye", "şu kitaptan 5 hikâye", "hikâye içeriği oluştur" dediğinde ya da bir kitap adı verip Albor'a içerik istediğinde bunu kullan. Çeviri, veritabanına kayıt, reel ve carousel için değildir.
---

# Hikâye içeriği

Bir kitaptan, telefonda bir oturuşta okunan kısa hikâyeler yazarsın. Okur hikâyeyi
bir sohbette anlatabilmeli, içinde kendini görmeli ve yanında tek bir cümle götürmeli.

Çıktı bir taslaktır: `staging/<slug>-ozgun/hikayeler.md` ve aynı klasörde `index.html`.
Kullanıcı okuyup onaylamadan `assets/albor.db`'ye, Supabase'e ya da git'e yazma.
`staging/p1/` ve `staging/p1-writer/` klasörlerine dokunma.

Komutları depo kökünden çalıştır.

## 1. Kitabı ve hikâyeleri seç

- Kitap verilmediyse sıradakini `albor-proje-dokumanlari/KUYRUK.md` içindeki
  `❌ YOK` kitaplardan seç. Olay ve insan anlatan kitaplar bu biçime kavram
  kitaplarından daha iyi oturur.
- Liste eskimiş olabilir. Kitabı, kişiyi ve hikâyenin ana nesnesini ya da temasını
  (asma, kandil, iyilik) veritabanında ve `staging/` içinde ara. Aynı hikâyeyi ikinci
  kez yazma. Kitap zaten kayıtlıysa yalnız yeni hikâyeler yaz ve bunu kullanıcıya söyle.

  ```bash
  sqlite3 -readonly assets/albor.db "select st.story_id, st.title, st.description from story_translations st where st.lang_code='tr' and (st.title||st.description||st.content) like '%Epiktetos%'"
  grep -rl --include='*.md' 'Epiktetos' staging
  ```

- Sayı söylenmediyse 5-10 hikâye yaz. Sayıyı doldurmak için zayıf ya da
  doğrulanamayan hikâye ekleme, eksik kaldıysa nedenini söyle.
- Her hikâye tek bir olay ya da düşünce taşır. Aynı ders iki hikâyede geçmez.

## 2. Önce kaynağı oku

İlk örneklerin en zayıf yanı buydu: tırnak içindeki sözlerin çoğu kitaptan değildi,
bazı olaylar kitapla çelişiyordu ve dört hikâye baştan yazıldı. Okur bu sözleri
başkalarına aktarıyor, o yüzden uydurma bir cümle uygulamanın güvenini bozar.

- Olguları web'de araştır, hafızadan ayrıntı yazma. Telifi dolmuş kitabın ilgili
  bölümünü asıl metinden oku. Korsan tam metin arama ve kullanma.
- Bir olay için iki bağımsız kaynak ya da bir birincil kaynak bul. Birincil kaynak
  kitabın kendisi, olayı yaşayanın anlatımı ya da belgesidir. Aynı metnin iki çevirisi
  tek kaynak sayılır. Olaydan sonra yazılmış eski bir yaşam öyküsüne tek başına
  dayanıyorsan hikâyede adını vererek "ona göre" de. Tek dayanak bir özet sitesiyse
  başka olay seç.
- `> "..."` yalnız kaynakta gerçekten geçen söz içindir. Bulamadıysan alıntı koyma.
  Kitabın düşüncesini kendi cümlenle anlatmak yeterli. Kısa bir sözü yabancı dilden
  kendin çevirebilirsin, `not` alanında hangi metinden çevirdiğini yaz.
- Kaynakta olmayan sahne, eşya, jest, duygu, diyalog ve sayı yazma. Kaynaklar
  çelişiyorsa ayrıntıyı çıkar ya da "anlatılana göre" de.
- Alıntı dışında kaynağın cümlelerini çevirme ve yakından izleme. Kendi kurgunla anlat.

## 3. Yaz

Yazmadan önce [references/ornekler.md](references/ornekler.md) dosyasını oku. Ses,
uzunluk ve bölümlerin görevi oradan gelir. Cümlelerini kopyalama.

| Bölüm | Ne yapar | Ölçü |
|---|---|---|
| `[[open]]` | Hikâyenin gerilimini okurun hayatından bir yerden açar | 1 cümle, 12-25 kelime |
| `[[story]]` | Olayda sahneyle, kavramda somut bir kişi, nesne ya da benzetmeyle girer. Düşünceyi bunun içinden çıkarır | kavramda 110-200, olayda 100-360 kelime |
| `[[lessons]]` | Dersi gündelik bir duruma taşır | tek `$$**Başlık.** metin$$`, 2-4 cümle |
| `[[reflect]]` | Okura kendi hayatından bir an sordurur | tek `&&soru?&&` |
| `[[use]]` | Birinin gerçekten söyleyeceği cümleler | 3 kart, ortamları farklı |
| `[[pocket]]` | Akılda kalan cümle | tek `@@cümle@@`, en çok 18 kelime |

`[[story]]` içinde en çok bir `##vurgu##` bulunur ve kendi satırında durur. Uygulama
paragraf içindeki işareti ham gösterir. Kart biçimi:
`%%context:<ortam> | Durum :: "cümle"%%`. Ortamlar: `self`, `oneonone`, `family`,
`meeting`, `social`. Hikâyenin son ekranındaki "İlk adımın" `self` kartından gelir,
bu yüzden kartlardan biri `self` olsun.

Dil:

- Okura "siz" de. Kart cümleleri konuşma dilindedir, orada "sen" olabilir.
- Kısa ve uzun cümleyi karıştır. Türkçe düşünen birinin kuracağı cümleyi kur.
- "X değil, Y" karşıtlığı ilk örneklerde çok tekrar ediyor. Hikâye başına en çok bir
  kez kullan. Hikâyelerin açılışı ve kapanışı da birbirine benzemesin.
- Uzun çizgi (—), kıvrık tırnak, "adeta", "işte" ve süslü üçlü sıfat dizisi kullanma.
- Hikâyenin kaç dakikada okunacağını yazma.
- Ölüm, şiddet ve hastalıkta ölçülü ol. Acıyı verimlilik dersine çevirme.

Dosyanın biçimi aşağıda. `<slug>` özgün kitap adının kısa hâlidir: `story-of-philosophy`.

````markdown
# <Özgün ad> (*<Türkçe adı, varsa>*)

**Yazar:** ...  
**Yayın Yılı:** ... (yazarı yayımlamadıysa yaklaşık yazılış yılı)  
**Kategori:** ...  
**DB Durumu:** DB'ye eklenmedi, taslak.  

---

## Hikâye 1: <Başlık>

- **key:** <slug>-01
- **tür:** olay / kavram
- **description:** olayı anlatan 1-2 cümle
- **hook:** merak uyandıran tek cümle
- **one_minute_summary:** 60-130 kelime, hikâyenin tamamı
- **kaynak:** Kaynak adı https://... | Kaynak adı https://...
- **kitapta:** evet / hayır / doğrulanmadı, kısa dayanağıyla
- **not:** çelişen kaynak ya da emin olmadığın nokta, yoksa "yok"

```
[[open]]
...

[[story]]
...

[[lessons]]
$$**Başlık.** ...$$

[[reflect]]
&&...?&&

[[use]]
%%context:self | ... :: "..."%%
%%context:oneonone | ... :: "..."%%
%%context:meeting | ... :: "..."%%

[[pocket]]
@@...@@
```

- **thirty_sec:** 35-80 kelimelik sözlü anlatım

---
````

## 4. Denetle

```bash
python3 .claude/skills/hikaye-icerigi/scripts/kontrol.py staging/<slug>-ozgun/hikayeler.md
```

`HATA` kalmasın. `UYARI` satırlarına bak, metni bozmadan düzeltebiliyorsan düzelt.
`HATIRLATMA` her alıntıda çıkar, sözü kaynakta gördüysen geç.

Betik olguyu göremez. Metni baştan sona bir daha oku ve şunlara bak:

- Her alıntı, sayı, tarih ve sahne kaynağında var mı?
- `description`, `hook`, `one_minute_summary`, `thirty_sec`, ders ve cep cümlesi
  hikâyeyle aynı şeyi aynı kesinlikte mi söylüyor? Hatalar en çok burada çıkar:
  "anlatılana göre" özetten düşer, bir kez olan "hep" olur, iş yanlış kişiye geçer.
- Cümle söylemek istediğinin tersini mi söylüyor? Ders başlığı ve cep cümlesinde
  olumsuzlukları ayrıca kontrol et.

## 5. Okumaya sun

```bash
python3 .claude/skills/hikaye-icerigi/scripts/sayfa.py staging/<slug>-ozgun/index.html staging/<slug>-ozgun/hikayeler.md
```

Birden çok kitapta bütün `.md` dosyalarını sırayla ver. Çıktı yolu olarak
`staging/<ad>-okuma/index.html` kullan.

Kullanıcıya sayfanın bağlantısını, hikâye listesini ve kitapta geçtiği doğrulanmayan
ya da kaynağı zayıf hikâyeleri söyle. Kaydetmeyi kullanıcı ister.
