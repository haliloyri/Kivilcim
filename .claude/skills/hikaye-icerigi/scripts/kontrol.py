"""Hikâye taslağının biçimini denetler: python3 kontrol.py <hikayeler.md>"""
import re, sys

BOLUM = ['open', 'story', 'lessons', 'reflect', 'use', 'pocket']
ALAN = ['key', 'tür', 'description', 'hook', 'one_minute_summary', 'kaynak', 'kitapta', 'not',
        'thirty_sec']
KART = r'%%context:(meeting|oneonone|family|social|self) \| (.+?) :: "(.+)"%%'


def oku(yol):
    ust, *parca = re.split(r'(?m)^## Hikâye \d+: ', open(yol, encoding='utf-8').read())
    hikayeler = []
    for p in parca:
        h = {'title': p.split('\n')[0].strip()}
        h.update((k, v.strip()) for k, v in re.findall(r'(?m)^- \*\*([a-zü_]+):\*\* (.*)$', p))
        m = re.search(r'```\n(.*?)\n```', p, re.S)
        h['content'] = m[1].strip() if m else ''
        x = re.split(r'(?m)^\[\[(\w+)\]\]\s*$', h['content'])
        h['sira'], h['bolum'] = x[1::2], {k: v.strip() for k, v in zip(x[1::2], x[2::2])}
        hikayeler.append(h)
    return ust, hikayeler


def denetle(yol):
    ust, H = oku(yol)
    hata = 0

    def E(i, m):
        nonlocal hata
        hata += 1
        print(f'HATA {i}: {m}')

    def W(i, m):
        print(f'UYARI {i}: {m}')

    if not H:
        E('-', 'hikâye bulunamadı')
    for a in ['Yazar', 'Yayın Yılı', 'Kategori']:
        if f'**{a}:**' not in ust:
            E('-', 'üst bilgi eksik: ' + a)
    for a in ['key', 'title']:
        if len({h.get(a) for h in H}) != len(H):
            E('-', 'tekrar eden ' + a)
    for i, h in enumerate(H, 1):
        for a in ALAN:
            if not h.get(a):
                E(i, 'alan eksik: ' + a)
        if 'http' not in h.get('kaynak', ''):
            E(i, 'kaynakta bağlantı yok')
        if h['sira'] != BOLUM:
            E(i, f'bölüm sırası {h["sira"]}')
            continue
        S = h['bolum']
        metin = h['content'] + '\n' + '\n'.join(h.get(a, '') for a in
                ['title', 'description', 'hook', 'one_minute_summary', 'thirty_sec'])
        for ch in '—–“”‘’':
            if ch in metin:
                k = metin.index(ch)
                E(i, f'yasak karakter {ch!r}: {metin[max(0, k - 25):k + 15]!r}')
        n = len(S['story'].split())
        sinir = {'olay': (100, 360), 'kavram': (110, 200)}.get(h.get('tür'))
        if not sinir:
            E(i, 'tür "olay" ya da "kavram" olmalı')
        elif not sinir[0] <= n <= sinir[1]:
            E(i, f'story {n} kelime, {h["tür"]} için {sinir[0]}-{sinir[1]}')
        if not 8 <= len(S['open'].split()) <= 28:
            W(i, f'open {len(S["open"].split())} kelime')
        vurgu = [s for s in h['content'].split('\n') if '##' in s]
        if len(vurgu) > 1 or any(not re.fullmatch(r'##[^#]+##', s.strip()) for s in vurgu) \
                or any(s not in S['story'].split('\n') for s in vurgu):
            E(i, 'en çok bir ##vurgu##, story içinde ve kendi satırında olmalı')
        if not re.fullmatch(r'\$\$\*\*[^*]+[.?!]\*\* [^\n]+\$\$', S['lessons']):
            E(i, 'lessons tek satırlık $$**Başlık.** metin$$ olmalı')
        if not re.fullmatch(r'&&[^\n]+\?&&', S['reflect']):
            E(i, 'reflect tek &&soru?&& olmalı')
        kart = [re.fullmatch(KART, s.strip()) for s in S['use'].split('\n') if s.strip()]
        if len(kart) != 3 or not all(kart):
            E(i, 'use bölümünde biçimi doğru 3 kart olmalı')
        else:
            ortam = [m[1] for m in kart]
            if len(set(ortam)) != 3 or 'self' not in ortam:
                E(i, f'kart ortamları farklı olmalı ve self içermeli: {ortam}')
        if not re.fullmatch(r'@@[^\n]+@@', S['pocket']):
            E(i, 'pocket tek @@cümle@@ olmalı')
        elif len(S['pocket'].split()) > 18:
            W(i, f'cep cümlesi {len(S["pocket"].split())} kelime')
        for a, az, cok in [('one_minute_summary', 60, 130), ('thirty_sec', 35, 80)]:
            k = len(h.get(a, '').split())
            if not az <= k <= cok:
                W(i, f'{a} {k} kelime')
        if '\n>' in S['story'] or S['story'].startswith('>'):
            print(f'HATIRLATMA {i}: alıntı var, kaynakta geçtiğini doğrula')
        karsit = re.findall(r'[^.\n]{0,30} değil[,;] [^.\n]{0,30}', metin)
        if len(karsit) > 1:
            W(i, f'"değil," karşıtlığı {len(karsit)} kez: ' + ' / '.join(s.strip() for s in karsit))
        for w in ['adeta', 'âdeta', 'İşte ', 'yadsınamaz', 'dönüm noktası', 'bununla birlikte',
                  'öte yandan', 'mektedir', 'maktadır']:
            if w in metin:
                W(i, 'kalıp: ' + w.strip())
    print(f'{len(H)} hikâye, {hata} hata')
    return hata


if __name__ == '__main__':
    sys.exit(bool(denetle(sys.argv[1])))
