# Tasarım yenileme: yapılacaklar

Son güncelleme: 9 Aralık 2026.
Kapsam: açılış (launch) ve ana ekran (main, Keşfet sekmesi).
Kaynak: `assets/screenshots/launch.PNG`, `assets/screenshots/main.PNG` ve aynı günkü çalışma ağacı.

## Birincil hedef

Uygulamayı açan kişi açılışta sade bir marka işareti görür. Ana ekranda ekranın üst yarısında okuyacağı hikâyenin adını, hemen altında listenin başını görür. Her bilgi ekranda bir kez geçer, süs yazının üstüne binmez, kutu sayısı azalır. Ekran şablondan üretilmiş gibi durmaz.

Bugünkü durum (main.PNG): ilk liste satırı ekran yüksekliğinin %81'inde başlıyor, tek ekranda yaklaşık 16 yuvarlak kutu var, seri ve günlük sayaç ikişer kez yazıyor, güneş ışını hero başlığının üstünden geçiyor.

## Bu dosya nasıl kullanılır

- Kodlayan model her oturumun başında şunları okur: `CLAUDE.md`, `DESIGN.md`, bu dosyanın 1, 2 ve 3. bölümleri, sonra çalışacağı faz.
- Bir oturumda tek faz işlenir. Faz içinde görevler sırayla yapılır; bir görev doğrulanmadan sonrakine geçilmez.
- Satır numaraları 9 Aralık 2026 çalışma ağacına göredir ve her görevden sonra kayar. Değişiklikten önce verilen tanımlayıcıyı `grep -n` ile bul.
- Ekran görüntüleri cihazdaki derlemeden alındı. `src/screens/HomeScreen.js` ve `src/locales/i18n.js` dosyalarında commit edilmemiş değişiklik var. Kod ile görüntü ayrışırsa çalışan uygulamaya bak.
- Kullanıcı istemeden commit atma.
- Görev sırası: T1, T2, L1-L3, M1-M10, V1-V4. M9 en riskli görevdir ve bilerek sona yakın durur.

## Durum

9 Aralık 2026 akşamı itibarıyla:

- T1, T2, L1, L2 ve L3 uygulandı. Launch ekranı `hedef-launch.png` ile örtüşüyor.
- Ana ekran, kullanıcının isteğiyle yerinde değiştirilmedi. `hedef-main.png` tasarımı ikinci ana sayfa olarak `src/screens/HomeHorizon.js` dosyasında kuruldu. Klasik ana sayfanın sağ üstündeki "Yeni tasarım" bağlantısı bu görünümü açar, yeni görünümün sağ üstündeki "Klasik" bağlantısı geri döner. Seçim bellekte tutulur, uygulama yeniden açılınca klasik görünüm gelir.
- Yeni görünüm M1, M2, M3, M4, M6 ve M7'yi karşılar. Veriyi ve işleyicileri `HomeScreen` verir, `HomeHorizon` yalnızca çizer. Liste satırları `StoryCard` bileşeninin yeni `flat` seçeneğiyle çizilir, klasik liste eski kart görünümünü korur.
- M10 uygulandı. Bu iki metin klasik ana sayfada da görünür.
- M5 açık. Yeni görünümde "Senin için seçtiklerimiz" bölümü ve rozet şeridi yok. Seçilen hikâyeler üst bloktaki "Sonraki adım" üzerinden sırayla açılır.
- M8 ve M9 yapılmadı. Sekme çubuğu ve klasik ana sayfadaki arama alanı olduğu gibi duruyor. Yeni görünümde arama ikonu `Search` ekranını açar.
- Launch'tan slogan kalkınca giriş animasyonu yaklaşık 1700 ms'de bitiyor. `src/navigation/AppNavigator.js` içindeki `LAUNCH_MIN_MS` buna göre 3050'den 2700'e indi.
- Durum çubuğu: `HomeScreen` kendi `StatusBar` bileşenini iki görünümde de açık tutar. `HomeHorizon` açık renkli olanı yalnızca sekme odaktayken ekler.
- Doğrulama: uygulama testleri geçti. Launch ve yeni ana sayfa, örnek veriyle react-native-web üzerinde açık ve koyu temada görüldü. Uygulamanın tamamı iOS ya da Android'de çalıştırılmadı, V2 ve V3'teki cihaz kontrolleri açık.
- Bilinen iki küçük kusur açık. Açık temada Paywall yeni görünümün üstünde açılınca petrol şeridin üzerindeki durum çubuğu ikonları koyu kalır. Yeni görünümde uzaktaki bir kategori seçilip klasiğe dönülünce klasik kategori şeridi başa sarar, seçili kategori ekran dışında kalabilir.

Yeni görünüm benimsenirse sıradaki iş klasik içeriği ve iki bağlantıyı kaldırmak, sonra M5, M8 ve M9'u karara bağlamak.

## 1. Genel kurallar (tüm ekranlar)

Bu kurallar launch ve main için yazıldı, diğer ekranlar da aynı kurallarla işlenecek. Her görevin "Neden" satırı bu kurallara numarasıyla atıf yapar.

### G1. Kutu son çaredir

Hiyerarşiyi önce yazı boyutu, ağırlık ve boşlukla kur. Zemin, çerçeve ve köşe üçlüsünü iki durumda kullan: grup tek parça dokunulabiliyorsa ya da farklı bir yüzeyi ayırıyorsa (hero, alt sayfa, modal). Kutu içine kutu koyma: kartın içinde renkli karo, karonun içinde ikon olmaz. Liste satırı kart olmaz, ince ayraçla ayrılır.

### G2. Köşe değerleri

Dört değer var: `layout.radius.thumb` (8), `layout.radius.button` (14), `layout.radius.card` (22), `layout.radius.full` (999). `full` yalnızca daire ikon düğmesinde, filtre çipinde ve anahtarda kullanılır. Başka sayı yazma. `featuredCard` (24) ve `categoryPill` (25) yeni kodda kullanılmaz.

### G3. Yazı boyutları

`typography.scale` kullan: `caption` 12, `label` 14, `body` 16, `title` 20, `display` 26. Yarım punto yok. Tek ekran görünümünde en çok dört boyut bulunur.

Bir yüzeyde (hero, kart, alt sayfa) tek büyük yazı bulunur. Selamlama ve tarih gibi yardımcı satırlar `label` ya da `body` boyutunda, tek satır kalır. Aynı yüzeyde "küçük satır, altında büyük satır" kalıbı iki kez kurulmaz.

### G4. Yazı tipi

Playfair Display üç yerde kullanılır: "Albor" wordmark'ı, sekme kökündeki ekran başlığı ve hikâye adı. Ağırlığı `PlayfairDisplay_600SemiBold`; `PlayfairDisplay_700Bold` yalnızca wordmark'ta kalır. Bölüm başlığı, buton, etiket, sayı ve diğer arayüz metinleri Inter ile yazılır.

Yüklü ağırlıklar: `Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`, `PlayfairDisplay_400Regular`, `PlayfairDisplay_600SemiBold`, `PlayfairDisplay_700Bold`. Bunların dışında font adı yazma.

### G5. Süs

Dekor hiçbir dilde ve hiçbir ekran genişliğinde yazıyla ya da dokunma hedefiyle kesişmez. Bir ekranda tek motif bulunur. Serpiştirilmiş nokta, yıldız, dalga, hale, parlama ve zemin gradyanı kullanılmaz. `DESIGN.md` içindeki mor-mavi gradyan yasağı sürer. Güneş motifi tek bileşenden gelir: `src/components/HeroSun.js`.

### G6. Tekrar yok

Bir bilgi (seri, günlük sayaç, ilerleme) bir ekranda bir kez görünür. Aynı hedefe giden giriş de bir kez bulunur: sekme çubuğunda olan hedefe ekran içinden ikinci bir düğme konmaz.

### G7. Büyük harfli etiket

Büyük harfli, harf aralıklı etiket bir ekranda en çok bir kez kullanılır ve gerçekten bir grubun adıdır (ayar bölümü gibi). Başlığın üstüne süs olarak konmaz.

### G8. Metin

- Başlık ve buton tümce düzeninde yazılır, yalnızca ilk harf büyüktür: "Devam et", "Daha fazla hikâye". Özel adlar ve Almancadaki ad büyük harfleri korunur.
- Arayüz metninde ve hikâye başlığında uzun çizgi kullanılmaz. Virgül, iki nokta ya da iki ayrı satır kullan.
- Ekran ya da bölüm başlığının altına süslü alt satır yazma. Alt satır, kullanıcının bilmediği bir bilgi veriyorsa kalır.
- Buton, basınca ne olacağını söyler. Aynı eylem aynı kartta iki kez yazılmaz.
- "hikâye" her yerde şapkalı yazılır. Kesme işareti tek biçimdedir: `’` (U+2019).
- Yeni ya da değişen her metin dört dilde yazılır (`tr`, `en`, `es`, `de`). Almancada ä, ö, ü, ß kullan; "ae", "oe", "ue" yazma.

