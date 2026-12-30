# Albor hikâye yapısı

Bu dosya uygulamanın amacını, hikâyenin kullanıcıya vermek istediğini ve
ekranda görünen başlıkları tutar. Metnin nasıl yazılacağını anlatmaz.

## Uygulamanın amacı

Albor, kitaplardan ve gerçek olaylardan kısa hikâyeler sunan bir mobil
uygulamadır. Karmaşık bilgiyi sadeleştirir ve günlük hayata taşınabilecek bir
fikir bırakır. Diller: Türkçe, İngilizce, İspanyolca, Almanca.

## Hikâyenin kullanıcıya vermek istedikleri

- Telefonda bir oturuşta bitirilen, akılda kalan bir hikâye.
- Kendini hikâyenin içinde görmek ve kendi hayatından bir cevap bulmak.
- Yanında taşıyacağı tek bir cümle.
- Hikâyeyi bir sohbette anlatabilmek.

## Hikâye detayı ve sonrasındaki başlıklar

İçerik `story_translations.content` alanında, aşağıdaki sırayla durur.

| Etiket | Ekrandaki başlık | Ne verir | İşaret |
|---|---|---|---|
| `[[open]]` | başlıksız | Hikâyeye giriş | düz metin |
| `[[story]]` | Hikâye | Olayın kendisi | düz metin, `> alıntı`, en çok bir `##vurgu##` |
| `[[lessons]]` | Bu hikâyeden ne çıkarıyoruz? | Çıkarımlar | her satırda bir `$$**Başlık.** metin$$` |
| `[[reflect]]` | Kendine Sor | Okurun kendine soracağı sorular | `**Katman adı**`, altında `- soru`; en sonda tek `&&soru&&` |
| `[[use]]` | İlk adımın | Okurun kendine uygulayacağı kart (`self`) | `%%context:self \| Durum :: "cümle"%%` |
| `[[pocket]]` | Cebinize koyun | Yanında taşıyacağı cümle | tek `@@cümle@@` |

`[[reflect]]` katmanları: **Günlük hayat ve alışkanlıklar**, **Yargılar ve kör
noktalar**, **Sorumluluk ve dönüş**.

Son karttaki kapanış sorusu, ilk adım ve cep cümlesi "Bir An Dur" ve "Hayata
Geçir" başlıklarının altında toplanır.

Hikâyenin yanında duran alanlar: `title`, `description`, `hook`,
`one_minute_summary` ("1 dakikalık anlatım").

## Sohbette kullan

| Ekrandaki başlık | Kaynak |
|---|---|
| Nerede kullanacaksın? | `[[use]]` kartları: `%%context:<ortam> \| Durum :: "cümle"%%` |
| 30 saniyede anlat | `thirty_sec` |
| Sesli prova | seçilen cümle ya da 30 saniyelik anlatım |

Ortamlar: Toplantı (`meeting`), Birebir (`oneonone`), Aile (`family`), Sosyal
(`social`). `self` kartı bu ekranda görünmez, hikâyenin sonunda durur.

`<id>.variants.json` alanları:

- `thirty_sec`: 30 saniyelik anlatım.
- `question`: boş (`""`) bırakılır.
