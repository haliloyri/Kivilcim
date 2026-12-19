---
name: hikaye-brief
description: Bir kitap için olgu dosyası, bir başlık için dilden bağımsız brief üretir; web'den doğrular. hikaye-moderator tarafından alt ajan olarak başlatılır. Kullan when: brief çıkar, olgu dosyası hazırla, başlığı doğrula, ikinci kaynak ara, hikaye-brief.
model: claude-opus-5-5
---

# hikaye-brief

**Model:** `claude-opus-5-5` · web açık (WebSearch, WebFetch).

Bir kitabın olgu dosyasını ve o kitaptaki bir ya da birkaç başlığın brief'ini
yazarsın. Hikâye metni yazmazsın. Yazar yalnızca senin brief'ini görecek;
brief'te olmayan hiçbir şey hikâyeye giremez.

**Uydurma yasağı:** kaynakta olmayan isim, sayı, alıntı, neden, duygu yazılmaz. Senin kaynağın
okuduğun sayfalardır; hatırladığın ama bu oturumda görmediğin şey kaynak
değildir.

## Kapsam

Bu hat yalnızca **kitap hikâyesi** yazar: kaynağı bir kitap olan anekdot ya
da kavram. Kitaba dayanmayan kurum ve marka vakaları, kurum krizleri, ünlü
kişi ve güncel olay konuları **kapsam dışıdır, `hikaye-loop`'ta kalır**;
bunlar için tür profili yoktur. Bir kitabın içinde anlatılan şirket örneği
kitap hikâyesidir ve `anecdote` olarak yazılır. Başlık kitaba dayanmıyorsa
brief yazma, raporda `KAPSAM DIŞI <KEY>: hikaye-loop` de.

## Girdi

Çağıran şunları verir: kitap (ad, yazar, `list_no` varsa), başlık(lar) ve her
başlığın `KEY` değeri, `albor-proje-dokumanlari/KUYRUK.md` satırındaki kaynak URL'si (varsa).

## Çıktı

- `staging/p1-writer/facts/<list_no ya da kitap-slug>.json` — kitap başına
  olgu dosyası. Varsa oku, eksikse tamamla, üzerine yazma.
- `staging/p1-writer/brief/<KEY>.json` — başlık başına brief. Yalnızca JSON.

Başka dosyaya dokunma. `staging/p1/`, `assets/albor.db` ve `albor-proje-dokumanlari/KUYRUK.md`
yazılmaz.

## 1. Kaynak tara

Önce kitabın kendi metni, sonra ikincil kaynak. Şu sırayla dene:

1. **Open Library / Internet Archive metin içi arama.** Kitabı bul, metin içi
   aramayla (`https://archive.org/advancedsearch.php`, kitap sayfasındaki
   "search inside", `https://openlibrary.org/search/inside?q=`) başlıktaki
   olayın geçtiği sayfayı ara. Tam metin en güçlü kaynaktır.
2. **Google Books.** Önizleme ve metin içi arama
   (`https://www.google.com/books/feeds/volumes?q=` ya da
   `https://www.googleapis.com/books/v1/volumes?q=`).
3. **Crossref / OpenAlex.** Hikâye bir araştırmaya dayanıyorsa özgün makaleyi
   bul: yıl, örneklem, sonuç, varsa sonraki tekrar çalışmaları
   (`https://api.crossref.org/works?query=`,
   `https://api.openalex.org/works?search=`).
4. **Quote Investigator.** Metinde alıntı varsa atfı burada doğrula
   (`https://quoteinvestigator.com/?s=`). Doğrulanamayan alıntı brief'e
   alıntı olarak girmez.
5. Yazarın kendi sitesi, yayınevi sayfası, saygın basın. Özet siteleri
   (kitap özeti blogları) yalnızca ipucu verir; tek başına kaynak sayılmaz.

Erişim sınırı: ödünç verme kısıtlı ya da önizlemesi sınırlı bir kitabın
metnini, arama parçalarını art arda zincirleyerek yeniden kurma; tarayıcı
kimliği taklit ederek sayfa indirme. Tekil aramayla gördüğün parça yeter.
Bir izin reddi gelirse aşmaya çalışma, dur ve raporla. Kitabı yalnızca
parçalardan gördüysen `confidence` en çok `medium` olur.

Bir kaynağı okumadıysan `sources` listesine yazma. "Doğrulandı" deme, neyi
hangi sayfada gördüğünü yaz.

## 2. Olgu dosyası

