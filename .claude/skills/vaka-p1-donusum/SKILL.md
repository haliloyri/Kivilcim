---
name: vaka-p1-donusum
description: Use when a kitap dışı (vaka, is_case=1) hikâye albor.db'de hâlâ eski satır içi işaret biçiminde duruyor ve P1 bölümlü biçime geçmesi gerekiyor. Kullan when: vaka hikâyesini P1'e çevir, VAKA1 hikâyelerini yeniden yaz, vaka dersi ve sorusu okuma ekranında görünmüyor, vaka hikâyeleri için önce/sonra sayfası, vaka-p1-donusum. Kitap hikâyelerinde hikaye-yazari Mod 4, yeni vaka konusunda hikaye-loop kullan.
---

# Vaka hikâyesi → P1 dönüşümü

Vaka hikâyeleri `story-producer` ile eski biçimde yazıldı: ders (`$$…$$`) ve soru (`&&…&&`) paragrafların içinde. Okuma ekranı bu hikâyelerde ikisini de göstermiyor; kullanım kartı ve cep cümlesi hiç yok. Bu skill aynı olayı **olgu paketinden** P1 biçiminde yeniden yazar, denetler, önce/sonra sayfası üretir ve DB kapısında durur.

`KÖK` = çıktı kökü. Varsayılan `staging/p1-writer`; kullanıcı başka kök verdiyse her komuta `--kok <KÖK>` ekle. Betikler `.claude/skills/vaka-p1-donusum/scripts/` altında; proje kökünden çalıştır.

## Sınırlar

1. `src/` ve `assets/albor.db` salt okunur. Yalnız `KÖK` altına yaz.
2. Olgu kaynağı yalnız `<id>.girdi.json` içindeki `fact_pack`. Web yok. Olay ünlü olsa da hafızandaki ek ayrıntı pakette yoksa metne girmez.
3. Eski metin kaynak değildir. Eski metindeki bir iddia pakette yoksa yeni metne taşınmaz, `verify_note`'a yazılır.
4. DB'ye yazım yalnız kullanıcının açık "DB'ye yaz" sözüyle (bkz. Kapı).

## Adımlar

**1. Hedef ve dil.** Kullanıcı id vermediyse `node .claude/skills/vaka-p1-donusum/scripts/vaka-girdi.mjs` çıktısını göster, hangi id'ler olduğunu sor ve dur. Dil belirtilmediyse dört dil: `en,tr,es,de`. Dört dili tamamlanmayan hikâye DB'ye hazır değildir; raporda söyle.

**2. Girdiyi topla.**

```bash
node .claude/skills/vaka-p1-donusum/scripts/vaka-girdi.mjs [--kok <KÖK>] <id...>
```