### G9. Renk

Bileşende sabit hex ve rgba yazma, `useTheme().colors` kullan. Eksik bir rol varsa önce `src/theme/theme.js` dosyasına token ekle ve kontrastı hesapla (yazı en az 4,5:1, ikon en az 3:1). SVG marka çizimi (`src/components/AnimatedLogo.js`) bu kuralın istisnasıdır: renklerini dosya başında adlandırılmış sabitlerde tutar. Altın yalnızca ışık, birincil CTA ve ödül içindir.

### G10. Gölge

Akış içindeki kartta gölge olmaz. Gölge yalnızca içeriğin üstünde yüzen yüzeyde kullanılır (alt sayfa, modal). Renkli gölge hiç kullanılmaz.

### G11. İkon

Ionicons kullanılır, pasif durumda çizgi (outline) biçimi seçilir, bir bağlamda tek boyut bulunur. İkon renkli karoya ya da daireye konmaz: dokunma alanı 44×44 olur, görünen zemin olmaz. Etiketsiz ikon yalnızca anlamı herkesçe bilinen eylemlerde tek başına durur (ara, kapat, geri, paylaş).

### G12. Dokunma ve erişilebilirlik

Dokunma hedefi en az 44×44 pt olur; görsel küçükse `hitSlop` ver. Var olan `accessibilityRole` ve `accessibilityLabel` korunur. Hareket azaltma tercihi korunur.

### G13. Durumlar

Her ekrana şu durumlarda bakılır: yükleniyor, boş, hata, çevrimdışı, kilitli, uzun metin (Almanca), küçük ekran (375 pt genişlik), koyu tema.

### G14. Çalışma biçimi

- Yalnızca görevin istediği satırlar değişir. Komşu kodu düzeltme, yeniden biçimlendirme, yeniden adlandırma.
- Kendi değişikliğinin yetim bıraktığı import, değişken, stil ve çeviri anahtarını sil. Önceden var olan ölü koda dokunma, raporunda belirt.
- Yeni kütüphane, yeni font, yeni görsel dosyası ekleme.
- Analitik olaylarının adı ve parametreleri değişmez. Bir öğe kalkınca olayı da kalkıyorsa `docs/ANALYTICS_EVENTS.md` güncellenir.
- Ortak bir bileşeni değiştirince onu kullanan diğer ekranlara da bak.
- Bir tasarım kuralı değişince `DESIGN.md` aynı işte güncellenir.

## 2. Kararlar

Aşağıdaki kararlar onaylı ana sayfa tasarımını ya da marka öğelerini değiştirir. Kullanıcı hepsini 9 Aralık 2026'da onayladı. D9, D10 ve D11 aynı gün tasarım görselleri karşılaştırılarak seçildi; D3 ve D6 o seçimle güncellendi. Kullanıcı bu tabloda bir satırı sonradan değiştirirse o geçerli olur.

| No | Konu | Karar | Görev |
|---|---|---|---|
| D1 | Açılış sloganı | Açılış ekranından kalkar | L3 |
| D2 | Açılış logosu | Hale ve noktalar kalkar, güneş düz dolgu olur, kitap çizimi aynı kalır | L1 |
| D3 | Ana ekranda arama | Alan kalkar, üst satıra arama ikonu gelir ve `Search` ekranını açar | M1, M9 |
| D4 | Üst alandaki yol düğmesi | Kalkar; hedefe "Okuma Yolu" sekmesinden gidilir | M1 |
| D5 | Tümü okunmuş "Senin için seçtiklerimiz" | Bölüm hiç gösterilmez | M5 |
| D6 | Kategori süzgeci | Çerçeveli çip yerine düz yazı sekmesi; seçili sekmenin altı çizili | M6 |
| D7 | Bölüm başlıklarının fontu | Inter 600 olur (G4) | M5 |
| D8 | Ana ekran zemin parlaması | `DawnGlow` ana ekrandan kalkar | M1 |
| D9 | Hero | Kart yerine tam genişlikte petrol üst blok; güneş bloğun alt kenarında ufuktan doğan yarım daire | T2, M1, M2, M3 |
| D10 | Üst satır | Selamlama tek satır ve küçük; tarih satırı kalkar | M1 |
| D11 | Liste başlığı | "Daha fazla hikâye" başlığı kalkar; kategori sekmeleri listenin başlığıdır | M7 |

### Hedef görseller

- launch: `docs/screenshots/tasarim-yenileme/hedef-launch.png`
- main: `docs/screenshots/tasarim-yenileme/hedef-main.png`

Görseller yapay zekâyla üretilmiş taslaklardır. Düzen, hiyerarşi ve öğe listesi bağlayıcıdır. Ölçü, renk ve yazı tipi değerleri bu dosyadan ve `src/theme/theme.js` dosyasından alınır. main görselindeki 2. ve 3. liste satırı örnek içeriktir. Kaynak: Higgsfield, GPT Image 2.5, 9 Aralık 2026.

## 3. Faz 0: bilinenler

**Birincil hedefe katkısı:** Kodlayan model var olmayan bir API'yi, token'ı ya da fontu uydurmadan işe başlar. Aşağıdaki bilgiler 9 Aralık 2026'da koddan okundu.

### Kullanılabilecek yapılar

- Tema: `const { colors, typography, layout, isDark, lang } = useTheme();` (`src/context/ThemeContext.js`). Token'lar `src/theme/theme.js` içinde: `NEUTRALS` (18-82), `ACCENTS` (84-142), `typography` (211-237), `layout` (239-261).
- Çeviri: `t(key, lang, params)` ve `toUpperFor(text, lang)`. Dil blokları `src/locales/i18n.js` içinde: `en` 2, `tr` 1220, `es` 2438, `de` 3616.
- İkon: `Ionicons` (`@expo/vector-icons`). Çizim: `react-native-svg`. Gradyan: `expo-linear-gradient`.
- Test: `npm test` (`jest --runInBand`, `jest-expo`). Logo testi: `src/components/__tests__/AnimatedLogo.test.js`.
- Çalıştırma: `.claude/launch.json` içindeki `metro` yapılandırması (`expo start --port 8081`). Yerel derleme: `npm run ios`.
- Arama ekranı: `Stack.Screen name="Search"` (`src/navigation/AppNavigator.js:583`). `SearchScreen` açılışta odaklanan bir `TextInput` içerir.
- Yerel açılış görseli: `app.json:159-163`. Görsel `assets/logo/splash/albor-splash-book.png`, genişlik 200, zemin `#1D4A47`. `LaunchScreen.js:19` içindeki `LOGO_SIZE = 200` bu değerle eşleşmek zorundadır.
- Hero yüzeyi: `colors.heroSurface` (açık temada `#1B4B48`, koyu temada `#1F3A37`).
- Durum çubuğu: her ekran kendi `StatusBar` öğesini `react-native` paketinden çizer (`HomeScreen.js:2329`, `LibraryScreen.js:709`, `ProfileScreen.js:474`, `SearchScreen.js:248`, `StoryDetailScreen.js:1867`). Uygulama kökünde ortak bir `StatusBar` yok.
- Odak: `useFocusEffect`, `HomeScreen.js:2` satırında `@react-navigation/native` (7.x) paketinden alınıyor. `useIsFocused` aynı paketten gelir.
- Ana ekranda aşağı çekip yenileme (`RefreshControl`) yok.

### Ortak bileşenler ve kullanıldıkları yerler

| Bileşen | Kullanım |
|---|---|
| `StoryCard` `type="ready"` | `HomeScreen.js` (4), `SearchScreen.js` (1) |
| `CategoryPill` | `inline`: `HomeScreen.js:2912`, `LibraryScreen.js:676`, `ProfileScreen.js:723`; `compact`: `SearchScreen.js` (2) |
| `HeroSun` | Ortak dosya yok. Yerel kopyalar: `HomeScreen.js:267`, `PaywallScreen.js:28`, `ProfileScreen.js:45`, `AdOrPremiumSheet.js:50`, `CareerHero.js:14` |
| `TabBarIcon` | `AppNavigator.js:169`, dört sekmede |
| `DawnGlow` | `HomeScreen.js:2330` ve başka ekranlar |

