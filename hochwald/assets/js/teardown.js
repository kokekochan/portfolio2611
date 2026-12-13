import * as T from 'three';
import { createReference, scale, travel } from './aquarea.js';
import { createStudioEnvironment } from './product-model.js';

const track = document.querySelector('.teardown');
const stage = track.querySelector('.assembly');
const canvas = stage.querySelector('canvas');
const still = stage.querySelector('.assembly-view img');
const steps = [...stage.querySelectorAll('.step-nav button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const captions = [
  ['Luft-Wasser-Wärmepumpe','Wärme in','Einzelteilen.', 'Zerlegen Sie die Außeneinheit beim Scrollen. Scrollen Sie zurück, um sie wieder zusammenzusetzen.'],
  ['Ausblasgitter · S. 11','Zwei Wege','für Luft.', 'Hinter den beiden Gittersegmenten sitzen zwei Axialventilatoren. Sie bewegen Außenluft durch die Einheit.'],
  ['Frontplatte 01 · S. 8','Unter der','Verkleidung.', 'Die abgewinkelte Frontplatte umschließt den rechten Bereich. Dahinter liegen Elektrik und Wasserkreislauf.'],
  ['Abdeckung 03 · S. 8','Die Elektrik','im Blick.', 'Unter der oberen Platte sitzt der Anschlusskasten. Hinter seiner Abdeckung sind die Klemmen zu sehen.'],
  ['Pumpe 07 · Filter 08 · S. 8','Wasser in','Bewegung.', 'Rechts unten liegen Pumpe und Magnetfilter. Die Pumpe hält das Heizwasser im Umlauf. Die Leitungswege sind vereinfacht.'],
];
const sequence = { grille:[0,1], panel:[1,2], lid:[1.65,2.7], terminal:[2.4,3], fan:[3,4], water:[3,4] };
let draw;
function setup() {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  const scene = new T.Scene();
  scene.environment = createStudioEnvironment(renderer);
  scene.add(new T.HemisphereLight(0xeeffff,0x69716a,1.9));
  for (const [x,y,z,color,intensity] of [[-4,5,4,0xffffff,3.8],[5,3,-4,0xdfff94,4],[4,2,3,0xdceaff,1.6]]) {
    const lamp = new T.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,60);
  const model = createReference();
  scene.add(model);
  let w,h;
  return progress => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setSize(w,h,false);
    }
    const ease = (a,b) => T.MathUtils.smoothstep(progress,a,b);
    for (const [key,[a,b]] of Object.entries(sequence)) {
      model.userData.parts[key].position.fromArray(travel[key]).multiplyScalar(scale*ease(a,b));
    }
    const spread = ease(0,2);
    const height = Math.max(3.43+ease(1.6,3)*1.02, (2.96+2.35*ease(0,1)+1.65*ease(1,2))*h/w);
    camera.top = height/2;
    camera.bottom = -camera.top;
    camera.right = camera.top*w/h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const cx = -.96*ease(0,1)+.9*ease(1,2);
    const cy = 1.36+.32*ease(1.65,2.7);
    camera.position.set(cx+5-2.6*spread,cy+2.55,9);
    camera.lookAt(cx,cy,0);
    renderer.render(scene,camera);
    still.hidden = true;
  };
}
if (canvas.getContext('webgl2',{alpha:true,antialias:true})) {
  try { draw = setup(); } catch { still.hidden = false; }
}
canvas.addEventListener('webglcontextlost', () => {
  draw = null;
  still.src = 'assets/product/step-'+Math.max(0,current)+'.webp';
  still.hidden = false;
});
let current = -1;
let queued = false;
function update() {
  queued = false;
  const rect = track.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) return;
  const fraction = T.MathUtils.clamp(-rect.top / Math.max(1,rect.height-stage.offsetHeight),0,1);
  const progress = Math.min(4,fraction*4.25);
  const index = Math.round(progress);
  if (current !== index) {
    current = index;
    const [label,first,second,description] = captions[index];
    stage.querySelector('.assembly-number').textContent = '0'+(index+1)+' / 05   ·   '+label;
    stage.querySelector('h1').replaceChildren(first,document.createElement('br'),second);
    stage.querySelector('.assembly-text').textContent = description;
    steps.forEach((button,i) => i===index ? button.setAttribute('aria-current','step') : button.removeAttribute('aria-current'));
    if (!draw) still.src = 'assets/product/step-'+index+'.webp';
    still.alt = canvas.ariaLabel = label+' – '+description;
  }
  stage.style.setProperty('--progress', progress*25+'%');
  draw?.(reduced.matches ? index : progress);
}
function schedule() {
  if (!queued) requestAnimationFrame(update);
  queued = true;
}
steps.forEach((button,i) => button.addEventListener('click', () => {
  const top = scrollY+track.getBoundingClientRect().top+(track.offsetHeight-stage.offsetHeight)*i/4.25;
  scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
}));
addEventListener('scroll',schedule,{passive:true});
new ResizeObserver(schedule).observe(stage);
reduced.addEventListener('change',schedule);
update();
