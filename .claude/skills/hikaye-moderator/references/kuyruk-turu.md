# Kuyruk turu (D adımı) — ayrı prompt

Bu dosya `hikaye-moderator`'ün kuyruğu toplu işleme prompt'udur. Önkoşul:
pilot kapıları (yalnızca `en`, sonra `es`/`tr`/`de`) kullanıcı tarafından
onaylanmış olmalı. Onay yoksa başlama, söyle.

Kurallar, modeller, kapılar ve rapor biçimi `../SKILL.md`'dedir; burada
yalnızca tur döngüsü var.

## Bir tur = 10 başlık

1. **Seç.** `albor-proje-dokumanlari/KUYRUK.md`'den, DB'de kayıtlı kitaplardan 10 başlık. Durum
   defterinde `yayinda`, `hazir` ya da `ikinci-kaynak-gerek` olanı atla.
   Aynı tura aynı kitaptan en çok iki başlık; kategorileri karıştır.
   `SKILL.md`'deki yinelenme kontrolünü her başlık için yap; DB'de olanı
   atla ve yerine sıradakini al. Kapsam dışı (kitaba dayanmayan) başlığı
   alma. Seçimi tek satırla bildir, onay bekleme.

   `albor-proje-dokumanlari/KUYRUK.md` satırındaki "Sure" ve "Kelime" değerleri bu hatta
   kullanılmaz; uzunluk `scripts/p1/lang-config.mjs`'ten gelir.
2. **Brief.** `SKILL.md` adım 2. Kapıdan düşen başlığın yerine yenisini
   alma; tur 10'dan azla devam eder.
3. **Yazım.** `SKILL.md` adım 3: her hikâyede 4 dil aynı anda, ayrı
   bağlamlarda. Aynı anda en çok 3 hikâye (12 alt ajan); bitince sıradaki 3.
4. **Denetim.** `SKILL.md` adım 4.
5. **Dur.** Kapı raporunu ver (adım–model tablosuyla). Sonraki tura
   yalnızca kullanıcı "devam" deyince geç. DB'ye yazım yalnızca kullanıcı
   "DB'ye yaz" deyince, saydığı anahtarlar için.

Kuyrukta seçilebilir başlık kalmadıysa dur ve söyle; `book-scout` ya da
`queue-auditor` çağırma, kullanıcıya öner.
