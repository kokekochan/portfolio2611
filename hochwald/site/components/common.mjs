import { config } from '../../assets/js/config.js';
import { two } from '../../assets/js/shared.js';

export const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const data = record => JSON.stringify(record).replaceAll('<','\\u003c');
export const icon = (dir='right') => {
  const paths = {
    close:'M5 5l18 18M5 23 23 5', menu:'M2 9h24M2 19h24', minus:'M5 14h18', plus:'M5 14h18M14 5v18',
    play:'M8 4l16 10L8 24Z', pause:'M9 5v18M19 5v18',
    expand:'M3 11V3h8m6 0h8v8m0 6v8h-8m-6 0H3v-8'
  };
  const angle={left:180,up:-90,down:90,ne:-45,right:0}[dir]||0;
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7"><path transform="rotate(${angle} 14 14)" d="${paths[dir]||'M3 14h21m-9-9 9 9-9 9'}"/></svg>`;
};
export const jump = (href,label,dir='down')=>`<a href="${href}" class="action"><span>${icon(dir)}</span>${label}</a>`;
export const openParts = (id='',label='Bauteile erkunden')=>`<button type="button" class="action" data-part="${id}" aria-haspopup="dialog"><span>${icon('ne')}</span>${label}</button>`;
export const consult = (label='Beratung (Demo)') =>`<button class="consult" type="button" data-consult aria-haspopup="dialog">${label} ${icon('ne')}</button>`;
export const chapter = (n,text) => `<span class="chapter"><span>${two(n)}</span><i>${['','I','II','III','IV','V'][n]}</i>${text}</span>`;
export const cite = (n,label='Anleitung') => `<a href="quellen.html#geraet">${label}, S. ${n}</a>`;
export const press = (value,label,current=false,other='')=>`<button type="button" data-choice="${value}" aria-pressed="${current}" ${other}>${label}</button>`;
export const field = (name,label,min,max,value,step=1) => `<input type="range" id="${name}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${value}">`;
export const image = (c,file,alt='',css='',attrs='loading="lazy"') => `<img class="${css}" src="${c.path}assets/${file}" alt="${esc(alt)}" ${attrs} decoding="async">`;
export const close = (label='Schließen')=>`<button type="button" class="icon-btn close" data-dismiss aria-label="${label}">${icon('close')}</button>`;
export const brand = c=>`<a class="brand" href="${c.home?'#start':'index.html'}">${c.mark}<span><b>${esc(c.client.name)}</b><small>${esc(c.client.trade)}</small></span></a>`;
export const sections=[['technik','Technik'],['funktion','Funktion'],['haus','Ihr Haus'],['heizkosten','Heizkosten'],['faq','FAQ']];
export const longBrand=({client})=>client.name.length>10||client.trade.length>16?' extended':'';
function header(c) {
  const prefix=c.home?'':'index.html';
  return `<a class="skip" href="#inhalt">Zum Inhalt</a>
  <header id="head" class="${longBrand(c).trim()}"><div class="review-stamp" hidden></div><div class="wrap head-row">
    ${brand(c)}
    <nav id="nav" aria-label="Hauptmenü">${sections.map(([link,label])=>`<a href="${prefix}#${link}">${label}</a>`).join('')}</nav>
    <div class="head-tools">${c.home?longBrand(c)?consult('<span class="complete-label">Beratung (Demo)</span><span class="compact-label" aria-hidden="true">Demo</span>'):consult():`<a href="index.html" class="consult">Zur Studie ${icon('ne')}</a>`}
    <button class="icon-btn menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menü öffnen">${icon('menu')}${icon('close')}</button></div>
  </div></header>`;
}
export function otherEditions(c) {
  return `<nav aria-label="Weitere Entwürfe" class="switcher"><a href="${c.path}demo/index.html">Alle Entwürfe</a>
  ${c.client.editions.map(key=>`<a href="${c.path}${config.editions[key].path}${c.page}" data-edition="${key}" ${key===c.keyName?'aria-current="page"':''}>${config.editions[key].name}</a>`).join('')}</nav>`;
}
function footer(c) {
  return `<footer class="wrap site-foot">
    <div class="foot-brand">${brand(c)}<nav aria-label="Über die Studie">
      <a href="quellen.html">Quellen</a><a href="making-of.html">Making-of</a><a href="hinweis.html">Hinweis &amp; Rechte</a>
    </nav><a class="return-top" href="#start">Nach oben ${icon('up')}</a></div>
    <div class="fine"><p>${esc(c.client.name)} ${esc(c.client.trade)} ist ein fiktiver Fachbetrieb. ${c.p.trademark}</p>
    <a class="credit" href="hinweis.html#rechte">© 2026 ${esc(c.client.designer)}<br>Alle Rechte vorbehalten</a></div>
    ${otherEditions(c)}
  </footer>`;
}
export function shell(context, page, title, description, main, payload=null) {
  const c={...context,home:page==='index.html',page};
  const edition=config.editions[c.keyName];
  const base=c.client.base?c.client.base+edition.path:'';
  const meta=esc(`${title} · ${c.client.name} ${c.client.trade} · ${edition.name}`);
  const canonical=base+(c.home?'':page);
  const card=c.key==='hochwald'&&c.home&&c.keyName==='A'?'website-demo':'card-'+c.keyName.toLowerCase();
  const cover=(c.client.base||c.path)+'assets/images/'+card+'.jpg';
  const theme=c.themes[c.keyName];
  const colors=`--base:${theme.base};--ink:${theme.ink};--quiet:${theme.quiet};--hot:${theme.signal};--ramp:${c.themes.A.ramp.join(',')}`;
  const fonts={A:['onest','source-serif-italic'],B:['plex','source-code'],C:['source-serif','source-serif-italic','onest']}[c.keyName];
  return `<!doctype html>
<html lang="de" class="${c.keyName} ${c.home?'visit':'leaf'}" data-assets="${c.path}assets/" style="${colors}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${c.client.designer}">
<meta name="copyright" content="© 2026 ${c.client.designer}. Alle Rechte vorbehalten.">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="${theme.base}">
${base?`<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">`:'<meta name="robots" content="noindex,nofollow,noarchive">'}
<meta property="og:type" content="website">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${meta}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${cover}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Wärmepumpe im Entwurf von Juno Henseler">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${cover}">
<link rel="icon" href="${c.path}assets/brand/${c.client.mark}" type="image/svg+xml">
${c.home&&c.keyName==='B'?`<link rel="preload" href="${c.path}assets/plans/view-front.webp" as="image" fetchpriority="high">`:''}
${fonts.map(font=>`<link rel="preload" href="${c.path}assets/fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${c.path}assets/css/base.css">
<link rel="stylesheet" href="${c.path}assets/css/${c.home?'visit':'pages'}.css">
<link rel="stylesheet" href="${c.path}assets/css/${edition.path.slice(0,-1)||'waermebild'}.css">
<script type="application/ld+json">${data({'@context':'https://schema.org','@type':'WebPage',name:title,inLanguage:'de-DE',
  description,...(base?{url:canonical,image:cover}:{}),mainEntity:{'@type':'CreativeWork',name:c.client.name+' · '+edition.name,author:{'@type':'Person',name:c.client.designer},copyrightYear:2026}})}</script>
${payload?`<script type="application/json" id="page-data">${data(payload)}</script>`:''}
<script type="module" src="${c.path}assets/js/${c.home?'visit':'navigation'}.js"></script>
</head>
<body id="start">
${header(c)}
<main id="inhalt" tabindex="-1">${main}</main>
${footer(c)}
</body></html>`;
}
