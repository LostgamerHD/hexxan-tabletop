import {SOUND_CUES} from './sound-cues.js?v=113';
// A single shared SFX bus per page. Master changes/mute affect already-playing voices.
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
function read(key,fallback){try{let v=localStorage.getItem(key);return v===null?fallback:clamp(v)}catch{return fallback}}
function isMuted(){try{return localStorage.getItem('hx-sound')==='off'}catch{return false}}
let settings={master:read('hx-master',read('hx-volume',.75)),sfx:read('hx-sfx',.8),muted:isMuted()};
const buffers=new Map(),loads=new Map(),last=new Map(),variants=new Map(),voices=new Set();
let context=null,bus=null,unlocking=null,prewarmed=false,lastHover=-Infinity,generation=0;
const clock=()=>typeof performance!=='undefined'?performance.now():Date.now();
export function soundSettings(){return {...settings}}
export function setSoundSettings(next){
 settings={master:next.master===undefined?settings.master:clamp(next.master),sfx:next.sfx===undefined?settings.sfx:clamp(next.sfx),muted:next.muted===undefined?settings.muted:!!next.muted};
 try{if(next.master!==undefined)localStorage.setItem('hx-master',String(settings.master));if(next.sfx!==undefined)localStorage.setItem('hx-sfx',String(settings.sfx));if(next.muted!==undefined)localStorage.setItem('hx-sound',settings.muted?'off':'on')}catch{}
 if(bus&&context){bus.gain.cancelScheduledValues(context.currentTime);bus.gain.setTargetAtTime(settings.muted?0:settings.master*settings.sfx,context.currentTime,.015)}
 if(settings.muted||!settings.master||!settings.sfx){generation++;for(let v of [...voices])stop(v);last.clear();lastHover=-Infinity}
 return soundSettings();
}
function load(file){
 if(buffers.has(file))return Promise.resolve(buffers.get(file));if(loads.has(file))return loads.get(file);
 let p=fetch('/assets/sfx/'+file+'.mp3',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)).then(b=>{buffers.set(file,b);return b}).catch(()=>{loads.delete(file);return null});
 loads.set(file,p);return p;
}
// A short, dry friction sound for uncached/failed samples. No pitched oscillator,
// bass transient or resonant filter: the first click must sound like paper too.
export function paperFallbackWaveform(sampleRate){
 const x=new Float32Array(Math.floor(sampleRate*.095));
 let seed=139,low=0,high=0;
 const hp=1-Math.exp(-2*Math.PI*1800/sampleRate),lp=1-Math.exp(-2*Math.PI*7600/sampleRate);
 for(let i=0;i<x.length;i++){
  seed=(seed*16807)%2147483647;
  const white=seed/2147483647*2-1;
  low+=hp*(white-low);high+=lp*(white-low-high);
  const t=i/sampleRate;
  const brush=Math.min(1,t/.005)*Math.exp(-t/.031);
  const fiber=Math.exp(-(((t-.027)/.006)**2))*.24;
  x[i]=high*(brush*.7+fiber)*Math.min(1,(x.length-i)/(sampleRate*.008));
 }
 return x;
}
function fallback(){
 if(!context)return null;
 const x=paperFallbackWaveform(context.sampleRate);
 const b=context.createBuffer(1,x.length,context.sampleRate);b.getChannelData(0).set(x);return b;
}
export function unlockSound(force=false){
 if(settings.muted)return Promise.resolve(false);
 if(context?.state==='running')return Promise.resolve(true);
 if(unlocking){if(force&&context?.state==='suspended')context.resume().catch(()=>{});return unlocking}
 const attempt=(async()=>{try{
  if(!context){const Ctor=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Ctor)return false;context=new Ctor();bus=context.createGain();bus.gain.value=settings.master*settings.sfx;if(context.createDynamicsCompressor){const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.13;bus.connect(limiter);limiter.connect(context.destination)}else bus.connect(context.destination)}
  if(context.state!=='running')await context.resume();
  if(context.state!=='running')return false;
  if(!prewarmed){prewarmed=true;for(const name of new Set(Object.values(SOUND_CUES).flatMap(c=>c.files)))load(name)}
  return true;
 }catch{return false}})();
 unlocking=attempt;attempt.finally(()=>{if(unlocking===attempt)unlocking=null});
 return unlocking;
}
function stop(v){try{v.src.stop()}catch{}voices.delete(v)}
function start(buffer,cue,kind,options){
 if(!buffer||!context||context.state!=='running'||settings.muted||settings.master*settings.sfx===0||globalThis.document?.hidden)return;
 // Keep loud combat and alerts intact; rapid hover cannot steal important voices.
 if(voices.size>=9){let old=[...voices].filter(v=>v.priority<=cue.priority).sort((a,b)=>a.priority-b.priority||a.at-b.at)[0];if(!old)return;stop(old)}
 try{
  let src=context.createBufferSource(),gain=context.createGain();src.buffer=buffer;gain.gain.value=cue.gain*(options.gain??1);
  if(cue.priority<=1)src.playbackRate.value=.965+Math.random()*.07;
  src.connect(gain);let pan=null;if(typeof options.pan==='number'&&context.createStereoPanner){pan=context.createStereoPanner();pan.pan.value=Math.max(-.55,Math.min(.55,options.pan));gain.connect(pan);pan.connect(bus)}else gain.connect(bus);
  let v={src,priority:cue.priority,at:clock()};voices.add(v);src.onended=()=>{voices.delete(v);try{src.disconnect();gain.disconnect();pan?.disconnect()}catch{}};src.start();
 }catch{}
}
export function playSound(kind,options={}){
 const cue=SOUND_CUES[kind];if(!cue||settings.muted||settings.master*settings.sfx===0||globalThis.document?.hidden)return false;
 const now=clock();
 if(now-(last.get(kind)??-Infinity)<cue.interval||cue.priority===0&&now-lastHover<66)return false;
 // Hover cannot unlock autoplay or become a backlog while loading.
 if(!context||cue.priority===0&&context.state!=='running')return false;
 if(cue.priority===0)lastHover=now;last.set(kind,now);
 let i=variants.get(kind)||0;variants.set(kind,(i+1)%cue.files.length);
 let file=cue.files[i%cue.files.length],token=generation;
 if(context?.state==='running'&&buffers.has(file)){start(buffers.get(file),cue,kind,options);return true}
 const maxAge=cue.priority===0?90:cue.priority===1?260:cue.priority===2?750:1700;
 // An actual click/keyboard gesture may unlock and queue the first click once.
 if(cue.priority===0){load(file);return false}
 unlockSound().then(ok=>{if(!ok||token!==generation)return;let timeout;const sample=Promise.race([load(file),new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),cue.priority===1?115:cue.priority===2?220:350)})]);return sample.then(b=>{clearTimeout(timeout);if(token===generation&&clock()-now<maxAge)start(b||fallback(),cue,kind,options)})}).catch(()=>{});
 return true;
}
export function cancelPendingSounds(){generation++}
// The browser may suspend its audio context on losing focus; recover on the next real gesture.
export function installAudioUnlock(){
 if(typeof document==='undefined'||document.documentElement.dataset.hxAudioUnlock)return;
 document.documentElement.dataset.hxAudioUnlock='true';
 for(let event of ['pointerdown','keydown','click'])document.addEventListener(event,()=>unlockSound(true),{capture:true,passive:true});
}

if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(['hx-master','hx-sfx','hx-sound'].includes(e.key))setSoundSettings({master:read('hx-master',.75),sfx:read('hx-sfx',.8),muted:isMuted()})});
