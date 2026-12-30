import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {SOUND_CUES,interactionCue,decisionCue,decisionKey,manaCue} from '../public/sound-cues.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));

test('every public sound has a packaged MP3, restrained interaction gain, and hover variation',()=>{
 for(const cue of Object.values(SOUND_CUES)){
  assert.ok(cue.gain>0&&cue.gain<=1&&cue.interval>0);
  for(const name of cue.files){
   const f=new URL('../public/assets/sfx/'+name+'.mp3',import.meta.url);
   assert.ok(existsSync(f),name);const bytes=readFileSync(f);assert.ok(bytes.length>200);
   assert.ok(bytes.subarray(0,3).toString()==='ID3'||bytes[0]===255&&(bytes[1]&224)===224,name);
  }
 }
 assert.equal(SOUND_CUES.cardHover.files.length,3);assert.ok(SOUND_CUES.hover.gain<SOUND_CUES.click.gain);assert.ok(SOUND_CUES.confirm.gain>SOUND_CUES.click.gain);assert.ok(SOUND_CUES.hit.priority>SOUND_CUES.hover.priority);
});
test('action classification distinguishes ritual confirmation, navigation, selection, cancel, and native controls',()=>{
 assert.equal(interactionCue({ritual:true}),'confirm');
 assert.equal(interactionCue({id:'commitGuard'}),'confirm');
 assert.equal(interactionCue({id:'cancelIntent',ritual:true}),'cancel');
 assert.equal(interactionCue({nav:true,primary:true}),'nav');
 assert.equal(interactionCue({card:true}),'select');
 assert.equal(interactionCue({action:true}),'select');
 assert.equal(interactionCue({pile:true}),'pickup');
 assert.equal(interactionCue({dest:true}),'place');
 assert.equal(interactionCue({disabled:true,ritual:true}),null);
 for(const kind of ['range','text','file','select','native-audio'])assert.equal(interactionCue({kind}),null);
 assert.equal(interactionCue({id:'fxSound'}),null);
});
test('guard and BLITZ alerts only cue the seat with priority, once per decision state',()=>{
 const room={code:'TEST',version:4,turn:2,players:[{side:'A',id:'a'},{side:'B',id:'b'}],controlledSeat:'B',decisionSeat:'B',legal:{actions:['guard']},pendingAttack:{iid:'123'}};
 let prior={code:'TEST',version:3,seat:'A',decisionKey:null};
 let alert=decisionCue(room,prior);assert.equal(alert.type,'guardRequest');assert.equal(alert.key,decisionKey(room));
 assert.equal(decisionCue(room,{...prior,version:4,decisionKey:alert.key}),null);
 assert.equal(decisionCue({...room,version:5},{...prior,version:4,decisionKey:alert.key}),null);
 assert.equal(decisionCue({...room,controlledSeat:'A'},prior),null);
 const response={...room,version:5,legal:{actions:['pass'],abilities:[{}]},response:{count:0}};
 assert.equal(decisionCue(response,{...prior,version:4,decisionKey:alert.key}).type,'priority');
 assert.equal(decisionCue({...response,legal:{actions:['pass'],abilities:[]} },prior),null);
 assert.equal(manaCue({kind:'mana',amount:3},1),'charge');assert.equal(manaCue({kind:'mana',amount:1},3),'spend');
});