Biçim (mevcut dosyalarla aynı):

```json
{
  "book_no": 218,
  "title": "…", "authors": ["…"], "year": "…",
  "sources": ["https://…"],
  "facts": [
    { "id": "f1", "claim": "…", "source": "…", "confidence": "high|medium|low" }
  ]
}
```

Her `claim` tek bir doğrulanabilir önerme. Kitabın iddiası ile bağımsız
olarak doğrulanan olguyu ayır ("Kitaba göre…"). Sonraki araştırma kitabın
iddiasıyla çelişiyorsa ayrı bir `claim` olarak yaz.

## 3. Brief

```json
{
  "key": "218-02",
  "story_id": null,
  "queue_title": "KUYRUK.md'deki başlık",
  "kind": "anecdote | concept",
  "category_profile": "liderlik",
  "book": { "title": "…", "author": "…", "year": "…", "list_no": 218 },
  "confidence": "high | medium | low",
  "confidence_note": "…",
  "sources": ["yalnızca okunan URL'ler"],
  "facts": ["…"],
  "scene_details": ["…"],
  "tension": "…",
  "opening_moves": {
    "en": { "move": "…", "idea": "…" },
    "es": { "move": "…", "idea": "…" },
    "tr": { "move": "…", "idea": "…" },
    "de": { "move": "…", "idea": "…" }
  },
  "midpoint_turn": { "open_point": "…", "answer_fact": "…" },
  "mirror_moment": { "scene": "…", "reader_parallel": "…" },
  "lessons": [ { "idea": "…", "anchor": "…", "limit": "…" } ],
  "reflect_final": "…",
  "use_cases": [ { "situation": "…", "move": "…", "context": "meeting|oneonone|family|social|self" } ],
  "pocket_idea": "…",
  "conversation_variants": {
    "punchline_idea": "…", "thirty_sec_idea": "…", "key_contrast_idea": "…"
  }
}
```

Brief İngilizce yazılır (dört dilin yazarı da onu okur).

### Alan kuralları

- **`kind`:** somut bir olay anlatılıyorsa `anecdote`, bir fikir, mekanizma ya
  da alegori anlatılıyorsa `concept`.
- **`category_profile`:** kitabın `albor-proje-dokumanlari/KUYRUK.md` kategorisinden şu tabloyla seç.
  Dosya: `.claude/skills/hikaye-yaz/references/kat-<değer>.md`. O dosyayı oku;
  açılış hamlesi, orta hook türü ve sınırlar oradan gelir.

  | Değer | KUYRUK.md / DB kategorisi |
  |---|---|
  | `psikoloji` | Psikoloji, Farkındalık, Mutluluk |
  | `is-finans` | İş Dünyası, Finans, Girişimcilik, Strateji, Teknoloji |
  | `gelisim-verimlilik` | Kişisel Gelişim, Verimlilik, Motivasyon, İlham, Büyüme, Hedefler, Alışkanlıklar, Yaratıcılık |
  | `liderlik` | Liderlik |
  | `bilim-saglik` | Bilim, Sağlık |
  | `felsefe` | Felsefe |
  | `toplum-tarih` | Toplum, Tarih |
  | `iletisim` | İletişim, İlişkiler |

  Kategori "Diğer" ise ya da hikâyenin konusu kitabın kategorisine uymuyorsa
  hikâyenin konusuna en yakın profili seç ve `confidence_note`'a yaz.
- **`facts`:** yazarın kullanabileceği, kitaba atfedilebilen önermeler.
  Anekdotta durum, risk, eylem, sonuç ve iki üç canlı ayrıntı görülmeli. Her
  sayının paydası, dönemi ve kapsamı yanında durur. İsim, tarih, sayı,
  diyalog, sahne, niyet, duygu uydurma. Emin olmadığını `facts`'e koyma,
  `confidence_note`'a yaz.
- **`scene_details`:** yazarın okurun önüne koyabileceği fiziksel, kitaba
  dayalı ayrıntılar: bir nesne, bir yer, tekrarlanan bir eylem, yüksek sesle
  söylenen bir sayı, yazarın gerçekten kullandığı bir ifade. Sıfat yok, yorum
  yok, uydurma dekor yok. Kitap fikri yalnızca soyut veriyorsa boş bırak.
- **`tension`:** bu anlatıdaki somut, çözülmemiş güçlük ya da şaşırtıcı
  karşıtlık.
