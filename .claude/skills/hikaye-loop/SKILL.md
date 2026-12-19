---
name: hikaye-loop
description: Kitap dışı hikâyeler için keşif → onay → yazım döngüsünü KONU_KUYRUGU.md üzerinden yürütür (marka vakaları, kurum krizleri, ünlü kişiler, dünya tarihi, güncel olaylar). Kullan when: keşif turu, yeni konu bul, konu adayı getir, onaylananları yaz, kuyruktaki onaylı konuları yaz, konu kuyruğu durumu, vaka döngüsü, hikaye-loop. Kitap hikâyeleri için hikaye-pipeline'ı kullan.
---

# Konu Döngüsü — Keşfet → Onay → Yaz

Durum dosyası: `albor-proje-dokumanlari/KONU_KUYRUGU.md`. Kutuları (`[ ]`, `[x]`, `[-]`) **yalnızca kullanıcı** değiştirir. Döngü yalnız `Durum:` satırı ekler/günceller ve yeni aday turu ekler.

İki kapı var; ikisinde de **dur ve kullanıcıyı bekle**:

1. **Kapı 1 — konu onayı:** kullanıcı adayları `[x]`/`[-]` ile işaretler.
2. **Kapı 2 — DB onayı:** `ingest-batch.mjs --confirm` yalnız kullanıcının açık "DB'ye yaz" onayıyla çalışır. `hikaye-pipeline`'daki kural aynen geçerli.

## Her çağrıda önce durumu ölç

```bash
node scripts/story-pipeline/topic-dedup.mjs --status
```

İsteğe göre modu seç:

| İstek | Mod |
|---|---|
| "keşif turu", "yeni konu bul", "aday getir" | **A. Keşif** |
| "onaylananları yaz", "onaylıları yaz" | **B. Yazım** |
| "K-003 onay, K-004 ret" gibi sohbetten karar | **C. İşaretleme** |
| "DB'ye yaz", "onaylıyorum" (bir batch için) | **D. Yayın** |
| "durum", "kuyrukta ne var" | `--status` çıktısını özetle, dur |

## A. Keşif

1. `vaka-scout` ajanını çağır. Kullanıcı dağılım ya da konu yönü verdiyse (örn. "bu tur 4 güncel olsun") prompt'a ekle; vermediyse varsayılan: 10 aday, her hattan 2.
2. Ajan döndükten sonra doğrula: `--status` çıktısında `aday` 10 artmış olmalı. Artmadıysa `albor-proje-dokumanlari/KONU_KUYRUGU.md`'deki biçim hatasını düzelt.
3. Kullanıcıya sun: adayların tek satırlık listesi (`K-0NN · hat · Başlık · Viral NN`) ve şu hatırlatma: "`albor-proje-dokumanlari/KONU_KUYRUGU.md`'de `[x]` onay, `[-]` ret işaretle; ya da bana 'K-010, K-012 onay; K-011 ret' yaz. Sonra 'onaylananları yaz' de."
4. **Dur.** Kapı 1.

## B. Yazım

Hedef: `[x]` işaretli ve `Durum:` satırı olmayan bütün adaylar. Üst sınır yok; 10'arlı batch'lere böl.

1. **Version'ı sor** (hikaye-pipeline kuralı). Önceki vaka batch'leri `VAKA1` kullandı; öneri olarak sun, varsayma.
2. Hedef adayları son kez tekrar kontrolünden geçir:
   ```bash
   node scripts/story-pipeline/topic-dedup.mjs --only K-010,K-012,...
   ```
   `TEKRAR` çıkan aday yazılmaz: `Durum: yazılamadı — tekrar: <bulgu>` yaz ve kullanıcıya söyle.
