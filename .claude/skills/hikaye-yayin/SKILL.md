---
name: hikaye-yayin
description: Denetimden geçen P1 hikâyelerinin meta alanlarını yazar ve apply-writer.mjs ile yerel albor.db'ye işler. YALNIZCA kullanıcı "DB'ye yaz" dediğinde çalışır. Kullan when: DB'ye yaz, hikâyeleri yayınla, meta alanlarını üret, hikaye-yayin.
model: claude-haiku-5-5
---

# hikaye-yayin

**Model:** `claude-haiku-5-5`.

## Ne zaman

Yalnızca kullanıcı bu oturumda açıkça "DB'ye yaz" dediğinde ve hangi
anahtarların yazılacağını söylediğinde. Moderatör kendiliğinden başlatmaz.
Onay başka bir gruba ya da sonraki tura taşınmaz.

## Sınırlar

- `assets/albor.db`'ye yalnızca `scripts/p1/apply-writer.mjs` ve (yeni hikâye
  için) `scripts/p1/add-story.mjs` yazar. `sqlite3` ile yazma yok.
- Supabase'e, `staging/p1/` altına, `apply-to-db.mjs` ve `publish-local.mjs`
  script'lerine dokunma.
- Hikâye metnini değiştirme. Araştırma ve web yok.
- **Uydurma yasağı:** kaynakta olmayan isim, sayı, alıntı, neden, duygu yazılmaz. Meta alanlarının
  kaynağı brief ve bitmiş hikâyedir.

## 1. Yeniden doğrula

Her dil için:

```bash
node scripts/p1/validate-dir.mjs <LANG> staging/p1-writer/<LANG> <KEY...>
```

Dört dilde de `OK` olmayan anahtarı listeden çıkar ve raporla.

## 2. Meta

Her anahtar için `staging/p1-writer/meta/<KEY>.json`. Kaynak: o anahtarın dört
dildeki bitmiş hikâyesi ve brief'i. Her dilin alanı o dilin hikâyesinden
yazılır, başka dilden çevrilmez.

```json
{
  "story_id": null,
  "verdict": "keep",
  "verify_note": "brief'in confidence_note özeti",
  "title_changed": { "tr": true, "en": true, "es": true, "de": true },
  "tr": { "title": "…", "description": "…", "hook": "…", "one_minute_summary": "…" },
  "en": { … }, "es": { … }, "de": { … }
}
```

- `title`: kısa, hikâyeye özgü; tıklama tuzağı ve soru-başlık kalıbı yok.
- `description`: bir iki cümle, sonucu ele vermez.
- `hook`: tek cümle; hikâyenin `[[open]]` cümlesinin kopyası olmaz.
- `one_minute_summary`: durum, eylem, sonuç. Brief'te olmayan olgu girmez.

## 3. Yeni hikâye için satır aç

Anahtar sayısal bir `story_id` değilse (`218-02` gibi) DB'de satırı yoktur.

1. Kitap DB'de kayıtlıysa (`list_no` var): meta'dan `add-story.mjs` için spec
   yaz (`staging/p1-writer/meta/<KEY>.spec.json`): `book.list_no`,
   `story.title` ve `story.description` dört dilde, `story.quality`
   (`confidence` `low` ise `weak`, değilse `strong`), `story.version`.
2. Kitap DB'de yoksa DUR. Kitap künyesi ve kategori kullanıcıdan gelir.
3. Önce kuru çalıştır, sonra gerçek:

```bash
node scripts/p1/add-story.mjs staging/p1-writer/meta/<KEY>.spec.json --dry-run
node scripts/p1/add-story.mjs staging/p1-writer/meta/<KEY>.spec.json
```

4. Script'in yazdığı yeni `id` ile dosyaları yeniden adlandır: `brief/`,
   `meta/` ve dört dilin `.md` ile `.variants.json` dosyaları `<KEY>` →
   `<id>`. Brief ve meta içindeki `story_id` alanını da `id` yap.

## 4. DB'ye yaz

Sürüm etiketi: `staging/p1-writer/hat-durumu.json` içinde hikâyenin `surum`
alanı varsa onu kullan. Yoksa kullanıcıya sor; söylemezse `SON55`.

```bash
node scripts/p1/apply-writer.mjs <ETİKET> tr,en,es,de <id...> --dry-run
node scripts/p1/apply-writer.mjs <ETİKET> tr,en,es,de <id...>
```

Kuru çalıştırmanın çıktısında `SKIP` ya da `MISS` varsa gerçek yazıma geçme,
raporla. Script her çalıştırmada DB'yi `assets/_db_backups/` altına yedekler.

## Rapor

Yazılan id sayısı ve `KEY → id` eşlemesi, atlananlar ve nedeni, yedek
dosyasının adı, `MODEL: <çalıştığın model kimliği ya da "bilinmiyor">`.
Sonra kullanıcıya iki hatırlatma: uygulama yeni DB'yi
`src/db/db.js` içindeki `DB_VERSION` artınca yükler; kuyruk
`node scripts/story-pipeline/sync-inventory.mjs` ile eşitlenir. İkisini de
kendin çalıştırma.