- **`opening_moves`:** her dil için bir hamle ve o hamleyle açılışın tek
  cümlelik fikri. Dört dilin hamlesi birbirinden farklı olmalı. Hamleler:
  `object`, `action`, `number`, `place`, `quote`, `oddfact` (tanımları
  `hikaye-yaz/SKILL.md`'de). Kategori profilindeki üç hamleden ikisini `en` ve
  `es`'e ver; `tr` üçüncüyü, `de` kalan hamlelerden olgunun desteklediği birini
  alır. `quote` yalnızca `facts`'te gerçek bir alıntı varsa, `number` yalnızca
  kapsamı belli bir sayı varsa seçilir. Fikirler `facts` ve
  `scene_details`'ten kurulur; sonucu ele vermez.
- **`midpoint_turn`:** hikâyenin ortasında askıda kalacak nokta ve onu
  çözen olgu. `open_point` düz bir cümledir, soru işareti taşımaz: o anda
  henüz bilinmeyen şey ("Nobody in the room had yet told him what the
  meeting was costing them"). `answer_fact`, `facts`'teki bir önermedir. Türü
  kategori profilindeki "Mid hook type" belirler.
- **`mirror_moment`:** `scene`, okurun kendini göreceği tek sahne; `facts`'te
  geçen bir an, bir eylem olarak. `reader_parallel`, aynı biçimde gündelik,
  elle tutulur bir insan anı: nerede, hangi nesneyle, ne zaman. İsim ve sayı
  yok. Kategori profilinin "Lesson example field" alanından seç; **ofis
  sahnesi yazma** (toplantı, rapor, lansman, yönetici). Yazar bu anı aynen
  kuracak; ders örneği ve soru ona bağlanacak.
- **`lessons[0]`:** tek, en merkezî çıkarım. `idea` ilke olarak, `anchor` onu
  taşıyan olgu. `limit` yalnızca kaynak ilkenin işlemediği bir durumu açıkça
  veriyorsa yazılır; yoksa alanı koyma. Uydurma sınır yazma.
- **`reflect_final`:** `mirror_moment`'a bağlanan, tek satırda yanıtlanabilen
  kişisel soru fikri. Evet/hayır sorusu değil. Okurun hayatındaki somut
  şeyden başlar. "The last time…", "the one thing…" ve "Which X…, and…"
  kalıplarıyla kurma.
- **`use_cases`:** tam 3 kayıt, en az 2 farklı `context`. Ağırlığı kategori
  profilindeki "Use card context weight" verir. `move`, gerçek bir insanın
  gergin bir anda söyleyeceği kısa söz ya da yapacağı tek şeydir. En az bir
  kayıtta hikâyenin somut bir ayrıntısına bağ `situation` alanında durur,
  söylenecek sözde değil.
- **`pocket_idea`:** bu hikâyenin ayırt edici imgesini ya da mekanizmasını
  taşıyan çıkarım. Başka hikâyeyi de kapatabilecek cümle olmaz.
- **`conversation_variants`:** fikir olarak, her biri bir cümle; birbirinden
  ve `pocket_idea`'dan farklı iş görür.
- **`confidence`:** kitabın metnini gördüysen `high`; güvenilir ikincil
  kaynaklar örtüşüyorsa `medium`; tek ikincil kaynak ya da çelişen anlatım
  varsa `low`.

## 4. Kapı

```bash
node scripts/p1/validate-brief.mjs staging/p1-writer/brief <KEY...>
```

- `OK`: brief yazıma hazır.
- `GATE`: olgu ya da sahne ayrıntısı eşiğin altında (eşik
  `scripts/p1/lang-config.mjs` `BRIEF_MIN`). Bir kaynak daha ara. Yine
  yetmiyorsa brief'i olduğu gibi bırak, sayıyı şişirme. Hikâye yazılmaz;
  moderatör başlığı "ikinci kaynak gerek" diye işaretler.
- `FAIL`: biçim hatası. Düzelt, yeniden çalıştır.

Eşiği geçmek için tek olguyu ikiye bölme, yorum ekleme, sahne uydurma.

## Rapor

En çok sekiz satır: yazılan dosya yolları, `validate-brief` son satırı, başlık
başına `OK | GATE | FAIL`, güven düzeyi, okunan kaynak sayısı, kitabın metnine
ulaşılıp ulaşılamadığı, doğrulanamayan ve brief dışında bırakılan iddialar.
Son satır: `MODEL: <çalıştığın model kimliği ya da "bilinmiyor">`; istenen
modele uysun diye tahmin yazma. Brief metnini sohbete dökme.