### Görülen ölü kod (dokunma, raporda belirt)

- `HomeScreen.js:1495-1505`: `sectionLabel` stili `display: 'none'`. Onu kullanan iki `Text` (2903, 2932) ekranda görünmüyor.
- `HomeScreen.js:2973` ve `3127`: `false &&` ile kapatılmış bloklar.
- `HomeScreen.js:1581` ve `2073`: `featuredCard` stil anahtarı iki kez tanımlı.
- `HomeScreen.js:2497`: `useAccentSurface = true` sabit olduğundan banner görseli dalları çalışmıyor.
- `HomeScreen.js:1356-1381`: kullanılmayan `headerBadgeIcon`, `headerBadgeInfo`, `headerBadgeTitle`, `headerLeftSpacer` stilleri.

### Yapma

- `typography.sizes` içindeki var olan değerleri değiştirme; başka ekranlar kullanıyor.
- `HomeScreen.js` dosyasını bölme, taşıma, yeniden düzenleme.
- `Book` bileşenine (`AnimatedLogo.js:65-89`) ve `albor-splash-book.png` dosyasına dokunma. İkisi piksel düzeyinde eşleşiyor.
- Açılış logosuna maskot (Albi) ekleme.
- `src/components/CategoryPill.js` dosyasına dokunma. Kütüphane ve Profil `inline` biçimini kullanıyor; sıraları gelince ele alınır.

## 4. Faz 1: ortak temel

**Birincil hedefe katkısı:** Sonraki fazlardaki her değişiklik bu token'lara ve tek güneş bileşenine dayanır. Bunlar olmadan G2, G3, G5 ve G9 uygulanamaz.

### T1. Eksik token'ları ekle

- **Ekran:** tümü (ortak).
- **Dosya:** `src/theme/theme.js`.
- **Ne:** Üç renk rolü, bir yazı ölçeği ve iki köşe değeri eklenir.
- **Neden:** Hero üstündeki yazı renkleri bugün sabit yazılı (`#F5F1E8`, `#2A1E08`, `rgba(245,241,232,0.78)`). `HomeScreen.js` içinde 18 ayrı köşe değeri ve 9 ayrı yazı boyutu var. G2, G3, G9.
- **Nasıl:**
  1. `NEUTRALS.light` ve `NEUTRALS.dark` içine aynı değerlerle ekle. Hero iki temada da koyu petrol olduğundan değerler aynıdır.
     ```js
     onHero: '#F5F1E8',                     // petrol yüzeyde ana yazı
     onHeroSoft: 'rgba(245,241,232,0.78)',  // petrol yüzeyde ikincil yazı (yaklaşık 6:1)
     onDawn: '#2A1E08',                     // dawn dolgulu butonda yazı (yaklaşık 8:1)
     ```
  2. `typography` nesnesine ekle:
     ```js
     scale: { caption: 12, label: 14, body: 16, title: 20, display: 26 },
     ```
  3. `layout.radius` nesnesine `thumb: 8` ve `full: 999` ekle.
  4. Var olan anahtarların değerini değiştirme.
- **Doğrulama:** `npm test` geçer. `grep -nE "onHero|onDawn|scale:|thumb:|full:" src/theme/theme.js` eklenen satırları gösterir.

### T2. Güneşi ortak bileşene taşı: ufuktan doğan yarım güneş

- **Ekran:** main (petrol üst blok).
- **Dosya:** yeni `src/components/HeroSun.js`; `src/screens/HomeScreen.js` (yerel tanım 266-284, kullanım 2437 ve 2543, import 27).
- **Ne:** Köşedeki haleli güneş kalkar. Yerine bloğun alt kenarına oturan, düz dolgulu yarım güneş gelir ve tek dosyadan çizilir.
- **Neden:** main.PNG'de ışın ve hale başlığın üstünden geçiyor; `DESIGN.md` güneşin içeriği örtmemesini istiyor. Aynı çizim beş dosyada kopya duruyor. Ufuktaki güneş açılış logosuyla aynı fikri taşır. G5. Karar D9.
- **Nasıl:**
  1. `src/components/HeroSun.js` dosyasını oluştur. Çizim alanı 112×64 pt. Yarım dairenin merkezi (56, 64), yarıçapı 36. Beş ışın merkezden 46-58 pt uzaklıkta, 30°, 60°, 90°, 120° ve 150° açılarında durur.
     ```jsx
     import React from 'react';
     import Svg, { Line, Path } from 'react-native-svg';

     const RAYS = [
       [16.2, 41, 5.8, 35],
       [33, 24.2, 27, 13.8],
       [56, 18, 56, 6],
       [79, 24.2, 85, 13.8],
       [95.8, 41, 106.2, 35],
     ];

     // Ufuktan doğan yarım güneş. Alt kenarı, oturduğu yüzeyin alt kenarıyla çakışır.
     const HeroSun = ({ color, style }) => (
       <Svg width={112} height={64} viewBox="0 0 112 64" pointerEvents="none" style={style}>
         <Path d="M20 64 A36 36 0 0 1 92 64 Z" fill={color} />
         {RAYS.map(([x1, y1, x2, y2]) => (
           <Line
             key={`${x1}-${y1}`}
             x1={x1}
             y1={y1}
             x2={x2}
             y2={y2}
             stroke={color}
             strokeWidth={3}
             strokeLinecap="round"
           />
         ))}
       </Svg>
     );

     export default HeroSun;
     ```
  2. `HomeScreen.js` içindeki yerel `HeroSun` tanımını (266-284) sil, yeni dosyayı import et.
  3. İki eski kullanım (2437, 2543) eski konum değerlerine göre yazılmıştı. İkisini de bu görevde sil; yeni güneş M2 ve M3 görevlerinde yerine konur. Arada ekranda güneş görünmez.
  4. `Svg`, `Circle`, `Line` importunu (27) yalnızca dosyada başka kullanımı kalmadıysa sil (`DailyProgressRing` kullanıyor olabilir).
- **Doğrulama:** `npm test` geçer. Uygulama açılır, hata vermez. Güneşin görünümü M2'de doğrulanır.
- **Dokunma:** Diğer dört dosyadaki yerel `HeroSun` kopyaları kendi ekranlarının sırasını bekler.

## 5. Faz 2: launch

**Birincil hedefe katkısı:** Açılışta görünen işaret sadeleşir ve uygulama içindeki düz güneşle aynı dili konuşur. Yükleme ve hata durumundaki öğeler görünür hâle gelir.

### L1. Logodaki hale ve noktaları kaldır, güneşi düzleştir

- **Ekran:** launch.
- **Dosya:** `src/components/AnimatedLogo.js`.
- **Ne:** Arkadaki parlama halesi ve ışınların arasındaki altı nokta kalkar. Güneş gradyan yerine düz dolgu olur. Yedi ışın ve kitap aynı kalır.
- **Neden:** Gradyanlı küre, hale ve serpiştirilmiş noktalar üretilmiş illüstrasyon izlenimi veriyor. Uygulama içindeki güneş düz çizim; iki ayrı çizim dili var. G5. Karar D2.
- **Nasıl:**
  1. `Glow` bileşenini sil (16-27). JSX'teki hale katmanını sil (215-217).
  2. `glowIn` değerini ve bağlı her şeyi sil: tanım (100), hareket azaltma dalındaki `setValue` (112), `Animated.timing` bloğu (123-129), `stopAnimation` (168), bağımlılık dizisindeki adı (171), `glowStyle` (183-196).
  3. `Rays` içindeki nokta grubunu sil: `<G fill={RAY}>` ile kapanışı arasındaki altı `Circle` (41-48).
  4. `Sun` içindeki `Defs` bloğunu sil (54-60), daireyi `fill={RAY}` yap.
  5. `RAY` sabitinin değerini `#F0C170` yap (koyu yüzeydeki şafak altını). Güneş ve ışınlar aynı sabiti kullanır.
  6. Import satırından (3) kullanılmayan `RadialGradient` adını çıkar. `Defs`, `LinearGradient`, `Stop` kitapta kullanılıyor, kalır.
  7. `breath` döngüsü kalır: güneşin ölçeğini ve ışınların parlaklığını sürer.
- **Doğrulama:** `npm test -- AnimatedLogo` dört testle geçer. Simülatörde yerel açılış görselinden animasyonlu logoya geçişte kitap yerinden oynamaz. Hareket azaltma açıkken animasyon başlamaz.
- **Dokunma:** `Book` bileşeni, `VIEW_BOX`, `LOGO_BACKGROUND`.

### L2. Zemin gradyanını kaldır

