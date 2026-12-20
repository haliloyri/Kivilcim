import {readFileSync as read,writeFileSync as write} from 'node:fs'
const load=n=>JSON.parse(read('data/'+n+'.json','utf8'))
const esc=x=>typeof x==='string'?x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'):Array.isArray(x)?x.map(esc):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,esc(v)]))
const c=esc(load('content.tr')),s=c.sample,t=load('tokens')
const img=(name,alt='',cls='')=>'<img src="assets/'+name+'.webp" alt="'+alt+'" class="'+cls+'">'
const logo=mode=>'<a href="#top"><img class="logo" src="'+t.logo[mode]+'" alt="Albor"></a>'
const links=['stories','sample','app','faq']
const nav=c.nav.map((v,i)=>'<a href="#'+links[i]+'">'+v+'</a>').join('')
const btn='<a class="btn" href="#join">Erken erişime katıl →</a>'
const icon=n=>read('assets/icons/'+n+'.svg','utf8')
write('index.html',`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${c.title}</title>
<meta name="description" content="${c.intro}"><meta property="og:title" content="${c.title}"><meta property="og:description" content="${c.intro}"><meta property="og:image" content="assets/share.png">
<link rel="icon" href="favicon.svg"><link rel="apple-touch-icon" href="assets/brand/apple-touch-icon.png"><link rel="manifest" href="site.webmanifest"><link rel="stylesheet" href="site.css">
<style>:root{${Object.entries(t.colors).map(([k,v])=>'--'+k+':'+v).join(';')}}</style>
<body id="top"><main><div class="intro"><header>${logo('light')}<nav id="links">${nav}</nav><a class="btn" href="#join">Erken erişim →</a><button aria-label="Menü" aria-controls="links" aria-expanded="false" id="menu">${icon('Menu')}</button></header>
<div class="hero wrap"><div><h1>${c.hero[0]}<br><em>${c.hero[1]}</em></h1><p>${c.intro}</p><div class="actions">${btn}<a href="#sample">Örnek hikâyeyi oku →</a></div></div>
<div class="mock">${img('screens/home','Albor’da günün hikâyesi','phone')}${img('albi/01-albi-ayrac-karsilama','','mascot')}</div></div></div>
<section class="wrap grid" id="sample"><div class="photo"><figure>${img('stories/'+s.image,'Edwin Land ve kızı')}<figcaption>${s.caption}</figcaption></figure>${img('albi/09-albi-ayrac-dusunme','','mascot')}</div>
<div><small>ÖRNEK HİKÂYE</small><h2>${s.title}</h2><p>${s.lead}</p><div class="tabs">${s.tabs.map(([v],i)=>'<button aria-pressed="'+(!i)+'">'+v+'</button>').join('')}</div>${s.tabs.map(([,v],i)=>'<blockquote '+(i?'hidden':'')+'>'+v+'</blockquote>').join('')}
<details><summary>Hikâyenin devamını oku</summary><p>${s.ending}</p></details></div></section>
<section class="wrap" id="stories"><h2>Hikâyeleri keşfet</h2><div class="cards">${c.stories.map(([pic,k,h,p])=>'<article>'+img('stories/'+pic)+'<div><small>'+k.toLocaleUpperCase('tr')+'</small><details><summary>'+h+'</summary><p>'+p+'</p></details></div></article>').join('')}</div></section>
<div class="night"><section class="wrap grid" id="app"><div><small>ALBOR UYGULAMASI</small><h2>Kendi hızında,<br><em>kendi yolunda.</em></h2>${c.features.map(([ic,title,p])=>'<div class="feature">'+icon(ic)+'<div><strong>'+title+'</strong><p>'+p+'</p></div></div>').join('')}</div><div class="phones">${img('screens/library','Kitaplık','phone')}${img('screens/path','Yolum','phone')}</div></section></div>
<section class="wrap grid" id="faq"><div><h2>Merak ettiklerin</h2>${img('albi/10-albi-ayrac-sohbet')}</div><div>${c.faq.map(([q,a],i)=>'<details '+(!i?'open':'')+'><summary>'+q+'</summary><p>'+a+'</p></details>').join('')}</div></section>
<section id="join">${img('albi/05-albi-ayrac-paylasma')}<h2>${c.signup.heading}</h2><p>${c.signup.copy}</p><form><input aria-label="E-posta adresin" type="email" placeholder="E-posta adresin" required><button class="btn">Listeye katıl →</button><label><input type="checkbox" required> ${c.signup.consent}</label></form><p role="status">Önizleme · Bu form veri göndermez.</p></section></main>
<footer class="night"><div class="wrap">${logo('dark')}<a href="#faq">Sık sorulanlar</a><span>© 2026 Albor</span></div></footer>
<script src="site.js"></script></body></html>`)
