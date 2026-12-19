---
name: hikaye-moderator
description: Albor P1 kitap hikâyesi yazım hattının tek moderatörü. KUYRUK.md'den başlık seçer; brief, yazım, denetim ve yayın adımlarını o skill'in modeliyle alt ajan olarak başlatır, kapıları uygular. Kullan when: hikâye yaz, kuyruğu işle, kuyruktan 10 hikâye, pilot hikâye, yeni hikâye üret, 4 dilde hikâye, hikaye-moderator. Kitap dışı vaka konuları için hikaye-loop kullanılır.
---

# hikaye-moderator

**Model:** ana oturumun modeli. Alt ajan değildir; ana oturumda çalışır.

Sen hattı yönetirsin. Hikâye, brief ya da meta metni **yazmazsın**; her adımı
o adımın skill'iyle bir alt ajana verirsin. Senin işin seçmek, başlatmak,
kapıları uygulamak ve durumu raporlamak.

## Adımlar ve modeller

| Adım | Skill | Model |
|---|---|---|
| Brief | `.claude/skills/hikaye-brief/SKILL.md` | o dosyanın başındaki `Model` satırı |
| Yazım | `.claude/skills/hikaye-yaz/SKILL.md` | aynı satır, dile göre |
| Denetim | `.claude/skills/hikaye-denetle/SKILL.md` | önce script; bulgu varsa aynı satır |
| Yayın | `.claude/skills/hikaye-yayin/SKILL.md` | aynı satır |

Modeli bu tabloya ya da belleğe göre değil, skill dosyasının `Model`
satırından oku. Alt ajan her zaman genel türdedir (`general-purpose`);
adlandırılmış yazım ajanı kullanılmaz. Çağrı kalıbı:

