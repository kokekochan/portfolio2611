// A single lazy renderer follows the active viewport. Fallback UI has no WebGL dependency.
import { read, all, one, reduced } from './shared.js';
import { config } from './config.js';

const api=new URLSearchParams(location.search).get('gpu');
const economy=navigator.connection?.saveData || /(^|-)2g/.test(navigator.connection?.effectiveType||'');
const {phone,longPhoneSide}=config.gpu;
export function rig(edition) {
  const tier=economy||innerWidth<=phone||Math.max(screen.width,screen.height)<=longPhoneSide?1:2;
  let metadata,engine,loading,active=false,failed=false,owner;
  const callbacks=new Set();
  const data=()=>metadata??=read('models/unit.json');
  const notify=()=>{
    for(const button of all('#renderer,.load-gpu')) {
      if(failed)button.textContent='Ansichten ohne 3D';
      else button.textContent=loading?'3D lädt …':active?'3D schließen':'3D aktivieren';
      button.disabled=!!loading||failed;
      button.setAttribute('aria-pressed',String(active));
    }
    one('#render-info').textContent=failed?'Die 3D-Ansicht ist hier nicht verfügbar. Alle Schritte sind als Einzelansichten zugänglich.':
      active?'3D aktiv · '+engine.canvas.dataset.backend:'Einzelansichten';
    for (const f of callbacks)f();
  };
  function hide() {
    owner?.classList.remove('live');
    owner=null;
  }
  function lost() {
    hide();
    failed=true;
    active=false;
    loading=null;
    notify();
  }
  async function enable() {
    if(failed||active||loading)return loading;
    if(engine){active=true;notify();return}
    if(api==='off'||(typeof WebGL2RenderingContext==='undefined'&&!navigator.gpu))return lost();
    // Test the actual context before downloading the engine on WebGL-only devices.
    // Reuse it for every view, including the cutaway.
    let gl;
    if(!navigator.gpu||api==='gl'){
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true,stencil:true});
      if(!context)return lost();
      gl={canvas,context};
    }
    loading=Promise.all([import('./renderer.js'),data()])
      .then(([{createRenderer},meta])=>createRenderer(meta,tier,gl,edition,lost))
      .then(result=>{
        engine=result;
        active=true;
        loading=null;
        notify();
      }).catch(()=>lost());
    notify();
    return loading;
  }
  function toggle() {
    if(active){hide();active=false;notify()}
    else enable();
  }
  function show(slot,frame) {
    if(!active||document.hidden||(!slot.closest('dialog')&&one('dialog[open]')))return false;
    if(slot!==owner)hide();
    owner=slot;
    try{return engine.render(slot,frame)}
    catch {lost();return false}
  }
  async function auto() {
    if(active||loading||failed||api==='off')return;
    if(api==='gl'||api==='webgpu')return enable();
    if(economy||reduced()||edition==='B')return;
    // A real adapter is a hint, not a requirement. Leave software GL for explicit use.
    try {
      const adapter=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'});
      if(!adapter||adapter.info?.isFallbackAdapter||/swiftshader|llvmpipe|software/i.test(adapter.info?.description||''))return;
      if(!document.hidden)await enable();
    } catch { /* The same HTML and stills remain usable without adapter enumeration. */ }
  }
  for(const btn of all('#renderer,.load-gpu'))btn.onclick=toggle;
  return {data,auto,enable,show,toggle,tier,onChange:fn=>callbacks.add(fn),
    get active(){return active},get failed(){return failed},get loading(){return !!loading},
    release:slot=>{if(owner===slot)hide()}};
}
