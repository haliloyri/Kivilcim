# Okuma Yolu — Yol Haritası

Tarih: 2026-12-19
Kapsam: Okuma Yolu (Albor Yolu) deneyimi: Yolum sekmesi, yol odaklı ana sayfa, rütbe/yol motoru, rollout.
Kaynaklar: `docs/ALBOR_YOLU_IMPLEMENTATION_STATUS.md`, `docs/ALBOR_YOLU_IMPLEMENTATION_TASKS.md`, `docs/ALBOR_YOLU_QA_MATRIX.md`, `docs/superpowers/specs/2026-12-13-ana-sayfa-yol-odakli-design.md`, `albor-proje-dokumanlari/TASARIM_YAPILACAKLAR.md`.

## Neredeyiz

| Alan | Durum | Kanıt |
|---|---|---|
| Domain ve ilerleme motoru (H/K/D/U/G, öneri, next-action) | Bitti | Faz 1 `done`, KY-100…106 |
| Yol odaklı ana sayfa: görünüm modeli, metinler, kapak, düzen | Kodlandı | Commit'ler `4f52ae3`…`ef4e56d` |
| Ana sayfa görsel doğrulama (plan Task 6) | Açık | Plan kutuları işaretsiz; önizleme turu kayıtlı değil |
| Supabase, offline sync | Kısmen | Canlı migration doğrulaması yok (KY-004) |
| Davranış olayları, context, görsel sistem, Yolum ekranı, seçim/capstone, i18n/a11y | Kısmen | Repo içi tamam; cihaz denetimi yok |
| Cihaz QA, build smoke, shadow, rollout, eski rozet temizliği | Başlanmadı | KY-1001…1005 `[ ]` |

Test durumu (2026-07-25 kaydı): `npm test` 14 suite, 48 test geçiyor. Ana sayfa işinden sonra güncel sayı yeniden alınmalı.

## Aşama 1 — Ana sayfayı kapat (kısa)

Amaç: yol odaklı ana sayfa işini kanıtla bitirmek.

1. Plan Task 6: tek ekranlık geçici girişle önizle (tam uygulama Expo web'de paketlenmiyor). Durumlar: yeni kullanıcı, yol seçmemiş, kotası dolmuş ücretsiz, Premium, çevrimdışı. Açık/koyu tema, genişlik < 380.
2. Bulunan sorunları düzelt; geçici dosyaları sil, `.claude/launch.json` değişikliğini geri al.
3. `npm test` ve `localeParity` yeniden çalıştır; sonuçları `ALBOR_YOLU_QA_MATRIX.md`'ye işle.
4. Plan dosyasındaki kutuları gerçek duruma göre işaretle.

Çıkış ölçütü: sayfadaki her bölüm bir hikâyeyle biter; ücretsiz kullanıcıda raf boş görünmez; sıradaki adım kartı Yolum ile aynı şartı söyler.

## Aşama 2 — Tasarım borcu (Okuma Yolu ekranı)

`TASARIM_YAPILACAKLAR.md` bulguları:

- `CareerPathExperience.js`, `CareerHero.js`: "Sıradaki adımın" Inter, diğer başlıklar Playfair. Tek yazı tipine indir.
- Paylaş düğmesi güneşin üstünde. Yerleşimi düzelt.
- Kartta nokta ve dalga süsleri: kaldır (D-serisi karar çizgisiyle uyumlu).
- `CareerPathSelectionScreen.js`, `CareerPathArtwork.js`: kart başlığı krem zeminde beyaz ve okunmuyor; "TÜM YOLLARI…" hapı taşıyor; mor-mavi gradyan, küre, yıldız; içerik durum çubuğunun altından geçiyor.
- Unvan kazanma modalı: serpiştirilmiş kare/nokta, kapat düğmesi güneşin üstünde.
- Segment kontrolü: Arşivim, Okuma Yolu, Profil > Görünüm için tek bileşen.
- `HeroSun`: `CareerHero.js` içindeki yerel kopyayı `src/components/HeroSun.js`'e taşı.

Bağımlılık: Aşama 1 bitmeden başlama; ana sayfa ile Yolum aynı görsel dili kullanmalı.

## Aşama 3 — Canlı doğrulama (harici ortam)

| Kapı | İş | Engel |
|---|---|---|
| KY-004 | Canlı Supabase/içerik şema doğrulaması; RLS tabloları, RPC | Canlı proje erişimi |
| KY-1002 | iOS ve Android build/rota smoke'u | iOS: geçici `Albor.app` içinde `Info.plist` yok, yeniden derle. Android: Gradle build-logic takılması, lab ortamı |
| KY-1001 | Manuel cihaz QA matrisi (platform × dil/tema × kullanıcı tipi × ağ × zaman × erişilebilirlik) | Fiziksel cihaz |

Öncelik: önce KY-004 (veri bütünlüğü), sonra KY-1002, sonra KY-1001.

## Aşama 4 — Rollout

1. KY-1003 Shadow mode: staff build'de shadow capture; kontrol grubu fallback'i doğrula.
2. KY-1004 Kontrollü rollout: flag ile kademeli aç; kill switch hazır (varsayılan control, bozuk değerde güvenli fallback testli).
3. İzleme: analytics kataloğundaki kariyer olayları, event alt türü sözleşmesi (`revisit_24h`, `conversation_mark_used`, `practice_completed`).
4. Flag kapalı/açık iki akışı (legacy Progress/rozet ve Yolum) QA matrisinde işaretle.

Çıkış ölçütü: rollout penceresinde sync/queue hatası ve capstone queue sorunu yok.

## Aşama 5 — Rollout sonrası temizlik

- KY-1005: eski core rozet kodunun fiziksel temizliği (legacy earned/total hesapları, flag arkasındaki eski akış).
- KY-706 yan etkisi: legacy modal ayrıştırması tamam; flag kaldırılınca kalan dalları sil.
- Dokümanları (`TEKNIK_REHBER`, `QA_MATRIX`, `STATUS`) rollout sonucuna göre kapat.

## Kapsam dışı (bilerek)

- Rütbe şartları, kredi kuralları, `RULE_VERSION` değişikliği.
- Favori ve ses kaydının yola kredi yazması.
- Hikâyeye özel kapak görseli.
- Hikâye okuma ekranına yeni açılış parametresi.
- Sekme yapısı (Keşfet, Kütüphane, Yolum, Profil).

## Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Ana sayfa yola ilgisiz kullanıcıya görev listesi gibi gelir | Terk | Her bölüm hikâyeyle biter; alt kısımda serbest gezinme |
| Native build'ler lab dışında tamamlanmıyor | Rollout gecikir | KY-1002'yi lab/CI'a taşı |
| Canlı şema ile bootstrap şeması ayrışır | Sync kaybı | KY-004'ü rollout öncesi zorunlu kapı yap |
| Ana sayfa ile Yolum aynı şartı farklı söyler | Güven kaybı | Öncelik sırası `careerNextAction.js`'te tek kaynak; test korunur |
| Dört dilde uzun Almanca metin taşar | Görsel bozulma | Aşama 1 ve 3'te Almanca uzun metin turu |

## Sıra özeti

1. Aşama 1: ana sayfa önizleme ve test (bu hafta)
2. Aşama 2: Okuma Yolu tasarım borcu
3. Aşama 3: canlı doğrulama (KY-004 → KY-1002 → KY-1001)
4. Aşama 4: shadow ve kontrollü rollout (KY-1003, KY-1004)
5. Aşama 5: eski rozet temizliği (KY-1005)