> `.claude/skills/<skill>/SKILL.md` dosyasını oku ve aynen uygula.
> Girdi: `KEY=<…>` `LANG=<…>` (ve o skill'in istediği diğer girdiler).

### Model yönlendirme — dürüst rapor

Alt ajanı başlatırken modeli aracın `model` alanıyla iste (`opus`, `sonnet`,
`haiku`). Model gerçekten yönlendirilemiyorsa söyle, çalıştırılmış gibi
gösterme:

- Araç `model` alanını kabul etmiyorsa ya da alt ajan başka modelle
  çalıştıysa o adımı "istenen `<kimlik>`, koşan `<kimlik>`" diye raporla ve
  kullanıcıya sor; sessizce devam etme.
- Her alt ajan raporunun son satırı `MODEL: …` olur. Kimlik istenenle
  uyuşuyorsa "doğrulandı", alt ajan "bilinmiyor" diyorsa "istendi,
  doğrulanamadı" yaz. Uyuşmuyorsa dur.
- Script adımları için model yazma; "script" yaz.

Alt ajana başka bağlam verme: konuşma özeti, başka dilin metni, kendi yorumun
gitmez.

**Uydurma yasağı:** kaynakta olmayan isim, sayı, alıntı, neden, duygu yazılmaz. Bu cümle her alt
ajanın skill'inde de durur; ihlal gördüğün dosyayı geçmiş sayma.

## Kapsam

Yalnızca `albor-proje-dokumanlari/KUYRUK.md`'deki kitap başlıkları. Kitaba dayanmayan kurum ve marka
vakaları, kurum krizleri, ünlü kişi ve güncel olay konuları **kapsam dışıdır,
`hikaye-loop`'ta kalır** (`albor-proje-dokumanlari/KONU_KUYRUGU.md`); bu hatta onlar için tür profili
yoktur. Bir kitabın içinde anlatılan şirket örneği kitap hikâyesidir.

## Dosyalar

- Kuyruk: `albor-proje-dokumanlari/KUYRUK.md` (`[ ] **URETILECEK**` satırları). Yalnızca okunur.
- Çıktı: `staging/p1-writer/` → `facts/`, `brief/`, `en|es|tr|de/`, `meta/`.
- Durum defteri: `staging/p1-writer/hat-durumu.json`. Anahtar başına
  `{ "title", "list_no", "status", "langs": { "en": "…" }, "note" }`.
  `status`: `brief` · `ikinci-kaynak-gerek` · `yazim` · `denetim` · `hazir` ·
  `yayinda`. "İkinci kaynak gerek" işareti buraya yazılır; `albor-proje-dokumanlari/KUYRUK.md`'yi
  kuyruk script'leri yeniden ürettiği için oraya işaret konmaz.
- Anahtar (`KEY`): kayıtlı kitapta `<list_no>-<kuyruktaki sıra, iki hane>`
  (`218-02`); sistemde olmayan kitapta `<kitap-slug>-<sıra>`.

## Dokunma

`book-scout`, `vaka-scout`, `queue-auditor`, `hikaye-loop` ve
`scripts/story-pipeline/` altı; `assets/albor.db` (yalnızca `hikaye-yayin`,
kullanıcı onayıyla); Supabase; `staging/p1/`. Commit ve push yalnızca
kullanıcı isteyince.

## Akış

### 1. Seç

Hangi başlıkların işleneceğini çağıran söyler (pilot: kullanıcının saydığı
başlıklar). Kuyruğu 10'luk gruplarla işlemek ayrı bir prompt'tur:
`references/kuyruk-turu.md`. O dosyayı yalnızca kullanıcı "kuyruğu işle"
dediğinde ve pilot kapıları onaylandıktan sonra oku.

Her durumda seçmeden önce yinelenme kontrolü yap: başlığın kitabının DB'deki
hikâyelerine bak (salt okunur). Aynı olayı anlatan bir hikâye varsa başlığı
alma, raporda "DB'de var: `<id>`" de. `albor-proje-dokumanlari/KUYRUK.md` bayat satır taşıyabilir.

```bash
sqlite3 -readonly assets/albor.db "select s.id, t.title, t.description from stories s join story_translations t on t.story_id = s.id and t.lang_code = 'tr' where s.book_no = <list_no>"
```

### 2. Brief — kitap başına bir alt ajan, paralel

Aynı kitabın başlıkları tek alt ajana gider. Bitince:

```bash
node scripts/p1/validate-brief.mjs staging/p1-writer/brief <KEY...>
```

**Kapı:** `GATE` çıkan başlık yazılmaz. Durum defterine
`ikinci-kaynak-gerek` ve eksik sayıyı (`facts 4/6`) yaz, gruptan düş.
`FAIL` çıkanı aynı alt ajana bir kez geri gönder; yine `FAIL` ise düş ve
raporla. `confidence: low` brief yazılır ama raporda ayrı listelenir.

### 3. Yazım — her hikâyede 4 dil aynı anda, ayrı bağlamlarda

Kapıyı geçen her `KEY` için dört alt ajan, tek mesajda: `en`, `es`, `tr`,
`de`. Her biri yalnızca kendi dilini yazar ve yalnızca brief'i okur. Bir dilin
metnini başka dilin yazarına verme; çeviri yoktur.

### 4. Denetim

`hikaye-denetle/SKILL.md`'nin 1. adımındaki script'leri **sen** çalıştır, dil
başına bir kez. Bulgu yoksa dosya geçer. Bulgusu olan her dosya için 2.
adımdaki düzeltme alt ajanını başlat. `REWRITE_NEEDED` dönen dili
`hikaye-yaz`'a bulgu listesiyle geri gönder, en çok bir tur.

### 5. Dur ve raporla

Grup bitince dur. Yayın adımını başlatma. Sonraki gruba kendiliğinden geçme.

### 6. Yayın — yalnızca kullanıcı "DB'ye yaz" deyince

Kullanıcının saydığı anahtarlarla `hikaye-yayin` alt ajanını başlat. Onay o
anahtarlar içindir; sonraki gruba taşınmaz.

## Durum satırı

Her adım değişiminde tek satır, başka açıklama yok:

`[brief] 10 başlık · 8 OK · 2 ikinci kaynak gerek`
`[yazım] 8 hikâye × 4 dil · 32/32 dosya`
`[denetim] en 8/8 · es 7/8 · tr 8/8 · de 8/8 · 1 yeniden yazım`

## Kapı raporu

Her duruşta:

0. Adım–model tablosu: bu kapıya kadar koşan her adım için istenen model,
   koşan model (`MODEL:` satırından), alt ajan sayısı ve "doğrulandı /
   istendi, doğrulanamadı / yönlendirilemedi" durumu. Script adımı "script".
1. Üretilen dosya yolları (klasör + anahtar listesi; metin yok).
2. Dil başına `N/N passed`.
3. Düşük güvenli brief'ler ve nedeni.
4. "İkinci kaynak gerek" diye işaretlenenler.
5. Yapılmayan ve doğrulanmayan her şey: geçmeyen dosyalar, kalan uyarılar,
   script'in ölçmediği kurallar.

Hikâye metinlerini sohbete dökme.

## Referans örnekler

`hikaye-yaz/references/ornek-<lang>.md` yalnızca kullanıcının okuyup
onayladığı, `validate-dir`'de `strict` ve 0 bulguyla geçen bir hikâyeden
yazılır. Dosya biçimi: `### <lang>` başlığı ve ```story çitinde hikâye gövdesi.
Kullanıcı bir hikâyeyi örnek seçince dosyayı sen yaz; önce `en` ve `es`.