- **Ekran:** launch.
- **Dosya:** `src/screens/LaunchScreen.js`.
- **Ne:** Ekranın alt %45'indeki altın gradyan kalkar, zemin düz `LOGO_BACKGROUND` olur.
- **Neden:** Petrol üstüne %16 altın bindirme altta bulanık zeytin-kahve bir ton veriyor (launch.PNG). G5.
- **Nasıl:**
  1. Gradyan katmanını sil (108-113).
  2. `horizon` değerini ve bağlı her şeyi sil: tanım (44), hareket azaltma dalındaki `setValue` (53), `Animated.timing` bloğu (59-65), `stopAnimation` (87), bağımlılık dizisindeki adı (91), `horizonStyle` (99-104), `styles.horizon` (168-174).
  3. `LinearGradient` importunu sil (12).
- **Doğrulama:** Ekranın üstü ile altı aynı renktedir. `grep -n "LinearGradient\|horizon" src/screens/LaunchScreen.js` sonuç vermez.

### L3. Marka bloğunu sadeleştir, yükleme ve hata öğelerini görünür yap

- **Ekran:** launch.
- **Dosya:** `src/screens/LaunchScreen.js`, `src/locales/i18n.js`.
- **Ne:** Slogan kalkar. Wordmark'ın harf aralığı sıfırlanır. Yükleme göstergesi ve "Tekrar dene" butonu altın olur.
- **Neden:**
  - Harf aralıklı altın slogan, logonun zaten anlattığını tekrar ediyor (G6, G8). Karar D1.
  - Açık temada yükleme göstergesi ve buton zemini `colors.primary` (`#1F5F5B`) ile çiziliyor. Zemin `#1D4A47` olduğundan kontrast yaklaşık 1,3:1; ikisi de neredeyse görünmüyor (G9).
- **Nasıl:**
  1. Slogan `Animated.Text` öğesini sil (123-125). `tagline` değerini ve bağlı her şeyi sil: tanım (46), `setValue` (55), `Animated.timing` bloğu (73-79), `stopAnimation` (89), bağımlılık dizisindeki adı (91), `styles.tagline` (192-198).
  2. `launch_tagline` anahtarının başka kullanımı yok. Dört dil bloğundan sil.
  3. `useTheme()` çağrısından (23) `layout` değerini de al.
  4. `styles.wordmark` içinden `letterSpacing` ve `color` satırlarını sil. Rengi satır içinde ver: `{ color: colors.onHero }`.
  5. `ActivityIndicator` rengini `colors.dawn` yap (130).
  6. Durum yazısının rengini `colors.onHeroSoft` yap (132).
  7. Butonun zeminini `colors.dawn` (139), yazısını `colors.onDawn` (145) yap. `styles.retryButton` içindeki `borderRadius: 22` satırını sil, köşeyi satır içinde `layout.radius.button` ile ver.
- **Doğrulama:** Üç durumda ekran görüntüsü al: ilk açılış, 1,5 saniyeden uzun yükleme (gösterge görünür), hata (buton görünür). Hata durumunu görmek için `LaunchScreen` bileşenine geçici olarak `errorMessage` ver; kalıcı kod bırakma. Açık ve koyu temada bak.
- **Dokunma:** `brandBlock` konumu (177-184). Logo yerel açılış görseliyle eşleşsin diye ortada duruyor.

## 6. Faz 3: main

**Birincil hedefe katkısı:** Ekranın üstü tek bir petrol yüzey olur ve okunacak hikâyenin adını taşır. Tekrar eden bilgiler ve kutular kalkar, liste yukarı çıkar.

Görev sonrası hedef düzen, yukarıdan aşağıya:

1. Petrol üst blok. Durum çubuğunun arkasından başlar, tam genişliktedir, alt kenarı düzdür. Üst satırda selamlama, seri ve arama ikonu durur. Altında etiket, hikâye adı, "Kategori · N dk" satırı ve "Devam et" butonu bulunur. Sağ altta ufuktan doğan yarım güneş vardır.
2. Kâğıt zeminde tek satırlık günlük şerit.
3. Okunmamış öneri varsa "Senin için seçtiklerimiz".
4. Kategori sekmeleri ve altında ince çizgi.
5. Ayraçlı hikâye listesi.

Hedef görsel bölüm 2'de.

### M1. Petrol üst blok ve üst satır

- **Ekran:** main.
- **Dosya:** `src/screens/HomeScreen.js`: kök (2327-2336), üst alan JSX (2337-2380), çevrimdışı uyarısı (2405-2417), yükleme satırı (2425), stiller `safe` (1297), `homeHeader` (1301), `brandLogoText` (1316), `headerDate` (1324), `streakPill` (1331), `streakPillText` (1345), importlar (2, 15, 23). `src/components/DawnGlow.js` (yorum 5-7).
- **Ne:** Üst alan ve hero içeriği tek bir petrol bloğun içine girer. Blok durum çubuğunun arkasından başlar; kenar boşluğu, köşesi ve gölgesi yoktur. Selamlama küçülüp tek satır olur, tarih kalkar. Seri göstergesinin çerçevesi kalkar. Yol düğmesi kalkar, yerine arama ikonu gelir. Zemin parlaması kalkar.
- **Neden:**
  - Kart, kâğıt zeminde yüzen ayrı bir kutu. Petrol blok açılış ekranının zeminini sürdürür ve bir kutu eksiltir (G1). Karar D9.
  - Tarih ile 28 pt selamlama, altındaki etiket ve hikâye adıyla aynı kalıbı kuruyor; göz iki başlık görüyor (G3). Karar D10.
  - Yol düğmesi "Okuma Yolu" sekmesiyle aynı yere gidiyor (G6). Karar D4.
  - Petrol bloğun yanında zemin parlamasına yer kalmıyor (G5). Karar D8.
- **Nasıl:**
  1. `<DawnGlow ... />` satırını (2330) ve importunu (23) sil. `DawnGlow.js` başındaki yorumda geçen "Home and Paywall" ifadesinden "Home" sözünü çıkar.
  2. `styles.safe` içinde `backgroundColor` değerini `colors.heroSurface` yap; durum çubuğunun arkası petrol olur. `ScrollView` öğesine (2331) `style={{ flex: 1, backgroundColor: colors.background }}` ver.
  3. Durum çubuğu ikonları ana ekranda açık renk olur, diğer ekranlarda eskisi gibi kalır. Sekme ekranları bellekte durur ve en son eklenen `StatusBar` kazanır. Bu yüzden ana ekranın `StatusBar` öğesini yalnızca ekran odaktayken çiz:
     ```jsx
     // import satırı (2)
     import { useFocusEffect, useIsFocused } from '@react-navigation/native';
     // bileşen gövdesi
     const isFocused = useIsFocused();
     // JSX, eski StatusBar satırının (2329) yerine
     {isFocused && <StatusBar barStyle="light-content" backgroundColor={colors.heroSurface} />}
     ```
  4. Bloğu kur: `<View style={styles.heroBlock}> ... </View>`, stil `heroBlock: { backgroundColor: colors.heroSurface }`. Bloğun içinde sırayla üç şey bulunur: üst satır (2338-2380), "Kaldığın yerden" içeriği (2428-2480) ve birincil hero içeriği (2482-2610). Aradaki arama alanı (2382-2403), çevrimdışı uyarısı (2405-2417), sonuç satırı (2419-2423) ve yükleme satırı (2425) bloğun altına iner; kendi aralarındaki sıra değişmez. Çevrimdışı uyarısının stiline `marginTop: 12` ekle.
  5. Bloğun ilk çocuğu olarak, iOS'ta sayfa aşağı çekilince açılan boşluğu dolduran bir görünüm ekle: `<View style={styles.heroOverscroll} />`, stil `heroOverscroll: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: colors.heroSurface }`.
  6. `homeHeader` stilinde `alignItems` değerini `'center'` yap.
  7. Tarih `Text` öğesini (2341) sil. Yetim kalanları sil: `todayDateLabel` (384), `DATE_LOCALES` (287), `headerDate` stili.
  8. Selamlama: `brandLogoText` için `fontFamily: 'Inter_500Medium'`, `fontSize: typography.scale.body`, `lineHeight: 22`, `color: colors.onHeroSoft`; `letterSpacing` ve `marginTop` satırlarını sil. `Text` öğesinden `adjustsFontSizeToFit` ve `minimumFontScale` özelliklerini kaldır; `numberOfLines={1}` kalır.
  9. Seri: `streakPill` stilinden `backgroundColor`, `borderWidth`, `borderColor` satırlarını sil; `marginRight` değerini 4 yap. `streakPillText` rengini `colors.onHero` yap.
  10. Yol düğmesi bloğunu sil (2356-2379, üçlü koşulun iki dalı birlikte). Yetim kalanları sil: `headerBadgeWrap` ve `headerBadgeSub` stilleri, `getCareerPathIconName` importu (15; başka kullanım yoksa).
  11. Aynı yere arama düğmesi ekle:
      ```jsx
      <TouchableOpacity
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        onPress={() => navigation.navigate('Search')}
        accessibilityRole="button"
        accessibilityLabel={t('searchInputAccessibility', lang)}
      >
        <Ionicons name="search" size={22} color={colors.onHero} />
      </TouchableOpacity>
      ```
