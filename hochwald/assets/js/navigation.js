import { one, all, delayFrame } from './shared.js';
import { config } from './config.js';

const root=document.documentElement;
const menu=one('.menu');
const $nav=one('#nav');
root.classList.add('js');

function setMenu(active) {
  if(menu.getAttribute('aria-expanded')===String(active))return;
  root.classList.toggle('nav-open',active);
  menu.setAttribute('aria-expanded',String(active));
  menu.setAttribute('aria-label',active?'Menü schließen':'Menü öffnen');
}
menu.addEventListener('click',event=>{
  const opening=menu.getAttribute('aria-expanded')!=='true';
  setMenu(opening);
  // Mobile navigation precedes its trigger in DOM order.
  if(opening&&event.detail===0)one('a',$nav).focus({preventScroll:true});
});
document.addEventListener('click',event=>{if(!menu.contains(event.target))setMenu(false)});
document.addEventListener('focusin',event=>{if(!one('#head').contains(event.target))setMenu(false)});
matchMedia('(max-width:940px)').addEventListener('change',()=>setMenu(false));
const elements=all('#nav a').map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(([,el])=>el);
let highlighted;
function update() {
  root.classList.toggle('scrolled',scrollY>8);
  const target=elements.filter(([,el])=>el.getBoundingClientRect().top<=innerHeight*.32).at(-1)?.[0];
  if(highlighted===target)return;
  highlighted?.removeAttribute('aria-current');
  highlighted=target;
  target?.setAttribute('aria-current','location');
}
update();
const scroll=delayFrame(update);
addEventListener('scroll',scroll,{passive:true});
addEventListener('resize',scroll);
addEventListener('pageshow',scroll);

const token=new URLSearchParams(location.search).get('demo');
const review=one('.review-stamp');
const presenting=token && /^[a-z0-9-]{1,10}$/i.test(token);
function toggleSwitch(show) {
  if(!presenting||one('nav',review).hidden===!show)return;
  one('nav',review).hidden=!show;
  one('button',review).setAttribute('aria-expanded',String(show));
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') {
    if(root.classList.contains('nav-open')){setMenu(false);menu.focus()}
    if(review.contains(document.activeElement)){toggleSwitch(false);one('button',review)?.focus()}
  }
});

if(presenting) {
  root.classList.add('review');
  const here=Object.keys(config.editions).find(key=>root.classList.contains(key));
  const folder=root.dataset.assets.slice(0,-7);
  const filename=location.pathname.split('/').pop()||'index.html';
  const desktop=folder+'demo/index.html?demo='+token;
  for(const link of all('a[href]')){
    const href=link.getAttribute('href');
    if(!href.startsWith('#')&&/\.html(?:#|$)/.test(href)&&link.origin===location.origin)link.search='?demo='+token;
  }
  review.innerHTML=`<a href="${desktop}">© 2026 Juno Henseler · ${token}</a><span>Nur zur Ansicht</span>
    <button type="button" aria-expanded="false" aria-controls="change-design"><b>${config.editions[here].name} · </b>Entwürfe ↓</button>
    <nav id="change-design" aria-label="Präsentation" hidden></nav>`;
  const nav=one('nav',review);
  nav.innerHTML=Object.entries(config.editions).map(([id,e])=>`<a data-design="${id}" ${here===id?'aria-current="page"':''} href="${folder}${e.path}${filename}?demo=${token}">${e.name} <span>↗</span></a>`).join('')+`<a href="${desktop}">Zur Übersicht <span>↗</span></a>`;
  const switcher=one('button',review);
  switcher.onclick=()=>{
    if(nav.hidden){
      const section=one('#nav [aria-current]')?.hash||'';
      const params=new URLSearchParams({demo:token});
      if(section==='#technik')params.set('step',one('.steps [aria-pressed=true]')?.dataset.choice||0);
      if(section==='#funktion') {
        params.set('station',one('.station-nav [aria-pressed=true]')?.dataset.choice||1);
        params.set('reading',one('.level [aria-pressed=true]')?.dataset.choice||'basic');
        params.set('air',one('#air').value);
        params.set('flow',one('.flow-control [aria-pressed=true]').dataset.choice);
      }
      for(const anchor of all('[data-design]',nav)) {
        anchor.search='?'+params;
        anchor.hash=section;
      }
    }
    toggleSwitch(nav.hidden);
  };
  document.addEventListener('click',e=>{if(!review.contains(e.target))toggleSwitch(false)});
  document.addEventListener('focusin',e=>{if(!review.contains(e.target))toggleSwitch(false)});
  addEventListener('keydown',e=>{
    if(e.altKey&&e.shiftKey&&e.code==='KeyD'){e.preventDefault();location.href=desktop}
  });
  review.hidden=false;
}
export function attachDialog(dialog) {
  const close=()=>dialog.close();
  for(const item of all('[data-dismiss]',dialog))item.addEventListener('click',close);
  dialog.addEventListener('click',e=>{if(e.target===dialog && dialog.id!=='explorer'&&
    (e.clientX<dialog.offsetLeft||e.clientX>dialog.offsetLeft+dialog.offsetWidth||e.clientY<dialog.offsetTop||e.clientY>dialog.offsetTop+dialog.offsetHeight))close()});
  return ()=>{
    if(dialog.open)return;
    if(presenting)one('.dialog-head',dialog).dataset.credit='© Juno Henseler · '+token;
    setMenu(false);
    dialog.showModal();
    dialog.scrollTop=0;
    one('[data-dismiss]',dialog).focus({preventScroll:true});
  };
}
export function progress(range) {
  range.style.setProperty('--pc',100*(range.value-range.min)/(range.max-range.min)+'%');
}
for(const input of all('input[type=range]')) {
  input.addEventListener('input',()=>progress(input));
  progress(input);
}
