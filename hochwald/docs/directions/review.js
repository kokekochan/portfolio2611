// The film is silent. The neighboring German description is its text alternative.
// Without JavaScript, the four images and the native player stay visible in order.
const screens=[...document.querySelectorAll('.plate')];
const players=[...document.querySelectorAll('video')];
players.forEach(video=>video.addEventListener('play',()=>{
  players.forEach(other=>{if(other!==video)other.pause();});
}));
for (const section of screens){
  const area=section.querySelector('.exhibit');
  const media=[...area.querySelectorAll('figure')];
  const buttons=document.createElement('div');
  buttons.className='tools';
  buttons.setAttribute('role','group');
  buttons.setAttribute('aria-label','Ansicht für '+section.querySelector('h2').textContent.trim());
  const controls=media.map((figure,index)=>{
    const choice=document.createElement('button');
    choice.type='button';
    choice.textContent=figure.dataset.name;
    choice.setAttribute('aria-controls',figure.id);
    choice.addEventListener('click',()=>show(index));
    buttons.append(choice);
    return choice;
  });
  function show(index){
    media.forEach((figure,i)=>{
      if(i!==index)figure.querySelector('video')?.pause();
      figure.hidden=i!==index;
      controls[i].setAttribute('aria-pressed',String(i===index));
    });
  }
  show(0);
  area.before(buttons);
}
addEventListener('hashchange',()=>players.forEach(video=>video.pause()));
