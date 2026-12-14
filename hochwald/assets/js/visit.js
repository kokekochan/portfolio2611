import './navigation.js';
import { pageData } from './shared.js';
import { front } from './front.js';
import { install } from './home.js';
import { rig } from './rig.js';
import { disassemble } from './story.js';
import { inspect } from './inspect.js';

const page=pageData();
const viewer=rig(page.edition);
front(page);
const selection=disassemble(page,viewer);
inspect(page,viewer,selection);
install(page);
import { observe } from './shared.js';
const preloadCycle=observe(document.getElementById('funktion'),value=>{
  if(!value)return;
  preloadCycle.disconnect();
  import('./cycle.js').then(({cycle})=>cycle(page,viewer));
},'700px');