- **Doğrulama:**
  - Açık temada ana ekranda durum çubuğu ikonları beyazdır. Kütüphane, Profil, Arama ve hikâye ekranında koyudur; ana ekrana dönünce yine beyaz olur. Sekmeleri iki tur dolaşarak dene.
  - Sayfa en üstteyken aşağı çek: durum çubuğu ile blok arasında kâğıt rengi görünmez.
  - Sayfayı aşağı kaydır: blok içerikle birlikte kayar, durum çubuğunun arkası petrol kalır.
  - Yükleme sırasında blok yalnızca üst satırı taşır, iskelet kâğıt zeminde durur.
  - Arama ikonu `Search` ekranını açar.
  - Android cihaz ya da emülatör varsa durum çubuğu rengine orada da bak.
- **Dokunma:** Arama alanı M9'a kadar bloğun altında, kâğıt zeminde kalır. Rozet karuseli (2615-2753) bloğun dışındadır.

### M2. Hero içeriği: hikâyenin adını başlık yap

- **Ekran:** main.
- **Dosya:** `src/screens/HomeScreen.js`: `primaryHomeAction` (966-1035), JSX (2482-2610), stiller (2150-2226). `src/locales/i18n.js`.
- **Ne:** Hero içeriği kart olmaktan çıkıp petrol bloğun içine oturur. Başlık hikâyenin adı olur. İkon dairesi, büyük harfli etiket ve "0 / 3" sayacı kalkar. Buton solda tek başına durur, sağ altta yarım güneş doğar.
- **Neden:**
  - Bugün "SONRAKİ ADIM", "Planıma devam et" ve "Devam Et" aynı eylemi üç kez söylüyor; hikâyenin adı kartın en soluk satırı (G6, G8).
  - İkon dairesi ikinci bir düğme gibi görünüyor (G11).
  - "0 / 3" hemen alttaki şeritte de yazıyor (G6).
  - Kartın renkli gölgesi ve köşesi blok içinde kutu içinde kutu olur (G1, G10). Karar D9.
- **Nasıl:**
  1. `primaryHomeAction` içinde hikâye açan iki dalı bul: `historySet.size > 0` dalı ve en sondaki varsayılan dal. İkisinde de:
     - `title: nextStory?.title || t('home_primary_empty_sub', lang)`
     - `sub`: hikâye varsa "Kategori · N dk", yoksa boş dize. Kategori ve süre için 2845-2847 satırlarındaki ifadeleri kullan (`toPascalCase(t(story.parent_cat || story.cat, lang) || '')`, `Number(story.min || story.possible_read_minutes) || personalizedMinutes`, `t('minLabel', lang)`). `personalizedMinutes` bu `useMemo` çağrısından önce tanımlı mı bak; kullanıyorsan bağımlılık dizisine ekle.
  2. Kariyer, rozet ve "Hedef tamamlandı" dallarının içeriğine dokunma.
  3. Kart görünümünü kaldır. `primaryActionCard` stilinden (2150-2161) `marginHorizontal`, `marginTop`, `marginBottom`, `borderRadius`, `overflow`, `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`, `elevation` satırlarını sil. `primaryActionGradient` stilinde `padding: 20` yerine `paddingHorizontal: layout.padding.horizontal`, `paddingTop: 24`, `paddingBottom: 24` yaz.
  4. İkon dairesini sil (2545-2547). Yetim kalanları sil: `iconWrapBg` ve `iconColor` sabitleri (2533-2536), `primaryActionIconWrap` stili (2171-2178). `primaryHomeAction` içindeki `icon:` alanlarının başka kullanımı var mı `grep` ile bak; yoksa sil.
  5. Eski güneşi sil: `{onHero && <HeroSun color={colors.dawn} />}` (2543). Yeni güneşi `TouchableOpacity` içinde, `LinearGradient` sarmalından sonra çiz: `<HeroSun color={colors.dawn} style={styles.heroSun} />`, stil `heroSun: { position: 'absolute', right: 16, bottom: 0 }`. Bu sarmal bloğun son öğesi olduğundan güneş bloğun alt kenarına oturur.
  6. Etiket: 2549'daki `toUpperFor(...)` sarmalını kaldır. `primaryActionEyebrow` stilinden `textTransform` ve `letterSpacing` satırlarını sil; `fontFamily: 'Inter_500Medium'`, `fontSize: typography.scale.label`, `marginBottom: 6` yap. 2530'da hero rengi olarak `colors.dawn` yerine `colors.onHeroSoft` kullan.
  7. Başlık: `primaryActionTitle` için `fontFamily: 'PlayfairDisplay_600SemiBold'`, `fontSize: isSmallPhone ? typography.scale.title : typography.scale.display`, `lineHeight: isSmallPhone ? 26 : 32`, `minHeight: isSmallPhone ? 52 : 64`. `minHeight` iki satırlık yer ayırır; kategori sekmesi değişip başlık kısalınca blok yüksekliği oynamaz. `numberOfLines={2}` ve `adjustsFontSizeToFit` kalır.
  8. Boşluklar: `primaryActionTop` stilinde `marginBottom` değerini 8 yap. `primaryActionSub` stilinden `marginBottom` satırını sil. JSX'te `sub` boşsa `Text` öğesini çizme.
  9. Alt sıra: `primaryActionFooter` için `justifyContent: 'flex-start'`, `gap: 12`, `marginTop: 16`, `paddingRight: 128`. `paddingRight` güneşe yer açar: güneş 112 pt geniştir ve sağdan 16 pt içeride durur. Kariyer dışı dalda sayaç yazısını sil (2572). Kariyer dalında (2563-2569) sırayı değiştir: önce buton, sonra `progressLabel` yazısı; yazıya `numberOfLines={1}` ve `flexShrink: 1` ver.
  10. Buton: `primaryActionCta` için `borderRadius: layout.radius.button`, `minHeight: 44`, `paddingHorizontal: 18`. `primaryActionCtaText` için `fontSize: typography.scale.body`.
  11. Sabit renkler: 2529, 2531, 2532 ve 2539 satırlarındaki `'#F5F1E8'`, `'rgba(245,241,232,0.78)'`, `'rgba(245,241,232,0.8)'`, `'#2A1E08'` yerine sırasıyla `colors.onHero`, `colors.onHeroSoft`, `colors.onHeroSoft`, `colors.onDawn` yaz.
  12. `home_primary_continue_title` ve `home_primary_new_title` anahtarları yetim kalır. Başka kullanım olmadığını `grep` ile doğrula, dört dilden sil.
- **Doğrulama:** Dört durumda ekran görüntüsü al: hiç okumamış kullanıcı, okumaya devam eden kullanıcı, günlük hedefi tamamlamış kullanıcı (kariyer içeriği), rozet kartı durumu (blok yalnızca üst satırı taşır, rozet karuseli kâğıt zeminde durur). İlk iki durumda bloğun tek büyük yazısı hikâyenin adıdır, "devam" sözü blokta bir kez geçer. Güneş hiçbir yazıya ve butona değmez. `de` dilinde ve 375 pt genişlikte yinele.
- **Dokunma:** `useAccentSurface` sabitine bağlı ölü dallar (2497-2539, 2589-2597) ve `LinearGradient` sarmalı. Sarmalın iki durağı aynı renktir, düz yüzey çizer; temizliği ayrı bir iştir.

### M3. "Kaldığın yerden" içeriğini bloğa oturt

