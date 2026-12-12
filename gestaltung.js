(() => {
  const $ = sel => document.querySelector(sel);
  const slider = $('#stitch'), play = $('#play'), canvas = $('.motif canvas');
  const ctx = canvas.getContext('2d'), data = window.HEINE_SNAKE;
  if (!data || !ctx) return;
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
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&timer)stop()}).observe($('.proof'));
})();
// Keep the active tab visible on narrow screens without moving the document.
(() => {
  const tabs = document.querySelector('.pb-tabs');
  new MutationObserver(() => {
    const link=tabs.querySelector('[aria-current]');
    if (!link || tabs.scrollWidth<=tabs.clientWidth) return;
    const rect=link.getBoundingClientRect(), box=tabs.getBoundingClientRect();
    if(rect.left<box.left || rect.right>box.right)
      tabs.scrollLeft+=rect.left-box.left-(box.width-rect.width)/2;
  }).observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  document.querySelector('a[href="#scheda-demo"]').addEventListener('click',()=>{
    document.querySelector('.scheda-fold').open=true;
  },true);
})();
