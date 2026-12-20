const menu=document.querySelector('#menu'),nav=document.querySelector('nav')
function toggle(open){menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
nav.onclick=()=>toggle(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}})
const buttons=document.querySelectorAll('.tabs button'),panels=document.querySelectorAll('blockquote')
buttons.forEach((button,i)=>button.onclick=()=>buttons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));panels[j].hidden=i!==j}))
document.querySelector('form').onsubmit=e=>{e.preventDefault();document.querySelector('[role=status]').textContent='Önizleme tamamlandı. Adresin kaydedilmedi.'}
