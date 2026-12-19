---
name: hikaye-denetle
description: Yazılan P1 hikâyelerini önce script'le denetler; bulgu varsa yalnızca işaretli cümleyi düzelten ayrı bir geçiş başlatır. hikaye-moderator tarafından çalıştırılır. Kullan when: hikâyeyi denetle, doğrulayıcıyı çalıştır, bulguları düzelt, hikaye-denetle.
---

# hikaye-denetle

**Model:** 1. adım script, model yok. 2. adım yalnızca bulgu varsa
`claude-opus-5-5`, ayrı bağlam.

## 1. Script (moderatör çalıştırır, model yok)

Dil başına bir kez, o gruptaki bütün anahtarlarla:

```bash
node scripts/p1/validate-dir.mjs <LANG> staging/p1-writer/<LANG> <KEY...>
node scripts/p1/ai-tells.mjs <LANG> <KEY...> --dir staging/p1-writer/<LANG>
node scripts/p1/check-group.mjs <LANG> staging/p1-writer/<LANG> <KEY...>
```

`check-group`, gruptaki hikâyeleri birbiriyle karşılaştırır: ders başlığı,
ders cümleleri, soru ve cep cümlesi aynı kelimelerle açılıyorsa bulgu verir.
Her yazar ayrı bağlamda çalıştığı için aynı iskelete düşebilir; tek dosyaya
bakan doğrulayıcı bunu görmez.

`validate-dir`, brief'te `opening_moves` gördüğü için katı kontrolleri de
uygular (çıktıda `strict` yazar): `##` konumu, dersin ilk cümlesi, açılış
hamlelerinin diller arası farkı.

**Bulgu** şudur: `validate-dir` çıktısındaki her `✗` ve her `!` satırı,
`ai-tells` listesine giren her hikâye, `check-group`'un her `!` satırı.
`check-group` bulgusunda tekrar eden dosyalardan yalnızca biri düzeltilir
(listede sonra gelen); düzeltme alt ajanına tekrar eden açılış kelimeleri
"kullanma" diye verilir. Bulgu yoksa dosya geçer; model
başlatılmaz.

## 2. Düzeltme (yalnızca bulgu varsa, alt ajan)

Bulgusu olan her dosya için ayrı bağlamda bir alt ajan. Girdi: `KEY`, `LANG`
ve o dosyanın bulgu satırları, aynen.

Alt ajan şunları okur: `staging/p1-writer/brief/<KEY>.json`,
`staging/p1-writer/<LANG>/<KEY>.md`, `node scripts/p1/print-lang.mjs <LANG>`
çıktısı ve `.claude/skills/hikaye-yaz/SKILL.md`. Neyin iz sayıldığı yalnızca
o dosyada yazar (bölüm 3–7); burada tekrarlanmaz. Başka dilin metnini ve
profil dosyalarını okumaz.

Bu bir düzeltmedir, yeniden yazım değil:

1. Önce bulguların işaret ettiği cümleleri tam ifadeleriyle listele. Yalnızca
   onları `Edit` ile değiştir; `Write` ve script ile değiştirme yok. Temiz
   cümle harfi harfine kalır.
2. Dosya başına en çok **4 `Edit`**. Beşincisi gerekiyorsa dur, raporda
   `REWRITE_NEEDED <KEY> <LANG>: <neden>` yaz.
3. Uydurma yasağı: kaynakta olmayan isim, sayı, alıntı, neden, duygu
   yazılmaz. Her olgu, isim, sayı, tarih kalır; kaynaktan gelen alıntı
   kelimesi kelimesine kalır. Bulgu bir olguyu sorguluyorsa brief'e bak;
   brief'te yoksa cümleyi sadeleştir.
4. Bütün işaretler yerinde ve aynen kalır: `[[…]]`, `$$…$$`, `&&…&&`,
   `%%context:… | … :: …%%`, `@@…@@`, `##…##`, `**…**`.
5. Çıktı girdiden uzun olamaz. Tek istisna: bulgu "kısa" diyorsa brief'teki
   kullanılmamış bir olgu tek cümleyle eklenir.
6. Bir izi başka bir izle değiştirme. Uzun çizgi ve noktalı virgül ekleme.
   Silinen karşıtlık başka kelimeyle geri gelmez.
7. Bulgu limit veriyorsa ("keep ≤ 2") limitin altına in.

Bittiğinde 1. adımdaki `validate-dir` komutunu o dosya için bir kez çalıştır.

Alt ajan raporu, en çok beş satır: dosya, `Edit` sayısı, hangi bulgular
kapandı, kalan bulgu ya da `REWRITE_NEEDED`, son satır
`MODEL: <çalıştığın model kimliği ya da "bilinmiyor">`.

## 3. Geri dönüş

`REWRITE_NEEDED` gelen dil `hikaye-yaz`'a geri döner: aynı `KEY` ve `LANG`,
yanında bulgu listesi. Yazar dosyayı baştan yazar. Sonra 1. adım yeniden
çalışır. Bir dil için en çok **bir** yeniden yazım turu; ikinci kez de
geçmezse moderatör o dili "elle bakılacak" diye raporlar ve devam eder.

## Sonuç

Dil başına `N/N passed` ve geçmeyen `KEY` + neden. Hata (`✗`) kalan dosya
yayına gitmez. Yalnızca uyarı (`!`) kalan dosya raporda uyarısıyla listelenir;
karar kullanıcınındır.

Script'in ölçmediği kurallar (askıdaki nokta, aynalama, kartların konuşma
dili, tekrar eden olgu, açıklanan alıntı) bu adımda denetlenmez. Onları
kullanıcı okurken görür.
