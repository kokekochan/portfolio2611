(() => {
  const $ = sel => document.querySelector(sel);
  const slider = $('#stitch'), play = $('#play'), canvas = $('.motif canvas');
  const ctx = canvas.getContext('2d'), data = window.HEINE_SNAKE;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const total = data.counts.sew;
  let timer;
  ctx.scale(canvas.width/data.w, canvas.height/data.h);
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  // The decoder keeps simplified paths and the exact stitch count for each run.
  function draw(n) {
    slider.value = n;
    slider.style.setProperty('--progress', n/total*100+'%');
    $('output').value = n.toLocaleString('de-DE');
    slider.setAttribute('aria-valuetext', n+' von '+total+' Stichen');
    canvas.hidden = n === total;
    $('.motif img').style.opacity = n === total ? 1 : .13;
    if (canvas.hidden) return;
    ctx.clearRect(0,0,data.w,data.h);
    for (const [thread,,count,x,y,...deltas] of data.segs) {
      if(n<=0) break;
      let a=x, b=y;
      ctx.strokeStyle=data.threads[thread].real;
      ctx.beginPath();
      ctx.moveTo(a,b);
      const end=Math.round(deltas.length/2*Math.min(n/count,1))*2;
      for(let i=0;i<end;i+=2)ctx.lineTo(a+=deltas[i],b+=deltas[i+1]);
      ctx.stroke();
      n-=count;
    }
  }
  function stop(){
    clearInterval(timer);
    timer=null;
    play.classList.remove('running');
    play.textContent= +slider.value===total ? 'Stichfolge abspielen' : 'Fortsetzen';
  }
  slider.oninput=()=>{stop();draw(+slider.value)};
  play.onclick=()=>{
    if(timer)return stop();
    if(+slider.value===total)draw(0);
    play.textContent='Pause';
    play.classList.add('running');
    timer=setInterval(()=>{
      draw(Math.min(+slider.value+480,total));
      if(+slider.value===total)stop();
    },80);
  };
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&timer)stop()}).observe($('.cover'));
  const zoom=$('#zoom');
  document.querySelectorAll('.scheda-shot img,.rozen-shot img').forEach(img=>{
    img.tabIndex=0;
    img.setAttribute('role','button');
    img.setAttribute('aria-label','Vergrößern: '+img.alt);
    img.onclick=()=>{
      zoom.querySelector('img').src=img.src;
      zoom.querySelector('img').alt=img.alt;
      zoom.showModal();
      zoom.scrollTo(0,0);
    };
    img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}};
  });
  zoom.onclick=()=>zoom.close();
  const bar=$('.pb-tabs');
  new MutationObserver(()=>{
    const active=bar.querySelector('[aria-current]');
    if(active)bar.scrollLeft+=active.getBoundingClientRect().left-bar.getBoundingClientRect().left-14;
  }).observe(bar,{attributes:true,subtree:true,attributeFilter:['aria-current']});
  const shop=$('.tl-frame iframe');
  new IntersectionObserver(([e])=>shop.contentWindow.postMessage({type:'tl-vis',on:e.isIntersecting&&!still.matches},location.origin)).observe(shop);
})();

(() => {
  const menu = document.getElementById('menu');
  const projects = document.getElementById('projects');
  document.body.classList.add('js-nav');
  const close = () => menu.setAttribute('aria-expanded','false');
  menu.onclick = () => menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {
      close();
      menu.focus();
    }
  });
  projects.addEventListener('click', e => {
    const link=e.target.closest('a');
    if(link && menu.offsetWidth){
      const section=document.querySelector(link.hash);
      section.tabIndex=-1;
      section.focus({preventScroll:true});
    }
  });
  const diagram = document.querySelectorAll('[data-step]');
  const stages = document.querySelectorAll('[data-lore-stage]');
  function sync(){
    diagram.forEach((b,i)=>b.setAttribute('aria-pressed', stages[i].getAttribute('aria-pressed')));
  }
  stages.forEach((b,i)=>{
    diagram[i].onclick=()=>{
      b.click();
      document.getElementById('loreley-ui').scrollIntoView({block:'nearest'});
    };
    b.addEventListener('click',sync);
  });
  document.querySelector('[data-lore-split]').addEventListener('click',sync);
  sync();
})();