- **Ekran:** main (yarım kalmış hikâyesi olan kullanıcı).
- **Dosya:** `src/screens/HomeScreen.js`: JSX (2428-2480), stiller (1947-2072).
- **Ne:** Yarım kalan hikâye varken petrol bloğun içeriği "Kaldığın yerden" olur. Kartın çerçevesi, köşesi ve gölgesi kalkar. Butonlar sola yaslanır, sağ altta yarım güneş doğar.
- **Neden:** Blok içinde ikinci bir kart kutu içinde kutu olur (G1, G10). Etiket büyük harfli (G7). İki buton satırı boydan boya kaplıyor, güneşe yer kalmıyor (G5).
- **Nasıl:**
  1. `resumeCard` stilinden `marginHorizontal`, `marginTop`, `marginBottom`, `padding`, `borderRadius`, `overflow`, `backgroundColor`, `borderWidth`, `borderColor`, `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`, `elevation` satırlarını sil. Yerine `paddingHorizontal: layout.padding.horizontal`, `paddingTop: 24`, `paddingBottom: 24` yaz.
  2. Eski güneşi (2437) sil. Yeni güneşi sarmalın son çocuğu olarak çiz: `<HeroSun color={colors.dawn} style={styles.heroSun} />`.
  3. Etiket: 2438'deki `toUpperFor(...)` sarmalını kaldır. `resumeEyebrow` için `fontFamily: 'Inter_500Medium'`, `fontSize: typography.scale.label`, `color: colors.onHeroSoft`; `textTransform` ve `letterSpacing` satırlarını sil.
  4. Başlık: `resumeTitle` için `fontFamily: 'PlayfairDisplay_600SemiBold'`, `fontSize: isSmallPhone ? typography.scale.title : typography.scale.display`, `lineHeight: isSmallPhone ? 26 : 32`, `color: colors.onHero`. `maxWidth` satırını sil; eski köşe güneşi içindi.
  5. Butonlar: `resumeActions` için `flexWrap: 'wrap'`, `paddingRight: 128`. `resumeReadBtn` stilinden `flex: 1` satırını sil; `minHeight: 44`, `paddingHorizontal: 18`, `borderRadius: layout.radius.button` yap. `resumeReadText` için `fontSize: typography.scale.body`, `color: colors.onDawn`.
  6. "Dinle" ikincil eylemdir, dolgusuz olur: `resumeListenBtn` stilinden `backgroundColor` ve `borderRadius` satırlarını sil; `minHeight: 44`, `paddingHorizontal: 8` yap. `resumeListenText` için `fontSize: typography.scale.label`, `color: colors.onHero`. 2474'teki ikon rengini `colors.onHero` yap.
- **Doğrulama:** Yarım hikâyesi olan kullanıcıda blok tek yüzeydir, içinde kart yoktur. 375 pt genişlikte `tr`, `de` ve `es` dillerinde iki buton güneşe değmez; sığmayan ikinci buton alt satıra iner. "Devam et" hikâyeyi açar, "Dinle" sesi başlatır.
- **Dokunma:** Kategori rozeti ve çipi (2439-2448), yazar satırı, ilerleme çubuğu.

### M4. Günlük şeridi tek satıra indir

- **Ekran:** main.
- **Dosya:** `src/screens/HomeScreen.js`: JSX (2755-2787), stiller (2107-2149). `src/locales/i18n.js`.
- **Ne:** Çerçeveli kart tek satır olur: "Bugün 0/3 hikâye", üç parçalı ilerleme çubuğu ve sağda küçük bir ok. "Albor Yolu" bağlantısı ve "1 günlük seri" satırı kalkar.
- **Neden:** Seri üst satırda zaten yazıyor; yola sekme çubuğundan gidiliyor (G6). Kart, hero ile liste arasında yaklaşık 100 pt yer tutuyor (G1).
- **Nasıl:**
  1. `dailyStrip` stilinden `backgroundColor`, `borderWidth`, `borderColor`, `borderRadius`, `paddingVertical`, `paddingHorizontal` satırlarını sil. `marginTop: 8`, `marginBottom: 4`, `minHeight: 44`, `flexDirection: 'row'`, `alignItems: 'center'`, `gap: 12` yap.
  2. JSX'i düzleştir. Sıra: hedef tamamsa `Albi` (2766-2768 aynen), başlık `Text`, ilerleme parçaları, `Ionicons name="chevron-forward" size={16} color={colors.textSecondary}`.
  3. `dailyStripTop` sarmalını, bağlantı yazısını (2773) ve seri satırını (2783-2785) sil.
  4. `dailyStripTitle` için `fontSize: typography.scale.label`. `dailyStripDots` için `flex: 1`, `marginTop: 0`.
  5. Yetim stilleri sil: `dailyStripTop`, `dailyStripLink`, `dailyStripFoot`.
  6. `home_daily_strip_link` ve `home_daily_strip_streak` anahtarlarının başka kullanımı yok. Dört dilden sil.
  7. Satır `ProgressTab` hedefine gitmeyi sürdürür; `accessibilityLabel` aynı kalır.
- **Doğrulama:** Şerit tek satırdır, çerçevesi yoktur. Seri sayısı ekranda bir kez görünür. Hedef tamamlanınca Albi satırın başında durur. Satıra dokununca "Okuma Yolu" açılır.

### M5. "Senin için seçtiklerimiz": tümü okunduysa gizle

- **Ekran:** main.
- **Dosya:** `src/screens/HomeScreen.js`: JSX (2789-2898), stiller `sectionHeading` (1506) ve `sectionHeadingRow` (1516), daraltma durumu (1245-1257 dolayı).
- **Ne:** Önerilerin hepsi okunmuşsa bölüm çizilmez. "3/3" rozeti, ok ve daraltma davranışı kalkar. Başlık Inter olur.
- **Neden:** main.PNG'de bölüm kapalıyken boş bir başlık kalıyor. "3/3 ✓" rozeti "Bugün 0/3" ile çelişiyor (G6). Bölüm başlığı arayüz metnidir (G4). Kararlar D5 ve D7.
- **Nasıl:**
  1. 2790'daki blokta `allFeaturedRead` doğruysa `null` döndür.
  2. Başlık satırındaki `TouchableOpacity` öğesini `View` yap; `onPress`, `activeOpacity`, `disabled` ve erişilebilirlik durum satırlarını sil (2796-2801). Rozet ve ok bloğunu sil (2804-2828).
  3. `featuredHidden` sabitini ve `{!featuredHidden && (` sarmalını kaldır.
  4. Yetim kalanları `grep -n "isFeaturedCollapsed\|toggleFeaturedCollapsed\|featuredReadCount"` ile bul ve sil: durum, kalıcı kayıt okuma ve yazma kodu, sayaç. `allFeaturedRead` kalır.
  5. `sectionHeading` için `fontFamily: 'Inter_600SemiBold'`, `fontSize: typography.scale.body`; `fontVariant` satırını ve üstündeki yorumu sil. `sectionHeadingFontSize` sabiti (322) yetim kalırsa sil.
- **Doğrulama:** Okunmamış öneri varken başlık ve yatay kartlar görünür. Hepsi okunmuşken bölüm yoktur; şeridin altına doğrudan kategori sekmeleri gelir. Ekranda "3/3" yazısı kalmaz.

### M6. Kategori sekmeleri

- **Ekran:** main.
- **Dosya:** yeni `src/components/CategoryTab.js`; `src/screens/HomeScreen.js`: kategori satırı (2900-2930), import (21).
- **Ne:** Çerçeveli, ikonlu çipler kalkar. Yerine düz yazı sekmeleri gelir; seçili sekme petrol renkte ve altı çizilidir. Satırın altında boydan boya ince bir çizgi durur.
- **Neden:** Hapın içinde karo, karonun içinde ikon var (G1, G11). Bugün ekrana iki buçuk çip sığıyor; kategori görseli her liste satırında zaten var (G6). Karar D6.
- **Nasıl:**
  1. `src/components/CategoryTab.js` dosyasını oluştur:
     ```jsx
     import React from 'react';
     import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
     import { useTheme } from '../context/ThemeContext';

     const CategoryTab = ({ label, active = false, onPress }) => {
       const { colors, typography } = useTheme();
       // CategoryPill ile aynı temizlik: etiketin başındaki emoji ve işaretleri at.
       const displayLabel = String(label || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
       return (
         <TouchableOpacity
           style={styles.tab}
           onPress={onPress}
           activeOpacity={0.7}
           accessibilityRole="tab"
           accessibilityState={{ selected: active }}
           accessibilityLabel={displayLabel}
         >
           <Text
             numberOfLines={1}
             style={{
               fontFamily: 'Inter_500Medium',
               fontSize: typography.scale.body,
               color: active ? colors.primaryText : colors.textSecondary,
             }}
           >
             {displayLabel}
           </Text>
           {active ? <View style={[styles.underline, { backgroundColor: colors.primaryText }]} /> : null}
         </TouchableOpacity>
       );
     };

     const styles = StyleSheet.create({
       tab: { minHeight: 44, justifyContent: 'center' },
       underline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
     });

     export default CategoryTab;
     ```
     Seçili ve seçili olmayan sekme aynı yazı ağırlığını kullanır; seçim değişince sekmeler yerinden oynamaz.
  2. `HomeScreen.js` içinde `FlatList` öğesinin `renderItem` gövdesini değiştir:
     ```jsx
     <CategoryTab
       label={item.label}
       active={item.key === activeFilter}
       onPress={() => setActiveFilter(item.key)}
     />
     ```
  3. `FlatList` için `contentContainerStyle={{ gap: 24, paddingHorizontal: layout.padding.horizontal }}` yaz, `style` özelliğini sil. `FlatList` öğesini bir `View` ile sar: `style={styles.categoryTabs}`, stil `categoryTabs: { marginTop: 4, marginBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }`.
  4. `CategoryPill` importunu (21) sil; `HomeScreen.js` içinde başka kullanımı yok.