Her id için `KÖK/vaka/<id>.girdi.json` yazar: `fact_pack` (`F1`, `F2`… numaralı), `sources`, `topic` (kullanıcının onayladığı konu bloğu: `olay`, `acilis`, `ders`, `risk`), `old` (DB'deki dört dil), `sensitive`, `flag_note`. `DUR` satırı çıkan id yazılmaz; nedenini rapora koy, diğerleriyle devam et.

**3. Yazım kurallarını bir kez oku.**

```bash
node batch/08-export-agent-inputs.mjs all --compact --out <KÖK>
```

Bu komut `--kok` değil `--out` alır. `KÖK/inputs/story-system.md` dosyasını baştan sona oku. Biçim, uzunluk, ses ve makine izi kuralları oradadır ve bağlayıcıdır. O dosya ve `brief-system.md` kitap hikâyesi varsayar: "book" yazan yerde `fact_pack` oku; "Vaka farkları" tablosu çakıştığı yerde ikisinin de yerine geçer.

**4. Brief yaz:** `KÖK/brief/<id>.json`. Şema `KÖK/inputs/brief-system.md` sonundaki JSON; farklar: `lessons[0].example`, `hook_type` ve `move` başındaki teknik etiketi. İngilizce yazılır; dört dil ondan beslenir.

- `facts` bir dize dizisidir ve **her satır dayandığı paket satırının etiketiyle biter**: `"… drove slowly with the hazard lights on. [F5]"`. Paketteki çekinceyi ("yaklaşık", "X'e göre", "izlenim", "doğrulanmadı") satırla birlikte taşı.
- `lessons[0].idea`: önce `topic.ders`'i paketle sına.
  - Paket onu taşıyorsa (dayandığı `[Fn]` satırlarını gösterebiliyorsan) ders odur; başka ders seçme.
  - Paket onu çürütüyor ya da taşımıyorsa (karşı anlatım, "o an için doğru olabilir" türü satır) konuyu değiştirme: onaylı dersin sorduğu soruya paketin verdiği cevabı ders yap ("küçük rakibi küçümsemek hata mıydı?" → paket: hayır o gün savunulabilirdi, pahalı olan sonradan geri çekilmekti). Raporda "onaylı dersten sapma" başlığıyla hangi `[Fn]` yüzünden saptığını yaz.
  - `topic` yoksa dersi paketin merkez olgusundan çıkar ve raporda "onaylı ders yoktu" de.
- `lessons[0]` üç alan taşır: `idea`, `anchor` (dayandığı `[Fn]`), `example` (gündelik örnek fikri).
- `opening_idea` = `topic.acilis`, paket destekliyorsa. Desteklemiyorsa paketteki somut bir andan seç.
- `hook_type`: `"olgu"` ya da `"yansitma"`. Pakette bağlam olmadan şaşırtan tek bir sayı ya da an varsa `"olgu"`. Yoksa ve dersin anlattığı durum hemen her okurun başından geçmişse (ret yemek, ertelemek, denenmemiş bir güvenceye yaslanmak) `"yansitma"`. Durum dar bir kitleye aitse her zaman `"olgu"`.
- `use_cases[].move` tekniğin adıyla başlar: `[voss]`, `[hikaye]` ya da `[duz]`.
  - `[voss]`: kart iki kişilik bir konuşmaysa (`oneonone`, `meeting`, `family`, `social`) ve amaç karşıdakini konuşturmaksa; söylenecek cümle karşıdakinin son sözünü merakla geri verir. Yalnız ders bir konuşma becerisiyse (dinlemek, itirazı anlamak, hayırın nedenini öğrenmek). Hikâye başına en çok bir kart. `self` kartında kullanılmaz.
  - `[hikaye]`: hikâyedeki mekanizma okurun durumuna zorlamadan taşınıyorsa; cümle o ayrıntıyı kısa bir yan cümleyle anar. Her hikâyede en az bir kart.
  - `[duz]`: geri kalan kartlar.
- `confidence_note`: eski metinde olup pakette bulunmayan her iddia, tek tek.
- `book` = `{"title": "", "author": "", "year": ""}`.

**5. Her dili brief'ten sıfırdan yaz.** Çeviri değil; `tr`/`es`/`de` yazarken `en` metnine bakma, her dil kendi açılış hamlesini seçsin. Paketteki her satır metne girmek zorunda değil: olayı taşıyanları seç, `[[story]]` aralığın alt yarısında kalsın.

- Kanca türü ve kart tekniği brief'te bir kez seçilir; dört dil aynı seçimi izler. Etiketler (`[voss]`, `[hikaye]`, `[duz]`, `[Fn]`) yalnız brief'te durur, metne girmez. `[voss]` kartında durum kısmı karşıdakinin söylediği sözü verir; söylenecek cümle o sözün son kelimelerini soru tonuyla geri verir.
- `KÖK/<dil>/<id>.md`: P1 metni, `[[open]]` ile başlar.
- `KÖK/<dil>/<id>.variants.json`: `{"punchline", "thirty_sec", "question": "", "key_contrast"}`.

**6. Meta yaz:** `KÖK/meta/<id>.json`.

```json
{
  "story_id": 2408,
  "verdict": "keep",
  "verify_note": "Dropped from the old text: 'every night the system backed up' (no fact-pack line says backups ran nightly).",
  "title_changed": { "en": true },
  "en": {
    "title": "The day Toy Story 2 was deleted",
    "hook": "Woody's folder went from about forty files to four while a Pixar technical director watched."
  }
}
```

Yazdığın her dil için aynı blok; yazmadığın dile dokunma. `description` ve `one_minute_summary` alanlarını yalnız o dilin `old.<dil>` metni pakette olmayan ya da `topic.risk`'in yasakladığı bir iddia taşıyorsa, dil bloğunun içine (`en.description`, `en.one_minute_summary`) ekle; taşımıyorsa yazma, DB'deki kalır.

**7. Olgu izi.** Yazdığın her dilde `[[open]]`, `[[story]]`, başlık, kanca, `punchline` ve `thirty_sec` içindeki her özel adı, sayıyı, tarihi, alıntıyı, mekânı, eşyayı ve neden-sonuç cümlesini brief'teki `[Fn]` satırına bağla. Bağlanamayanı sil ya da paketin söylediği kadarına indir. Sildiklerini `verify_note`'a ekle; rapor oradan çıkar.

**8. Değişiklik notu:** `KÖK/vaka/<id>.notlar.json`. 3–6 Türkçe cümlelik JSON dizisi; her cümle eski metne göre somut bir değişikliği söyler ("Dördüncü paragraftaki yorum silindi, yerine Plane Crazy sahnesi geldi."). Genel övgü yazma.

**9. Denetle.** Grup için bir kez:

```bash
node .claude/skills/vaka-p1-donusum/scripts/vaka-kontrol.mjs [--kok <KÖK>] [--dil en,tr,es,de] <id...>
```

P1 doğrulayıcısını ve onun bakmadığı şeyleri (satır başı işaretler, brief etiketleri, variants, meta, not) birlikte çalıştırır. Hedef `N/N geçti, 0 uyarı`. Yalnız işaretlenen yeri `Edit` ile düzelt, yeniden çalıştır. Uyarıyı kapatmak için cümle kırpma; cümleyi yeniden kur.

| Çıktı | Düzeltme |
|---|---|
| story kısa / toplam kısa | Pakette henüz kullanmadığın bir `[Fn]` anını ekle. Yorum cümlesi ekleme. |
| story payı %55 altında | Önce kullanım kartlarını, sonra dersi kısalt. |
| lessons kısa | Dersi 3–4 tam cümleye tamamla: ilke, sıradan bir gündelik örnek, okura ne kazandırdığı. |
| `[[open]]` içinde yıl ya da italik | Yılı ve eser adını `[[story]]`'ye taşı. |
| blok işareti satır başında değil | İşaretli cümleyi boş satırlarla ayrılmış kendi satırına al. |

**10. Önce/sonra sayfası.** Dil başına bir kez (varsayılan `en`):

```bash
node .claude/skills/vaka-p1-donusum/scripts/onizleme.mjs [--kok <KÖK>] [--dil en] <id...>
```

`KÖK/vaka/onizleme/index.html` yazar.

**11. Rapor ver ve dur.** Bkz. Kapı.

## Vaka farkları

| Konu | Kural |
|---|---|
| Atıf | Kitap ve yazar yok; "the book says" türü atıf yazma. Atfı yalnız paketin birinin anlatımı ya da tartışmalı diye işaretlediği yerde kullan ("By Jacob's account…"). İki anlatım çelişiyorsa ikisini de sahibiyle ver. |
| Kaynak adı | Web sitesi adı (History.com, CNBC) metne girmez. Atıf kişiye ya da belgeye yapılır (Randolph, Dardanelles Commission). Yalnız bir yayının yorumu olan satırı ya atla ya "one later account" diye ver. |
| Adlar | Kişi ve yer adlarını paketin yazdığı biçimde kullan; paket "İstanbul" diyorsa başka ad yazma. |
| İki özne | İki şirket ya da iki kişi dönüşümlü anlatılıyorsa her paragrafın ilk cümlesinde özneyi adıyla yaz; "it", "he" bir önceki cümlenin öznesini göstermiyorsa adı yaz. |
| Ders | Tek tavır. Paketin desteklemediği nedensellik kurma ("küçük hedef cesaret verdi"). |
| Sonrası | Olaydan sonra ne olduğu `[[story]]`'nin son paragraflarına girer; ayrı bölüm yok. Sonucu sırası gelmeden açıklama. `[[story]]` bir olguyla biter, yorumla değil. |
| Blok işaretleri | `##…##`, `$$…$$`, `&&…&&`, `%%…%%`, `@@…@@` ve `>` satır başında başlar; uygulama başka yerde ham karakter gösterir. `##vurgu##` paragrafın içine değil, boş satırlarla ayrılmış kendi satırına yazılır. |
| Alıntı | Tırnak içindeki her söz, `>` satırında da satır içinde de, pakette kelimesi kelimesine durur. `>` satırında kimin söylediği bir önceki cümlede olur. Pakette "izlenim" ya da dolaylı aktarım olan şeyi tırnağa alma. Bir hikâyede en çok iki `>` satırı. |
| `~~önce :: sonra~~` | Kullanma. Uygulama bunu "Before / After" etiketiyle gösterir. |
| Başlık | 2–6 kelime, iki nokta ve uzun tire yok, yalnız ilk kelime ve özel adlar büyük harfle. "X and the Y" kalıbını kullanma; eski başlıkların hepsi o kalıpta. Sonucu söylemesin, olayın tek bir somut parçasını göstersin. |
| Kanca | Tek cümle, soru değil. `hook_type: "olgu"` ise paketten tek somut olgu taşır. `hook_type: "yansitma"` ise okurun tanıdığı bir durumu ikinci tekil kişiyle söyler ve okurun ne hissettiğini tahmin etmez ("Yıllardır güvendiğin ama hiç denemediğin bir yedeğin vardır."). `punchline` ile aynı olguyu taşımasın. |
| Aynalama oranı | Bir çağrıda yazılan hikâyelerin en çok üçte biri (aşağı yuvarla) `"yansitma"` kancası alır; bir ya da iki hikâyelik çağrıda en çok bir hikâye. Fazlası `"olgu"`ya döner. |
| `topic.risk` | "yok" değilse oradaki uyarıya uy. |
| `sensitive: 1` | Ölüm ve yaralanma sade anlatılır; sahne süslenmez. |
| `flag_note` | "as of YYYY-MM-DD" varsa tarih kaydı `[[story]]` içinde bir cümlede kalır. |

## Örnek: brief'in olgu kısmı (2408, Toy Story 2)

```json
"facts": [
  "In 1998, during production of Toy Story 2, someone at Pixar ran a recursive delete command from the top of the drive holding all the film's files; who ran it was never disclosed. [F1]",
  "Oren Jacob, associate technical director, saw Woody's directory go from about 40 files to 4; Hamm, Mr. Potato Head and Rex followed. He phoned the machine room and asked for the plug to be pulled. [F2]",
  "By Jacob's account about 90 percent of the files were deleted. [F3]",
  "Tape backups had been failing quietly: a 4 GB file limit, an error log on a full disk, restores not tested regularly. [F3]",
  "Jacob, after the first restore turned out incomplete: 'We lost a week of work.' [F4]"
],
"lessons": [{ "idea": "Test whether your backup works before the crisis, not during it.", "anchor": "Tape backups that looked fine until the first restore. [F3][F4]", "example": "A spare tyre carried for years that turns out to be flat." }],
"hook_type": "olgu",
"use_cases": [
  { "situation": "The team says the data is backed up.", "move": "[hikaye] Ask when a restore was last tried; Pixar's tapes looked fine until the first restore.", "context": "meeting" },
  { "situation": "Someone at home keeps years of photos on one phone.", "move": "[duz] Suggest restoring one old photo tonight to see that the backup works.", "context": "family" },
  { "situation": "You set up a backup long ago and never opened it.", "move": "[duz] Restore one file this week and open it.", "context": "self" }
]
```

`hook_type` burada `"olgu"`: Woody klasörünün 40 dosyadan 4'e inmesi bağlam olmadan şaşırtıyor. Ders bir konuşma becerisi olmadığı için `[voss]` kartı yok.

Eski metindeki "Every night the system backed up…" cümlesi `[Fn]` bulamadı; `confidence_note`'a yazıldı ve metne girmedi.

## Kapı: rapor ver, DB'ye yazma

Rapor, id başına: yeni başlık · dil başına kelime sayısı ve `vaka-kontrol` sonucu · olgu izi (silinen ya da düzeltilen iddialar) · varsa onaylı dersten sapma · emin olmadığın nokta. Sonra sayfa yolu: `KÖK/vaka/onizleme/index.html`. Metinlerin tamamını sohbete dökme.

Son satır: "DB'ye yazılmadı." Kullanıcı açıkça "DB'ye yaz" derse ve dört dil de denetimden geçtiyse:

```bash
node scripts/p1/apply-writer.mjs <etiket> en,tr,es,de <id...> --dry-run
node scripts/p1/apply-writer.mjs <etiket> en,tr,es,de <id...>
```

`<etiket>` `stories.version` değerine yazılır; kullanıcıya sor, varsayma (mevcut etiket `girdi.json > version`). Betik yalnız `staging/p1-writer` kökünü okur: başka kökte yazdıysan önce `<dil>/`, `meta/` dosyalarını aynı alt yollarla oraya kopyala. DB'yi `assets/_db_backups/` altına yedekler. Yazımdan sonra `src/db/db.js` içindeki `DB_VERSION` artışını kullanıcıya hatırlat; kendin artırma.
