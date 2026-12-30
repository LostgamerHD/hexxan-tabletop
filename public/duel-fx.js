import {portDestinations,direction} from './battle.js?v=110';
import {startDuelMusic,stopDuelMusic,setMusicMix,musicLevel,refreshMusicStatus,volumePreference} from './music.js?v=110';
// Client-only visuals, synchronized by bounded server cue IDs. Never changes game state.
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('hx-motion')==='off';
let soundOn=localStorage.getItem('hx-sound')!=='off',master=volumePreference('hx-master',volumePreference('hx-volume',.75)),sfx=volumePreference('hx-sfx',.8);
let pendingCue=null,unlocked=false;
const mix=()=>soundOn?master*sfx:0;
let audioContext=null,buffers=new Map(),loads=new Map();
const files={summon:'summon',link:'link',attack:'attack',hit:'impact',guard:'link',fracture:'fracture',incarnate:'incarnation-rise',phase:'phase-slide',breach:'breach-alarm',sealed:'sealed-roar',card:'card',draw:'card',effect:'summon',buff:'link',debuff:'fracture',rank:'incarnate',maneuver:'card',departure:'card',defeat:'fracture'};
async function unlock(){if(!soundOn)return;try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();unlocked=true;if(audioContext.state==='suspended')await audioContext.resume();for(let key of new Set(Object.values(files)))load(key);if(pendingCue&&audioContext.state==='running'){let cue=pendingCue;pendingCue=null;playSound(cue)}}catch{}}
function load(key){if(buffers.has(key))return Promise.resolve(buffers.get(key));if(loads.has(key))return loads.get(key);let p=fetch('/assets/sfx/'+key+'.mp3').then(r=>{if(!r.ok)throw Error('Sound unavailable');return r.arrayBuffer()}).then(b=>audioContext.decodeAudioData(b)).then(b=>{buffers.set(key,b);return b}).catch(()=>null);loads.set(key,p);return p}
document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
// Distinctive procedural fallback is deliberately generated locally: no extra network assets.
// Short, restrained cues remain audible even when a bundled sample is missing.
const tones={card:[330,490,.075,'triangle'],draw:[420,660,.11,'sine'],summon:[140,360,.32,'sawtooth'],link:[440,880,.22,'sine'],attack:[190,75,.22,'sawtooth'],hit:[95,45,.28,'triangle'],guard:[240,160,.23,'triangle'],fracture:[310,55,.42,'sawtooth'],incarnate:[110,520,.58,'sawtooth'],effect:[580,780,.23,'sine'],buff:[460,760,.18,'sine'],debuff:[480,210,.23,'triangle'],rank:[270,620,.42,'sine'],maneuver:[350,230,.12,'triangle'],departure:[320,140,.18,'sine'],defeat:[170,40,.55,'triangle'],counter:[780,190,.33,'square'],priority:[650,850,.09,'sine'],phase:[260,520,.2,'sine']};
function synth(kind){if(!audioContext||audioContext.state!=='running'||mix()<=0)return;const [from,to,duration,wave]=tones[kind]||tones.effect;try{const now=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain(),filter=audioContext.createBiquadFilter();osc.type=wave;osc.frequency.setValueAtTime(from,now);osc.frequency.exponentialRampToValueAtTime(Math.max(30,to),now+duration);filter.type='lowpass';filter.frequency.value=wave==='sawtooth'?1600:2900;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,mix()*.20),now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+duration+.02)}catch{}}
export function playSound(kind){
 if(!soundOn||mix()<=0)return;
 if(!audioContext||audioContext.state!=='running'){if(kind==='phase'||kind==='breach'||kind==='incarnate')pendingCue=kind;if(unlocked)unlock();return}
 let key=files[kind];if(!key){synth(kind);return}
 const play=b=>{if(!b||!soundOn||audioContext?.state!=='running')return;try{let src=audioContext.createBufferSource(),gain=audioContext.createGain();src.buffer=b;gain.gain.value=mix()*(kind==='phase'||kind==='breach'||kind==='sealed'||kind==='incarnate' ? .95 : .65);src.connect(gain);gain.connect(audioContext.destination);src.start()}catch{}};
 let b=buffers.get(key);if(b){play(b);return}load(key).then(b=>b?play(b):synth(kind))
}
export function audioControls(){return '<div class="fx-controls"><button id="fxSound" class="compact" aria-pressed="'+soundOn+'">Sound '+(soundOn?'on':'off')+'</button><label class="fx-volume">Master <input id="fxMaster" type="range" min="0" max="1" step=".01" value="'+master+'"></label><label class="fx-volume">Sound effects <input id="fxSfx" type="range" min="0" max="1" step=".01" value="'+sfx+'"></label><label class="fx-volume">Music <input id="fxMusic" type="range" min="0" max="1" step=".01" value="'+musicLevel()+'"></label><small id="musicStatus" role="status"></small><button id="fxMotion" class="compact" aria-pressed="'+!reduce()+'">Motion '+(reduce()?'reduced':'full')+'</button></div>'}
export function bindAudioControls(){let sound=$('#fxSound'),motion=$('#fxMotion');
 if(sound)sound.onclick=()=>{soundOn=!soundOn;localStorage.setItem('hx-sound',soundOn?'on':'off');sound.textContent='Sound '+(soundOn?'on':'off');sound.setAttribute('aria-pressed',String(soundOn));setMusicMix({muted:!soundOn});if(soundOn)unlock().then(()=>playSound('card'))};
 for(let [id,key,change] of [['fxMaster','hx-master',v=>{master=v;setMusicMix({master:v})}],['fxSfx','hx-sfx',v=>sfx=v],['fxMusic','hx-music',v=>setMusicMix({music:v})]]){let input=$('#'+id);if(input)input.oninput=()=>{let value=+input.value;localStorage.setItem(key,String(value));change(value)}}
 if(motion&&matchMedia('(prefers-reduced-motion: reduce)').matches){motion.disabled=true;motion.title='Reduced motion is enabled in your device preferences'}if(motion)motion.onclick=()=>{localStorage.setItem('hx-motion',localStorage.getItem('hx-motion')==='off'?'on':'off');motion.textContent='Motion '+(reduce()?'reduced':'full');motion.setAttribute('aria-pressed',String(!reduce()));document.documentElement.classList.toggle('hx-reduced',reduce())};document.documentElement.classList.toggle('hx-reduced',reduce());refreshMusicStatus()
}
let activeGuards=[],snapshot=null,currentLinks=[],frame=0,queue=[],playing=false,epoch=0,redrawTimeout=0;
const center=el=>{if(!el)return null;let r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
const find=(key,value)=>all('[data-'+key+']').find(el=>el.dataset[key]===value);
const piece=id=>all('.piece[data-piece]').find(el=>el.dataset.piece===id);
const slot=id=>find('slot',id);
const soul=id=>find('soul',id);
const elemFor=(id,sl)=>piece(id)||slot(sl);
const targetFor=e=>e.target==='soul'?soul(e.targetOwner):elemFor(e.target,e.targetSlot);
function overlay(){let root=$('#duelFx');if(root)return root;root=document.createElement('div');root.id='duelFx';root.setAttribute('aria-hidden','true');document.body.append(root);return root}
function node(className,point,root=overlay()){let el=document.createElement('div');el.className=className;el.style.left=point.x+'px';el.style.top=point.y+'px';root.append(el);return el}
function animation(el,keyframes,options){if(reduce()){el.remove();return Promise.resolve()}let a=el.animate(keyframes,options);return a.finished.catch(()=>{}).finally(()=>el.remove())}
function rectLine(a,b,cls,root){if(!a||!b)return null;let dx=b.x-a.x,dy=b.y-a.y,e=node(cls,a,root);e.style.width=Math.hypot(dx,dy)+'px';e.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';return e}
function pulse(point,kind,text=''){if(!point)return;let el=node('fx-pulse fx-'+kind,point);el.innerHTML='<i></i><i></i><i></i>';if(text){let n=document.createElement('span');n.className='fx-caption';n.textContent=text;el.append(n)}if(reduce()){el.classList.add('still');setTimeout(()=>el.remove(),400);return}setTimeout(()=>el.remove(),1100)}
function slash(point,kind){if(!point)return;let el=node('fx-slash '+kind,point);setTimeout(()=>el.remove(),570)}
function burst(point){if(!point||reduce())return;for(let i=0;i<8;i++){let p=node('fx-shard',point),a=(i/8)*Math.PI*2;p.style.setProperty('--dx',Math.cos(a)*80+'px');p.style.setProperty('--dy',Math.sin(a)*58+'px');p.style.setProperty('--spin',i*67+'deg');setTimeout(()=>p.remove(),750)}}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let hovered=null;
const vectors={'↖':[-1,-1],'↑':[0,-1],'↗':[1,-1],'←':[-1,0],'→':[1,0],'↙':[-1,1],'↓':[0,1],'↘':[1,1]};
function drawLinks(){
 const prior=$('#hxHoverLinks');if(!hovered){prior?.remove();return}
 const {room,id}=hovered,owner=room.players.find(p=>p.cards.some(c=>c.iid===id)),card=owner?.cards.find(c=>c.iid===id);
 if(!card||card.zone!=='field'||card.faceDown||!piece(id)){prior?.remove();return}
 let def=room.catalog.find(d=>d.id===card.cid),ports=(card.form==='warlord'?def?.warlord:def?.front)?.ports||[];
 let root=prior;if(!root){root=document.createElement('div');root.id='hxHoverLinks';root.setAttribute('aria-hidden','true');document.body.append(root)}root.replaceChildren();
 const enemy=owner.side!==room.controlledSeat,from=center(slot(card.slot)),fieldCards=owner.cards.filter(c=>c.zone==='field'&&!c.faceDown);
 if(!from)return;
 function stream(a,b,active){let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<2)return;let ux=dx/len,uy=dy/len,inset=Math.min(len*.27,Math.min(a.w||42,a.h||42)*.36),end=Math.min(len*.12,9);let line=rectLine({x:a.x+ux*inset,y:a.y+uy*inset},{x:b.x-ux*end,y:b.y-uy*end},'hx-energy-stream'+(enemy?' enemy':'')+(active?' connected':''),root);if(line){line.append(document.createElement('i'),document.createElement('b'));}}
 for(const {port,slot:dest} of portDestinations(card,owner.side,ports)){
  const target=dest&&center(slot(dest)),v=vectors[port],sign=enemy?-1:1,span=Math.max(30,Math.min(70,from.w*.7));
  stream(from,target||{x:from.x+v[0]*span*sign,y:from.y+v[1]*span*sign},!!fieldCards.find(c=>c.slot===dest));
 }
 // A neighbor may point toward this unit even if it has no reciprocal port.
 for(const c of fieldCards){if(c===card)continue;let d=room.catalog.find(x=>x.id===c.cid),p=(c.form==='warlord'?d?.warlord:d?.front)?.ports||[],dir=direction(c.slot,card.slot,owner.side);
 if(dir&&p.includes(dir)&&!ports.includes(direction(card.slot,c.slot,owner.side))){let a=center(slot(c.slot));if(a)stream(a,from,true)}}
}
export function showHoverLinks(room,id){hovered={room,id};drawLinks()}
export function clearHoverLinks(){hovered=null;$('#hxHoverLinks')?.remove()}
function scheduleLinks(){if(!hovered)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(drawLinks);clearTimeout(redrawTimeout);redrawTimeout=setTimeout(drawLinks,390)}
window.addEventListener('resize',scheduleLinks);window.addEventListener('scroll',scheduleLinks,{passive:true});
export function bindLinkControl(){/* Links are intentionally visible only on field hover. */}
async function slide(source,target,slotId){let a=center(source||slot(slotId)),b=center(target);if(!a||!b||reduce())return;let content=source?.querySelector('.sprite'),body=source?.querySelector('.piece-face');if(!body)return;let e=node('fx-flying-card',a);e.style.width=a.w+'px';e.style.height=a.h+'px';let copy=(content&&getComputedStyle(content).display!=='none'?content:body).cloneNode(true);copy.removeAttribute('style');copy.removeAttribute('draggable');e.append(copy);let dx=b.x-a.x,dy=b.y-a.y;await animation(e,[{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:0},{transform:'translate(calc(-50% + '+(-dx*.06)+'px),calc(-50% + '+(-dy*.06)+'px)) scale(1.05)',offset:.18},{transform:'translate(calc(-50% + '+(dx*.79)+'px),calc(-50% + '+(dy*.79)+'px)) scale(.95)',opacity:1,offset:.55},{transform:'translate(-50%,-50%) scale(1)',opacity:0,offset:1}],{duration:540,easing:'ease-in-out'})}
async function play(e){let at=center(elemFor(e.iid,e.slot));switch(e.kind){
 case 'draw':{playSound('draw');let hand=$('.player-fan'),dest=center(hand),from={x:innerWidth/2,y:innerHeight/2};if(dest&&!reduce()){let card=node('fx-drawn-card',from);card.innerHTML='<span>DRAW</span>';await animation(card,[{transform:'translate(-50%,-50%) scale(1.3)',opacity:0},{transform:'translate(-50%,-50%) scale(1.45)',opacity:1,offset:.24},{transform:`translate(calc(-50% + ${dest.x-from.x}px),calc(-50% + ${dest.y-from.y}px)) scale(.35)`,opacity:.25}],{duration:790,easing:'ease-in-out'})}else await delay(120);break}
 case 'rank':{playSound('rank');let commander=$('.hud-own .commander-portrait');pulse(center(commander),'summon','RANK '+e.rank);await delay(400);break}
 case 'effect':{playSound(/counter|negat|silenc|deny/i.test(e.name||'')?'counter':'effect');let src=piece(e.iid),art=src?.querySelector('img');let pop=document.createElement('div');pop.className='fx-effect-banner';let pic=document.createElement('div');if(art)pic.append(art.cloneNode());else if(e.art){let img=document.createElement('img');img.src=e.art.startsWith('/')?e.art:'/assets/'+e.art.replace(/^assets\//,'');img.alt='Activated card artwork';pic.append(img)}let words=document.createElement('div');let name=document.createElement('strong');name.textContent=e.name||'ABILITY ACTIVATED';let txt=document.createElement('p');txt.textContent=e.text||'Effect activated';words.append(name,txt);pop.append(pic,words);overlay().append(pop);await delay(reduce()?220:1050);pop.remove();break}
 case 'buff':case 'debuff':{let positive=e.kind==='buff';playSound(e.kind);let pos=center(elemFor(e.iid,e.slot));if(pos){let v=node('fx-stat-change '+(positive?'up':'down'),pos);v.textContent=(positive?'▲ +':'▼ −')+Math.abs(e.amount||0);setTimeout(()=>v.remove(),1100)}await delay(260);break}
 case 'blockCard':{let pos=e.handOnly?center(soul(e.owner)):center(slot(e.slot)||$('.arena-mat [data-slot^="X-"]'));if(e.handOnly&&pos){pos={...pos,x:pos.x+(pos.x<innerWidth/2?1:-1)*80,y:pos.y+((e.guardIndex||0)-.5)*75}}if(pos){let blocker=node('fx-breach-guard',pos);if(e.art&&typeof e.art==='string'){let img=document.createElement('img');img.src=e.art.startsWith('/')?e.art:'/assets/'+e.art.replace(/^assets\//,'');img.alt='Guard card';blocker.append(img)}let value=document.createElement('span');value.textContent='GUARD '+(e.guard||0);blocker.append(value);activeGuards.push(blocker);pulse(pos,'guard','BLOCK +'+(e.guard||0))}playSound('guard');await delay(420);break}
 case 'guardSacrifice':{if(activeGuards.length){for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}}pulse(center(slot(e.slot)),'fracture','GUARD SACRIFICE');await delay(160);break}
 case 'linkSacrifice':{pulse(center(slot(e.slot)),'fracture','LINK SACRIFICE');playSound('fracture');await delay(300);break}
 case 'summon':pulse(at,'summon','SUMMON');if(!e.sealed)playSound('summon');await delay(460);break;
 case 'breach':{playSound('breach');setTimeout(()=>{if($('.duel'))playSound('sealed')},420);let mask=document.createElement('div');mask.className='fx-interdimensional-breach';let title=document.createElement('strong');title.textContent='INTERDIMENSION BREACH!!!';let subtitle=document.createElement('span');subtitle.textContent=e.name||'SEALED RITUAL';mask.append(title,subtitle);if(e.art){let img=document.createElement('img');img.src=e.art.startsWith('/')?e.art:'/assets/'+e.art.replace(/^assets\//,'');img.alt='Sealed card';mask.append(img)}overlay().append(mask);pulse(center($('.arena-pile[data-pile="sealed"]')),'summon','SEAL BROKEN');await delay(reduce()?400:1450);mask.remove();break}
 case 'incarnate':{playSound('incarnate');let mask=document.createElement('div');mask.className='fx-manga-incarnation';let img=piece(e.iid)?.querySelector('.sprite,.render,.card-fg');if(img)mask.append(img.cloneNode(true));let title=document.createElement('strong');title.textContent='INCARNATED WARLORD';mask.append(title);overlay().append(mask);await delay(reduce()?350:850);mask.remove();break}
 case 'phase':{if(!e.phaseAudible)playSound('phase');let title=document.createElement('div');title.className='fx-phase-title';title.textContent=e.title;overlay().append(title);await delay(reduce()?250:650);title.remove();break}
 case 'mana':{let point=center(all('[data-mana-owner]').find(x=>x.dataset.manaOwner===e.owner));pulse(point,'link','MANA '+e.amount);playSound('link');await delay(280);break}
 case 'defeat':pulse(at,'fracture','DEFEAT');burst(at);playSound('fracture');await delay(440);break;
 case 'maneuver':{let from=center(slot(e.from));if(from&&at){let line=rectLine(from,at,'fx-trail',overlay());setTimeout(()=>line?.remove(),450)}playSound('maneuver');await delay(180);break}
 case 'departure':pulse(at,'departure');playSound('card');await delay(130);break;
 case 'link':{let a=center(piece(e.a)),b=center(piece(e.b));if(a&&b){let e=rectLine(a,b,'fx-link-flash',overlay());setTimeout(()=>e?.remove(),850);pulse(a,'link');pulse(b,'link');playSound('link');await delay(250)}break}
 case 'attack':{let target=targetFor(e),dest=center(target),origin=center(elemFor(e.iid,e.slot));if(e.support){let support=center(elemFor(e.support,e.supportSlot));if(support&&origin){let line=rectLine(support,origin,'fx-link-flash',overlay());setTimeout(()=>line?.remove(),900)}}if(origin&&dest){let arrow=rectLine(origin,dest,'fx-trail',overlay());if(arrow){arrow.classList.add('fx-declared-arrow');setTimeout(()=>arrow.remove(),1400)}}pulse(origin,'attack',e.support?'LINK ATTACK DECLARED':'ATTACK DECLARED');playSound('attack');await delay(500);break}
 case 'hit':{await slide(elemFor(e.iid,e.slot),targetFor(e),e.slot);for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}let b=center(targetFor(e));pulse(b,'impact','HIT');slash(b,'hit');burst(b);let stage=$('.arena-stage');if(stage&&!reduce()){stage.classList.add('arena-shake');setTimeout(()=>stage.classList.remove('arena-shake'),260)}playSound('hit');await delay(440);break}
 case 'guard':{await slide(elemFor(e.iid,e.slot),targetFor(e),e.slot);for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}let b=center(targetFor(e));pulse(b,'guard','GUARD');playSound('guard');await delay(380);break}
 case 'fracture':{let b=center(soul(e.owner));pulse(b,'fracture','−'+e.amount+' SOUL');if(b){let damage=node('fx-damage-number',b);damage.textContent='−'+e.amount;setTimeout(()=>damage.remove(),650)}burst(b);playSound('fracture');await delay(500);break}
 case 'card':playSound('card');break;
 }}
async function pump(){if(playing)return;playing=true;let token=epoch;try{while(queue.length&&token===epoch&&$('.duel')){try{await play(queue.shift())}catch(e){console.warn('Battle presentation:',e.message)}}}finally{playing=false;if(queue.length&&$('.duel'))pump()}}
export function renderDuelFX(room,links){
 startDuelMusic(room.code);currentLinks=links;clearHoverLinks();
 let prev=snapshot?.code===room.code?snapshot:null;
 if(!prev){epoch++;queue=[];$('#duelFx')?.replaceChildren();if(room.phase!=='Mulligan')playSound('phase')}
 else if(room.version>prev.version){let fresh=(room.events||[]).filter(e=>e.version>prev.version).sort((a,b)=>a.version-b.version);
  const firstPhase=fresh.find(e=>e.kind==='phase');if(room.phase!==prev.phase||firstPhase){playSound('phase');if(firstPhase)firstPhase.phaseAudible=true;}
  // Sealed arrival already has a dedicated alarm and roar.
  const sealedIds=new Set(fresh.filter(e=>e.kind==='breach').map(e=>e.iid));for(let e of fresh)if(e.kind==='summon'&&sealedIds.has(e.iid))e.sealed=true;
  queue.push(...fresh);if(queue.length>32)queue=queue.slice(-32)
 }
 snapshot={code:room.code,version:room.version,phase:room.phase,links:new Set(links.map(l=>l.key))};requestAnimationFrame(pump)
}
export function resetDuelFX(){stopDuelMusic();clearHoverLinks();pendingCue=null;activeGuards=[];epoch++;queue=[];snapshot=null;currentLinks=[];$('#duelFx')?.remove();cancelAnimationFrame(frame);clearTimeout(redrawTimeout)}