test('audio engine and delegated interaction events: unlock, one click, hand variants, mute, drag, disabled controls and recovery',async()=>{
 const events=new Map(),storage=new Map(),starts=[],stops=[],contexts=[];
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
 globalThis.document={documentElement:{dataset:{}},hidden:false,querySelector:()=>null,addEventListener:(type,fn)=>{if(!events.has(type))events.set(type,[]);events.get(type).push(fn)}};
 globalThis.window={innerWidth:1000,addEventListener(){}};
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>url});
 class FakeAudioContext{
  constructor(){this.state='suspended';this.currentTime=0;this.destination={};this.sampleRate=44100;contexts.push(this)}
  resume(){this.state='running';return Promise.resolve()}
  decodeAudioData(tag){return Promise.resolve({tag})}
  createGain(){return {gain:{value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}},connect(){},disconnect(){}}}
  createStereoPanner(){return {pan:{value:0},connect(){},disconnect(){}}}
  createBufferSource(){let s={playbackRate:{value:1},connect(){},disconnect(){},start(){starts.push(s.buffer.tag)},stop(){stops.push(s.buffer.tag);s.onended?.()}};return s}
 }
 globalThis.AudioContext=FakeAudioContext;
 const audio=await import('../public/audio-engine.js?v=113');
 const {installInteractionAudio}=await import('../public/interaction-audio.js?v=113');installInteractionAudio();
 // Minimal event surface: enough to exercise real delegated callback routing (not a renderer).
 class El{
  constructor(tags=[],parent=null,meta={}){this.nodeType=1;this.tags=tags;this.parentElement=parent;this.id=meta.id||'';this.dataset=meta.dataset||{};this.tagName='DIV';this.textContent=meta.name||'';this.classList={contains:c=>tags.includes('.'+c)}}
  matches(s){return s.split(',').some(t=>this.tags.includes(t.trim()))}
  closest(s){return this.matches(s)?this:this.parentElement?.closest(s)||null}
  hasAttribute(a){return this.tags.includes('['+a+']')}
  getAttribute(){return null}
 }
 const emit=(type,target,extra={})=>{for(const fn of events.get(type)||[])fn({target,button:0,buttons:0,clientX:500,pointerType:'mouse',...extra})};
 const card1=new El(['[data-piece]'],null,{dataset:{piece:'a'}}),preview=new El(['.card-art[data-preview]'],card1,{dataset:{preview:'same'}}),child=new El([],preview),card2=new El(['[data-piece]'],null,{dataset:{piece:'b'}});
 const ritual=new El(['button','.ritual-action'],card1,{id:'commitGuard'}),ritualChild=new El([],ritual);
 assert.equal(audio.playSound('cardHover'),false);assert.equal(starts.length,0);
 emit('pointerdown',ritualChild);await wait(5);
 emit('click',ritualChild);await wait(5);assert.equal(starts.filter(s=>s.includes('paper-confirm.mp3')).length,1);assert.equal(starts.filter(s=>s.includes('paper-select.mp3')).length,0);
 emit('pointerover',child);await wait(85);emit('pointerover',new El([],preview),{relatedTarget:child});assert.equal(starts.filter(s=>s.includes('paper-hover')).length,1);
 emit('pointerover',card2,{relatedTarget:card1});assert.equal(starts.filter(s=>s.includes('paper-hover')).length,2);assert.notEqual(starts.at(-1),starts.at(-2));
 const disabled=new El(['button',':disabled']);emit('click',disabled);assert.ok(!starts.some(s=>s.includes('paper-menu-click')));
 emit('dragstart',card1);assert.ok(starts.some(s=>s.includes('paper-pickup')));emit('drop',new El(['[data-slot]']));assert.ok(starts.some(s=>s.includes('paper-place')));emit('dragend',card1);
 audio.setSoundSettings({master:.5,sfx:.4});assert.equal(storage.get('hx-master'),'0.5');assert.equal(audio.soundSettings().sfx,.4);
 const count=starts.length;audio.setSoundSettings({muted:true});assert.equal(audio.playSound('confirm'),false);assert.equal(starts.length,count);assert.ok(stops.length>0);
 audio.setSoundSettings({muted:false});contexts[0].state='suspended';emit('pointerdown',card1);await wait(5);assert.equal(contexts[0].state,'running');await wait(100);audio.playSound('select');assert.ok(starts.some(s=>s.includes('paper-select')));assert.equal(contexts.length,1);
 document.hidden=true;assert.equal(audio.playSound('hit'),false);
});

test('interface uses the new paper assets and the unloaded audio fallback has no low-frequency thud',async()=>{
 for(const cue of ['hover','cardHover','click','select','confirm','cancel','nav','toggle','pickup','place','shuffle','ready','charge','spend','priority','guardRequest','error','success','sacrifice','card','draw','maneuver','departure','counter']){
  assert.ok(SOUND_CUES[cue].files.every(file=>file.startsWith('paper-')),cue);
 }
 const {paperFallbackWaveform}=await import('../public/audio-engine.js?v=113');
 const x=paperFallbackWaveform(44100);
 assert.ok(x.length>3000&&x.length<5000);
 assert.ok(x.every(Number.isFinite));
 // A 320Hz sine dominated the previous fallback. Compare that band against
 // the broad high-frequency friction of the new noise-only fallback.
 const energy=(hz)=>{let a=0,b=0;for(let i=0;i<x.length;i++){a+=x[i]*Math.cos(2*Math.PI*hz*i/44100);b+=x[i]*Math.sin(2*Math.PI*hz*i/44100)}return a*a+b*b};
 const low=[180,220,260,300,320,350,400,500].reduce((n,f)=>n+energy(f),0)/8;
 const hi=[1800,2200,2700,3200,4000,4700,5500,6500].reduce((n,f)=>n+energy(f),0)/8;
 assert.ok(hi>low*2,{low,hi});
});
