"""Okuma sayfası üretir: python3 sayfa.py <çıktı.html> <hikayeler.md>..."""
import re,sys,html,json,os
BURASI=os.path.dirname(os.path.abspath(__file__))
LINK=r'<a href="\1" target="_blank" rel="noopener">\1</a>'
sys.path.insert(0,BURASI);sys.dont_write_bytecode=True;from kontrol import oku
out,*files=sys.argv[1:]
css=open(BURASI+'/sayfa.css',encoding='utf-8').read()
def il(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'##(.+?)##',r'<mark>\1</mark>',t);t=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',t)
    return re.sub(r'\*(.+?)\*',r'<em>\1</em>',t)
def prose(s):
    r=''
    for p in re.split(r'\n\s*\n',s):
        ls=p.split('\n')
        r+=('<blockquote>'+'<br>'.join(il(l.lstrip('> ')) for l in ls)+'</blockquote>') if ls[0].startswith('>') else '<p>'+il(' '.join(ls))+'</p>'
    return r
SEC=lambda h,b:f'<section><h3>{h}</h3>{b}</section>'
ORT={'self':'Kendine','meeting':'Toplantı','oneonone':'Birebir','family':'Aile','social':'Sosyal'}
nav=art='';K=[]
for f in files:
    head,H=oku(f);g=lambda k:(re.search(r'\*\*'+k+r':\*\* (.*)',head) or ['',''])[1].strip()
    bt=head.split('\n')[0].lstrip('# ').strip()
    nav+=f'<details><summary>{il(bt)}<small>{il(g("Yazar"))} · {il(g("Kategori"))} · {len(H)} hikâye</small></summary>'
    for i,d in enumerate(H,1):
        k=d['key'];K.append(k);S=d['bolum']
        nav+=f'<a href="#{k}" data-k="{k}"><span>{i}</span><div>{il(d["title"])}<small>{il(d["hook"])}</small></div></a>'
        les=''.join('<li>'+re.sub(r'^<b>(.+?)</b> (.*)$',r'<h4 style="margin:0">\1</h4><p>\2</p>',il(l.strip('$')))+'</li>' for l in S['lessons'].split('\n') if l.strip())
        ref=''
        for l in S['reflect'].split('\n'):
            l=l.strip()
            if l.startswith('**'):ref+=f'<h4>{il(l.strip("*"))}</h4>'
            elif l.startswith('- '):ref+=f'<p class="q">{il(l[2:])}</p>'
            elif l.startswith('&&'):ref+=f'<p class="big ask">{il(l.strip("&"))}</p>'
        use='<ul class="use">'
        for l in S['use'].split('\n'):
            m=re.fullmatch(r'%%context:(\w+) \| (.+?) :: "(.+)"%%',l.strip())
            if m:use+=f'<li><b>{ORT[m[1]]}: {il(m[2])}</b><p>"{il(m[3])}"</p></li>'
        use+='</ul>'
        src=''.join(f'<li>{re.sub(r"(https?://(?:[^\s<|()]|\([^\s<|()]*\))+)",LINK,il(x.strip()))}</li>' for x in d.get('kaynak','').split(' | '))
        art+=f'<article data-k="{k}" hidden><header><h2>{il(d["title"])}</h2><p>{il(bt)}, {il(g("Yazar"))} · {i}/{len(H)}</p><p>{il(d["description"])}</p></header>'
        art+='<section>'+f'<div class="big">{prose(S["open"])}</div></section>'+SEC('Hikâye',prose(S['story']))+SEC('Bu hikâyeden ne çıkarıyoruz?',f'<ul>{les}</ul>')+SEC('Kendine Sor',ref)+SEC('İlk adımın ve sohbette kullan',use)+SEC('Cebinize koyun',f'<p class="big">{il(S["pocket"].strip("@"))}</p>')+SEC('1 dakikalık anlatım',f'<p>{il(d["one_minute_summary"])}</p>')
        art+=SEC('Sohbet ve paylaşım metinleri',''.join(f'<h4>{a}</h4><p>{il(d[b])}</p>' for a,b in [('30 saniyelik anlatım','thirty_sec')]))
        art+=SEC('Editör notu',f'<div class="src"><p><b>Kitapta geçiyor mu:</b> {il(d["kitapta"])}</p><p><b>Not:</b> {il(d.get("not","yok"))}</p><p><b>Kaynaklar</b></p><ul>{src}</ul></div>')+'</article>'
    nav+='</details>'
js='''const K=%s,$=i=>document.getElementById(i);function show(top){let k=location.hash.slice(1);if(!K.includes(k))k=K[0];const i=K.indexOf(k);
document.querySelectorAll("article").forEach(a=>a.hidden=a.dataset.k!=k);
document.querySelectorAll("nav a").forEach(a=>{const o=a.dataset.k==k;o?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");if(o){a.closest("details").open=true}});
$("prev").disabled=!i;$("next").disabled=i==K.length-1;$("prev").onclick=()=>location.hash=K[i-1];$("next").onclick=()=>location.hash=K[i+1];
if(top)document.querySelector("main").scrollIntoView()}addEventListener("hashchange",()=>show(true));show(!!location.hash)'''%json.dumps(K)
assert len(set(K))==len(K)
n=len(K);t=f'{len(files)} kitap, {n} hikâye'
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
open(out,'w',encoding='utf-8').write(f'<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{t}</title><style>{css}</style></head><body><nav aria-label="Kitaplar ve hikâyeler">{nav}</nav><main>{art}<div class="next"><button id="prev">Önceki hikâye</button><button id="next">Sonraki hikâye</button></div></main><script>{js}</script></body></html>')
print(t)