- **Doğrulama:** 402 pt genişlikte en az beş sekme görünür, sonuncusu ekran kenarında kesilir. Seçili sekme petrol renkte ve altı çizilidir. Sekmeye dokununca liste süzülür, sekmeler yerinden oynamaz. Yatay kaydırma çalışır. Koyu temada yazı ve çizgi okunur. Ekran okuyucu seçili sekmeyi "seçili" diye okur.
- **Dokunma:** `src/components/CategoryPill.js`. Gizli `sectionLabel` yazısı (2903-2905) önceden var olan ölü koddur.

### M7. Liste: başlığı kaldır, satırları yalınlaştır

- **Ekran:** main; `StoryCard type="ready"` kullanan `SearchScreen`.
- **Dosya:** `src/screens/HomeScreen.js`: başlık (3123-3125), `readyTitle` (1743), `storyGrid` (1695). `src/components/StoryCard.js`: `ready` dalı (336-430). `src/locales/i18n.js`.
- **Ne:** "Daha Fazla Hikâye" başlığı kalkar. Satırlar çerçeveli kart olmaktan çıkar, ince ayraçla ayrılır. Sohbet düğmesinin renkli dairesi kalkar.
- **Neden:** Kategori sekmeleri listenin başlığıdır; ikinci bir başlık aynı şeyi tekrar eder (G6). Karar D11. Her satır ayrı bir çerçeveli kart (G1). Küçük görselin köşesi ölçek dışı (G2). Sohbet ikonu renkli dairede duruyor (G11).
- **Nasıl:**
  1. Başlık koşulunu ve `Text` öğesini sil (3123-3125). Yetim kalanları sil: `readyTitle` stili, `readyTitleFontSize` sabiti (323).
  2. `home_ready_section_title` anahtarının başka kullanımı yok. Dört dilden sil (22, 1240, 2458, 3636).
  3. `StoryCard.js` içinde `ready` dalındaki dış `TouchableOpacity` stilinden (343-353) `backgroundColor`, `borderRadius`, `borderWidth`, `borderColor`, `padding` satırlarını sil. `paddingVertical: 14`, `borderBottomWidth: StyleSheet.hairlineWidth`, `borderBottomColor: colors.divider` ekle. `opacity` satırı kalır.
  4. Küçük görselin köşesini `layout.radius.thumb` yap (357).
  5. Başlık (386-391): `fontFamily: 'PlayfairDisplay_600SemiBold'`, `fontSize: typography.scale.body`, `lineHeight: 22`. Küçük telefon ayrımını kaldır.
  6. Kategori ve kaynak satırlarında (402, 408) `fontSize: typography.scale.caption`.
  7. Sohbet düğmesi (421-423): `backgroundColor` satırını sil; `width: 44`, `height: 44` yap; ikon rengini `colors.textSecondary` yap. `accessibilityLabel` kalır.
  8. `HomeScreen.js` içinde `storyGrid` stilinde `gap` değerini 0 yap.
- **Doğrulama:** Sekmelerin hemen altında liste başlar. Satırların çerçevesi ve zemini yoktur, aralarında ince çizgi vardır. Kilitli satırda kilit, okunmuş satırda soluk görünüm korunur. Reklam kartı (`NativeAdCard`) listede düzgün durur. `SearchScreen` sonuç listesi bozulmaz.
- **Dokunma:** `StoryCard` bileşeninin `hero`, `compact` ve `standard` dalları. Hikâye başlığının metni veritabanından gelir; buradaki yazım düzeltmeleri bu işin dışındadır (bölüm 9).

### M8. Sekme çubuğu: aktif sekmenin hap zeminini kaldır

- **Ekran:** main; sekme çubuğu dört sekmede ortaktır.
- **Dosya:** `src/navigation/AppNavigator.js`: `TabBarIcon` (169-202).
- **Ne:** Aktif ikonun arkasındaki hap zemin ve açılma animasyonu kalkar.
- **Neden:** Aktif sekme üç işaretle vurgulanıyor: hap zemin, dolu ikon, renkli yazı. İkisi yeter (G1).
- **Nasıl:**
  1. `Animated.View` öğesini sil (186-197).
  2. `anim`, `useEffect` bloğu ve `pillScale` satırlarını sil (171-182). `colors` ve `isDark` bu bileşende başka yerde kullanılmıyorsa `useTheme()` satırını da sil.
  3. `Animated`, `Easing`, `useRef`, `useEffect` importlarına dokunma; dosyanın başka yerlerinde kullanılıyor mu `grep` ile doğrula, yalnızca yetim kalanı sil.
- **Doğrulama:** Aktif sekmede dolu ikon ve petrol yazı vardır, arkasında zemin yoktur. "Okuma Yolu" sekmesindeki bildirim noktası (`showProgressDot`) görünmeyi sürdürür.

### M9. Arama alanını kaldır

- **Ekran:** main.
- **Dosya:** `src/screens/HomeScreen.js`: arama JSX (2382-2403, 2419-2423), stiller (1382-1418), arama durumu (652-657 dolayı).
- **Ne:** Tam genişlikteki arama alanı ve ana ekrandaki satır içi arama kodu silinir. Aramaya M1'de eklenen ikondan gidilir.
- **Neden:** Arama alanı her açılışta yaklaşık 58 pt yer tutuyor; ayrı bir arama ekranı zaten var (G6). Karar D3.
- **Nasıl:**
  1. Önce eşdeğerliği doğrula. Aynı üç sorguyu (bir hikâye adı, bir kategori adı, sonuçsuz bir sözcük) hem ana ekrandaki alana hem `Search` ekranına yaz. Sonuçlar aynı değilse dur, farkı kullanıcıya bildir ve bu görevi uygulama.
  2. Arama alanını (2382-2403) ve sonuç sayısı satırını (2419-2423) sil.
  3. Satır içi aramanın yetimlerini sil. `grep -n "searchQuery\|setSearchQuery\|isSearchActive" src/screens/HomeScreen.js` ile hepsini bul:
     - Durum ve türetilmiş değerler (652-657 dolayı) ile sıralama ve süzmedeki arama koşulları.
     - JSX koşullarındaki `!isSearchActive &&` parçaları (2428, 2482, 2615, 2756, 2790, 2901, 2932, 3123 dolayı).
     - Boş durum kartındaki arama dalları (2939-2958).
     - Stiller: `searchWrap`, `searchInput`, `searchClearBtn`, `searchResultLine`. `searchEmptyButton` ve `searchEmptyButtonText` kategori boş durumunda da kullanılıyor; kalır.
     - `TextInput` importu (6), başka kullanım yoksa.
  4. Ana ekrandaki aramaya bağlı bir analitik olayı varsa `docs/ANALYTICS_EVENTS.md` dosyasını güncelle.
- **Doğrulama:** Bloğun altında arama alanı yoktur; günlük şerit doğrudan bloğu izler. Arama ikonuna dokununca `Search` ekranı klavye açık gelir. Kategori süzgeci boş sonuç verince "Tümünü göster" düğmesi çalışır. `grep -n "isSearchActive\|searchQuery" src/screens/HomeScreen.js` sonuç vermez. `npm test` geçer.
- **Dokunma:** `SearchScreen.js`.

### M10. Metin düzeltmeleri

- **Ekran:** main.
- **Dosya:** `src/locales/i18n.js`.
- **Ne:** İki metin düzeltilir.
- **Neden:** G8.
- **Nasıl:**
  1. `tr` `home_primary_continue_cta`: "Devam Et" yerine "Devam et" (2174).
  2. `de` `home_primary_continue_eyebrow`: "Naechster Schritt" yerine "Nächster Schritt" (4468).
- **Doğrulama:** Hero butonunda "Devam et" yazar. Almancada etiket "Nächster Schritt" olarak görünür.