3. Her batch için hedef satırlara `Durum: yazımda` ekle.
4. Batch numarası: `ls staging/batch-VAKA-*.json` içindeki en büyük numaranın bir fazlası (`batch-VAKA-006.json`, …).
5. **Koleksiyon `list_no`'sunu belirle.** `albor-proje-dokumanlari/KONU_KUYRUGU.md > Açılmış koleksiyon satırları` tablosuna bak. Adayın koleksiyon + kategori çifti varsa o `list_no`, yoksa yeni `list_no` (DB ve staging'deki en büyük + 1) ve `new_book`.
   - `category_id` için aynı `bt.category_name`'i taşıyan mevcut bir kitabın `category_id`'sini kullan: `sqlite3 assets/albor.db "SELECT b.category_id, COUNT(*) FROM books b JOIN book_translations bt ON bt.book_id=b.id AND bt.lang_code='tr' WHERE bt.category_name='<Kategori>' GROUP BY 1 ORDER BY 2 DESC LIMIT 1"`
   - 4 dilli `category_names` için aynı kaynağın `book_translations` satırlarını kullan; Türkçe kalmış en/es dil adlarını (DB'de var) kopyalama, doğru çevirisini yaz.
6. **`story-producer`'ı çağır**, her batch için bir kez. Prompt'a şunları açıkça yaz:
   - `version` değeri; batch dosya yolu (`staging/batch-VAKA-NNN.json`); `kind` (`new_story` ya da yeni koleksiyon varsa `new_book`).
   - Her aday için `albor-proje-dokumanlari/KONU_KUYRUGU.md`'deki bloğun tamamı (Olay, Açılış, Ders, Kategori, Etiketler, Kaynaklar, Risk) ve koleksiyon `list_no` / `category_id` / 4 dilli koleksiyon adları.
   - **Vaka modu kuralları:** kitap yok, `gap-report`'tan iş alma; `book.author` ve `book.publish_year` boş; `story.is_case: 1`; `story.brand_tags` adaydaki etiketler; `story.sources` en az 2 URL (adaydakileri aç ve doğrula, gerekirse daha iyisini bul); olgu paketi kaynaklardan; adayın `Risk:` satırındaki uyarılara uy.
   - `guncel` hattı: `story.flag_note: "as of YYYY-MM-DD"`. Ölümlü olaylarda `story.sensitive: 1`.
   - Örnek olarak `staging/batch-VAKA-002.json` (mevcut koleksiyon) ve `staging/batch-VAKA-003.json` (yeni koleksiyon) biçimine bakabileceğini söyle.
7. **Etiket sözlüğü.** Batch'teki her etiketi `albor-proje-dokumanlari/VAKA_HIKAYELERI_ENTEGRASYON_PLANI.md > Etiket sözlüğü` tablosunda ara; eksikleri `| \`etiket\` | Özne | Tür |` satırı olarak ekle. `validate-batch` sözlük dışı etiketi hata sayar.
8. **Doğrula:** `node scripts/story-pipeline/validate-batch.mjs staging/batch-VAKA-NNN.json`. Hata varsa `story-producer`'a düzelttir (aynı ajana SendMessage) ve yeniden doğrula. 0 hata olmadan ilerleme.
9. **Olgu denetimi:** `quality-reviewer` ajanını batch dosyasıyla çağır. Açık bulgu varsa düzelttir, yeniden doğrula.
   - Not: `hikaye-editor` P1 formatı (`staging/p1-writer/`) içindir; bu batch JSON hattında kullanılmaz.
10. Batch'teki her adayın `Durum:` satırını `staging/batch-VAKA-NNN.json` yap. Yazılamayan aday için `Durum: yazılamadı — <neden>`.
11. Kullanıcıya sun (hikaye-pipeline §6 biçimi): kayıt sayısı, koleksiyonlar, doğrulama sonucu, kaynaklar, tr `punchline`'lar, onay komutu. **Dur.** Kapı 2.

## C. İşaretleme

Kullanıcı sohbette karar verdiyse ("K-010 onay, K-011 ret"), yalnız o satırların kutusunu değiştir: onay → `[x]`, ret → `[-]`. Başka satıra dokunma. Ardından `--status` ile doğrula ve "yazayım mı?" diye sor; kullanıcı yazımı da istediyse B'ye geç.

## D. Yayın — yalnız açık onayla

1. `node scripts/story-pipeline/ingest-batch.mjs staging/batch-VAKA-NNN.json --confirm`
2. `node scripts/story-pipeline/sync-inventory.mjs`
3. Yeni `story_id`'leri bul: `sqlite3 assets/albor.db "SELECT s.id, st.title FROM stories s JOIN story_translations st ON st.story_id=s.id AND st.lang_code='tr' WHERE s.version='<version>' ORDER BY s.id DESC LIMIT 20"` ve ilgili adayların `Durum:` satırını `DB'de story_id:NNNN` yap.
4. Yeni koleksiyon açıldıysa `Açılmış koleksiyon satırları` tablosunda `Nerede` sütununu `DB` yap.
5. Uygulamanın yeni DB'yi kopyalaması için `src/db/db.js` içindeki `DB_VERSION` artırılmalı. Bunu kullanıcıya hatırlat; birden çok batch peş peşe yayınlanacaksa sonda bir kez artırmak yeterli.

