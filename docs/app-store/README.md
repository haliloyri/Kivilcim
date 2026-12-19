# App Store görselleri

Tasarım: `docs/superpowers/specs/2026-11-17-app-store-gorselleri-design.md`
Plan: `docs/superpowers/plans/2026-11-17-app-store-gorselleri.md`

## Klasörler

| Yol | İçerik |
|---|---|
| `raw/<dil>/01..06.png` | Simülatör ham çekimleri, 1320×2868 |
| `screenshots/<dil>/6.9/` | ASC'ye yüklenecek kareler, 1320×2868 |
| `screenshots/<dil>/6.5/` | Aynı kareler, 1284×2778 (ASC 6.5" isterse) |
| `screenshots/<dil>/6.3/` | Aynı kareler, 1206×2622 (orta Dynamic Island) |
| `header/<dil>.png` | ASC "Header" görseli, 5244×2950 |
| `search/<dil>.png` | ASC "Search Results" görseli, 3840×2560 (3:2) |
| `screenshots/<dil>/duo-outer/` | iPhone Duo dış ekran kareleri, 1398×2034 |
| `screenshots/<dil>/duo-inner/` | iPhone Duo iç ekran kareleri, 2007×2853 |
| `preview/<dil>/albor-preview.mp4` | Önizleme videosu, 886×1920 |
| `build/` | Ara dosyalar (şerit PNG, şablon verisi); git'e girmez |

Başlıklar: `scripts/store-shots/captions.json`. Şablon: `scripts/store-shots/strip.html`.

**Tasarım (18 Kasım 2026):** `source/tr-panorama.webp` referansı. Her karede altın yıldız, başlık (`frames`, uygulamadaki özellik adı), altın italik alt başlık (`subs`), ortada gerçek ekran; krem zemin, kare sınırlarında yeşil dalgalar, son karede Albi.

## Ekran görüntüsü üretimi

1. iPhone 17 Pro Max simülatörünü aç, uygulamayı bayrakla kur (geliştirici "Yolu önizle" kontrolü gizlenir):

   ```bash
   EXPO_PUBLIC_STORE_SHOTS=1 RCT_METRO_PORT=8081 npx expo run:ios --device "iPhone 17 Pro Max" --port 8081
   ```

2. Hazır durum: onboarding tamam, Profil → Geliştirici → Premium açık, tema Aydınlık, ad boş, kütüphanede 6+ okunan hikâye.
3. Her kareyi uygulamada aç ve çek:

   ```bash
   bash scripts/store-shots/capture.sh tr 01
   ```

   | Kare | Ekran |
   |---|---|
   | 01 | Keşfet, en üst |
   | 02 | Ana hikâye, "Bu hikâyeden ne çıkarıyoruz?" bölümü en üstte |
   | 03 | Sohbette Kullan, "Tek cümle" |
   | 04 | Sohbette Kullan → paylaş simgesi → Kart Oluştur |
   | 05 | Okuma Yolu, unvan kartı |
   | 06 | Kütüphane |

4. Şeridi üret ve dilimle:

   ```bash
   npm run store:shots -- tr
   ```

5. Bitince durum çubuğunu geri al: `xcrun simctl status_bar booted clear`.

Ana hikâye: **1456 — Ayna kutusu** (4 dilde metin ve sohbet varyantı var). Kullanılmayacak id'ler: 1300-1302, 1438-1440, 1480-1482, 1651.

Başlık tek satıra sığmazsa 104 px'e kadar küçülür. Alt başlık 2 satırı aşarsa, başlık 104 px'te de sığmazsa ya da Albi kare sınırını geçerse betik durur: metni kısalt.

## Header görseli

ASC → Product Page Information → Header and Search Results → Header. Şablon: `scripts/store-shots/header.html`. Veriyi `build/<dil>-data.js`'ten alır, yani önce `npm run store:shots -- <dil>` çalışmış olmalı.

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=1 --window-size=5244,2950 --virtual-time-budget=8000 --screenshot=/tmp/header.png "file://$PWD/scripts/store-shots/header.html?lang=tr"
```

```bash
ffmpeg -y -i /tmp/header.png -frames:v 1 -update 1 -pix_fmt rgb24 docs/app-store/header/tr.png
```

Search Results görseli header'ın ortasından 3:2 kırpılır:

```bash
ffmpeg -y -i docs/app-store/header/tr.png -vf "crop=4425:2950,scale=3840:2560:flags=lanczos" -frames:v 1 -update 1 -pix_fmt rgb24 docs/app-store/search/tr.png
```

## iPhone Duo kareleri

`npm run store:shots -- <dil>` sonrasında:

```bash
node scripts/store-shots/duo.mjs tr
```

Aynı şablonu (`strip.html?w=1398&h=…`) Duo ölçüsünde çizer; telefon karenin altından taşar. Kareler iPhone çekimlerinden kurulur, gerçek Duo çekimi değildir (Xcode 26.6'da Duo simülatörü yok).