## 7. Faz 4: doğrulama

**Birincil hedefe katkısı:** Hedefteki ölçüler sayıyla kontrol edilir ve tasarım belgesi kodla aynı şeyi söyler.

### V1. Otomatik kontroller

Testler geçmeli:

```bash
npm test
```

Değişen satırlarda yeni sabit renk olmamalı. Çıktı boş olmalı:

```bash
git diff -U0 -- src/screens src/navigation src/components/StoryCard.js | grep -E '^\+[^+].*(#[0-9A-Fa-f]{3,8}\b|rgba?\()'
```

Değişen satırlarda sayıyla yazılmış yazı boyutu ya da köşe olmamalı. Çıktı boş olmalı:

```bash
git diff -U0 -- src/screens src/navigation src/components/StoryCard.js | grep -E '^\+[^+].*(fontSize|[rR]adius): *[0-9]'
```

`src/components/HeroSun.js` ve `src/components/CategoryTab.js` yeni dosyalardır, `git diff` içinde görünmez. İkisinde de sabit renk olmamalı. Çıktı boş olmalı:

```bash
grep -nE '#[0-9A-Fa-f]{3,8}\b|rgba?\(' src/components/HeroSun.js src/components/CategoryTab.js
```

`src/components/AnimatedLogo.js` G9 istisnasıdır.

### V2. Görsel kontrol

Her satır için ekran görüntüsü al ve `docs/screenshots/tasarim-yenileme/` altına kaydet.

| Ekran | Durum | Tema | Dil | Genişlik |
|---|---|---|---|---|
| launch | ilk açılış, uzun yükleme, hata | açık, koyu | tr | 402 |
| main | okumaya devam eden kullanıcı | açık, koyu | tr, de | 402, 375 |
| main | hiç okumamış kullanıcı | açık | tr | 402 |
| main | günlük hedef tamam (kariyer içeriği, rozet karuseli) | açık | tr | 402 |
| main | yarım hikâye var ("Kaldığın yerden") | açık | tr, de, es | 402, 375 |
| main | okunmamış öneri var ("Senin için seçtiklerimiz" görünür) | açık | tr | 402 |
| main | çevrimdışı, kategori süzgeci boş, yükleniyor | açık | tr | 402 |
| main | sayfa en üstte aşağı çekilmiş, sayfa aşağı kaydırılmış | açık | tr | 402 |

### V3. Ölçüler

- main, 402×874, açık tema, `tr`, okumaya devam eden kullanıcı, öneriler okunmuş: ilk liste satırının üst kenarı ekran yüksekliğinin %60'ından yukarıdadır (önce %81).
- Hiçbir dekor hiçbir yazıyla ve butonla kesişmez.
- Petrol blokta tek büyük yazı hikâyenin adıdır.
- Seri bir kez, günlük sayaç bir kez görünür. "Okuma Yolu" hedefine yalnızca sekmeden ve günlük şeritten gidilir.
- İlk ekran görünümünde Playfair yalnızca hikâye adlarındadır.
- İlk ekran görünümünde dolgulu yüzey olarak yalnızca petrol blok, içindeki buton ve liste görselleri bulunur; çerçeveli kutu yoktur.
- Açık temada durum çubuğu ikonları ana ekranda beyaz, diğer ekranlarda koyudur.
- Açılışta gradyan, hale ve nokta yoktur. Yükleme göstergesi ve "Tekrar dene" butonu açık temada görünür.

### V4. `DESIGN.md` dosyasını güncelle

- §1: yazı tipi satırına G4'teki kullanım sınırını yaz.
- §3: `typography.scale` tablosunu ekle; bölüm başlığının Inter olduğunu yaz.
- §4: ana sayfa yapısını yeni düzene göre yeniden yaz (petrol üst blok, tek satır şerit, koşullu öneriler, kategori sekmeleri, liste). Arama satırını, tarih satırını, yol düğmesini ve "Daha fazla hikâye" başlığını çıkar.
- §5: hero (kart yerine tam genişlikte blok; ikon yok, gölge yok; güneş `HeroSun.js`, bloğun alt kenarında), birincil buton köşesi, kategori sekmesi (`CategoryTab.js`), seri göstergesi (çerçevesiz), liste satırı (ayraçlı) satırlarını güncelle. Ana ekranda durum çubuğunun açık renk olduğunu yaz.
- §7: kontrol listesinin başına bu dosyanın 1. bölümüne atıf ekle.
- Uygulanmayan bir karar (bölüm 2'de alternatifi seçilen) varsa belgeye o hâliyle yaz.

## 8. Diğer ekranlara uygulama

### İzlenecek sıra

1. Ekranın güncel görüntüsünü al: açık ve koyu tema, `tr` ve `de`. `assets/screenshots/` altına koy.
2. Ekranı G1-G13 kurallarına göre denetle. Her ihlal için bu dosyadaki biçimde bir görev yaz: ekran, dosya, ne, neden (kural numarasıyla), nasıl, doğrulama.
3. Bulguyu ayır: ortak bileşenden mi geliyor, ekrana mı özgü? Ortak olanı bir kez düzelt, kullanan ekranların hepsine bak.
4. Görevleri bu dosyaya yeni bir faz olarak ekle, uygula, bölüm 7'deki adımlarla doğrula.
5. `DESIGN.md` dosyasını güncelle.

### Şimdiden bilinen bulgular

9 Aralık 2026'da `assets/screenshots/` altındaki diğer görüntülerden çıkarıldı. Dosya adlarını işe başlarken doğrula.

- **Yol seçimi** (`CareerPathSelectionScreen.js`, `CareerPathArtwork.js`): kart başlıkları krem zeminde beyaz ve okunmuyor (IMG_2732, IMG_2733); "TÜM YOLLARI…" hapı kartın dışına taşıyor; mor-mavi gradyan, küre ve yıldız var (`CareerPathArtwork.js:7`); kaydırınca içerik durum çubuğunun altından geçiyor.
- **Kütüphane** (`LibraryScreen.js`): ekran başlığının altında süslü alt satır var; "Arşivim" listesinde aynı kategori görseli art arda geliyor; "Lid" çipi sıralama düğmesinde sert kesiliyor. Kategori süzgeci `CategoryTab` bileşenine geçer.
- **Okuma Yolu** (`CareerPathExperience.js`, `CareerHero.js`): "Sıradaki adımın" Inter, diğer başlıklar Playfair; paylaş düğmesi güneşin üstünde; kartta nokta ve dalga süsleri var.
- **Unvan kazanma modalı**: serpiştirilmiş kare ve noktalar; kapat düğmesi güneşin üstünde.
- **Paywall** (`PaywallScreen.js`): renkli karoda ikon listesi; "Sınırsız hikâye — tüm kategoriler" metninde uzun çizgi; yarım puntolu boyutlar (11.5, 12.5, 13.5, 14.5).
- **Profil** (`ProfileScreen.js`): renkli karoda ikon satırları; 12 sabit hex; "Seri dondurma" profil kartında var, paywall listesinde yok. İlgi alanı çiplerinde (`CategoryPill` `inline`) ikon karosu kalkar.
- **Segment kontrolü**: Arşivim, Okuma Yolu ve Profil > Görünüm üç ayrı biçim kullanıyor. Tek bileşene indir.
- **Güneş**: `PaywallScreen.js`, `ProfileScreen.js`, `AdOrPremiumSheet.js` ve `CareerHero.js` içindeki yerel `HeroSun` kopyaları `src/components/HeroSun.js` bileşenine geçer. Ufuk biçimi o ekranın yüzeyine uyuyor mu, ekranın sırası gelince karar verilir.
- **Kesme işareti**: paywall'da "Premium'u", profilde "Premium’a" yazıyor (G8).

## 9. Kapsam dışı

- Playfair Display yerine başka bir serif seçmek.
- Marka işaretinin tümünü düzleştirmek: uygulama ikonu, yerel açılış görseli, mağaza görselleri.
- Hikâye başlıklarındaki yazım (veritabanı içeriği): "Hikaye" yazımı, başlıkta uzun çizgi, karışık büyük harf. Hikâye üretim hattının işidir.
- Almanca metinlerde "ae", "oe", "ue" yazımlarının genel taraması.
- "Bugün 0/3" ile önerilerin "hepsi okundu" sayılması arasındaki veri mantığı.
- "Kaldığın yerden" içeriğindeki kategori rozeti, kategori çipi ve yazar satırı.
- Liste satırındaki etiketsiz sohbet ikonunun anlaşılırlığı.
- Koyu temaya özel tasarım kararları.
