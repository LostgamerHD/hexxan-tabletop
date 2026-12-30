import {portDestinations,direction} from './battle.js?v=114';
import {startDuelMusic,stopDuelMusic,setMusicMix,musicLevel,refreshMusicStatus} from './music.js?v=111';
import {soundSettings,setSoundSettings,unlockSound,playSound} from './audio-engine.js?v=113';
import {decisionCue,decisionKey,manaCue} from './sound-cues.js?v=113';
// Client-only visuals, synchronized by bounded server cue IDs. Never changes game state.
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('hx-motion')==='off';
export {playSound};
export function audioControls(){const {muted,master,sfx}=soundSettings();return '<div class="fx-controls"><button id="fxSound" class="compact" aria-pressed="'+!muted+'">Sound '+(!muted?'on':'off')+'</button><label class="fx-volume">Master <input id="fxMaster" type="range" min="0" max="1" step=".01" value="'+master+'"></label><label class="fx-volume">Sound effects <input id="fxSfx" type="range" min="0" max="1" step=".01" value="'+sfx+'"></label><label class="fx-volume">Music <input id="fxMusic" type="range" min="0" max="1" step=".01" value="'+musicLevel()+'"></label><small id="musicStatus" role="status"></small><button id="fxMotion" class="compact" aria-pressed="'+!reduce()+'">Motion '+(reduce()?'reduced':'full')+'</button></div>'}
export function bindAudioControls(root=document){let find=s=>root.querySelector(s),sound=find('#fxSound'),motion=find('#fxMotion');
 if(sound)sound.onclick=()=>{let muted=!soundSettings().muted;setSoundSettings({muted});sound.textContent='Sound '+(!muted?'on':'off');sound.setAttribute('aria-pressed',String(!muted));setMusicMix({muted});if(!muted)unlockSound().then(()=>playSound('toggle'))};
 for(let [id,change] of [['fxMaster',v=>{setSoundSettings({master:v});setMusicMix({master:v})}],['fxSfx',v=>setSoundSettings({sfx:v})],['fxMusic',v=>{localStorage.setItem('hx-music',String(v));setMusicMix({music:v})}]]){let input=find('#'+id);if(input)input.oninput=()=>change(+input.value)}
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
// Keep the declaration on the board through the entire Guard/BLITZ decision.
let pendingPath=null,pathTimer=null;
function drawAttackPath(){
 const a=pendingPath,prior=$('#hxAttackPath');
 if(!a||!$('.arena-stage')){prior?.remove();clearInterval(pathTimer);pathTimer=null;return}
 let origin=center(slot(a.slot)||piece(a.iid)),dest=center(a.target==='soul'?soul(a.targetOwner):slot(a.targetSlot)||piece(a.target));
 if(!origin||!dest){prior?.remove();return}
 let root=prior;if(!root){root=document.createElement('div');root.id='hxAttackPath';root.setAttribute('aria-hidden','true');document.body.append(root)}root.replaceChildren();
 function path(from,to,cls){if(!from||!to)return;let dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);if(len<12)return;let ux=dx/len,uy=dy/len,pad=Math.min(len*.20,Math.min(from.w||40,from.h||40)*.32),end=Math.min(len*.20,Math.min(to.w||40,to.h||40)*.35);rectLine({x:from.x+ux*pad,y:from.y+uy*pad},{x:to.x-ux*end,y:to.y-uy*end},cls,root)}
 path(origin,dest,'hx-attack-path');if(a.support)path(center(slot(a.supportSlot)||piece(a.support)),origin,'hx-attack-path support-path')
}
function syncAttackPath(a){
 pendingPath=a||null;
 if(!pendingPath){clearInterval(pathTimer);pathTimer=null;$('#hxAttackPath')?.remove();return}
 drawAttackPath();if(!pathTimer)pathTimer=setInterval(drawAttackPath,140);
}
function grave(owner){return all('[data-pile="grave"]').find(el=>el.dataset.pileOwner===owner)}
async function graveFlow(cards,owner){
 if(!cards?.length)return;
 const tasks=[];
 for(let [i,c] of cards.slice(0,12).entries()){
  let from=center(slot(c.slot))||center(soul(c.owner||owner)),to=center(grave(c.owner||owner));
  if(!from||!to)continue;
  if(!reduce()){burst(from);for(let n=0;n<6;n++){let particle=node('hx-grave-particle',from),dx=to.x-from.x,dy=to.y-from.y,spread=(n-2.5)*7,arc=(i%2?1:-1)*Math.min(50,Math.abs(dx)*.14+20);
   tasks.push(animation(particle,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:'translate('+ (dx*.34+spread)+'px,'+(dy*.30+arc)+'px) scale(.8)',opacity:.95,offset:.4},{transform:'translate('+dx+'px,'+dy+'px) scale(.15)',opacity:0}],{duration:570+n*30,easing:'ease-in',delay:(i%4)*30+n*20}))}}
  else pulse(to,'departure');
 }
 await Promise.all(tasks);for(const id of new Set(cards.map(c=>c.owner||owner)))pulse(center(grave(id)),'departure');
}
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
 case 'blockCards':{let pos=center(slot(e.targetSlot))||center(soul(e.owner));if(pos){let cards=e.cards||[],shown=cards.slice(0,5),span=Math.min(48,Math.max(28,pos.w*.4));for(let i=0;i<shown.length;i++){const c=shown[i],x=Math.max(34,Math.min(innerWidth-34,pos.x+(i-(shown.length-1)/2)*span)),y=Math.max(55,Math.min(innerHeight-55,pos.y+Math.min(56,pos.h*.55)));let blocker=node('fx-breach-guard',{x,y});if(c.art){let img=document.createElement('img');img.src=c.art.startsWith('/')?c.art:'/assets/'+c.art.replace(/^assets\//,'');img.alt='Guard card';blocker.append(img)}let value=document.createElement('span');value.textContent='GUARD '+c.guard;blocker.append(value);if(i===shown.length-1&&cards.length>shown.length){let more=document.createElement('b');more.className='guard-more';more.textContent='+'+(cards.length-shown.length);blocker.append(more)}activeGuards.push(blocker)}pulse(pos,'guard',cards.length+' GUARDS · '+e.guardPower)}playSound('guard');await delay(400);break}
 case 'guardSacrifices':{for(let g of activeGuards.splice(0))g.remove();playSound('sacrifice');await graveFlow((e.cards||[]).filter(c=>!c.slot).map(c=>({...c,slot:e.targetSlot})),e.owner);break}
 case 'destroy':{playSound('departure');await graveFlow(e.cards);break}
 case 'blockCard':{let pos=e.handOnly?center(soul(e.owner)):center(slot(e.slot)||$('.arena-mat [data-slot^="X-"]'));if(e.handOnly&&pos){pos={...pos,x:pos.x+(pos.x<innerWidth/2?1:-1)*80,y:pos.y+((e.guardIndex||0)-.5)*75}}if(pos){let blocker=node('fx-breach-guard',pos);if(e.art&&typeof e.art==='string'){let img=document.createElement('img');img.src=e.art.startsWith('/')?e.art:'/assets/'+e.art.replace(/^assets\//,'');img.alt='Guard card';blocker.append(img)}let value=document.createElement('span');value.textContent='GUARD '+(e.guard||0);blocker.append(value);activeGuards.push(blocker);pulse(pos,'guard','BLOCK +'+(e.guard||0))}playSound('guard');await delay(420);break}
 case 'guardSacrifice':{playSound('sacrifice');if(activeGuards.length){for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}}pulse(center(slot(e.slot)),'fracture','GUARD SACRIFICE');await delay(160);break}
 case 'linkSacrifice':{pulse(center(slot(e.slot)),'fracture','LINK SACRIFICE');playSound('sacrifice');await delay(300);break}
 case 'summon':pulse(at,'summon','SUMMON');if(!e.sealed)playSound('summon');await delay(460);break;
 case 'breach':{playSound('breach');{const token=epoch;setTimeout(()=>{if(token===epoch&&$('.duel'))playSound('sealed')},420)};let mask=document.createElement('div');mask.className='fx-interdimensional-breach';let title=document.createElement('strong');title.textContent='INTERDIMENSION BREACH!!!';let subtitle=document.createElement('span');subtitle.textContent=e.name||'SEALED RITUAL';mask.append(title,subtitle);if(e.art){let img=document.createElement('img');img.src=e.art.startsWith('/')?e.art:'/assets/'+e.art.replace(/^assets\//,'');img.alt='Sealed card';mask.append(img)}overlay().append(mask);pulse(center($('.arena-pile[data-pile="sealed"]')),'summon','SEAL BROKEN');await delay(reduce()?400:1450);mask.remove();break}
 case 'incarnate':{playSound('incarnate');let mask=document.createElement('div');mask.className='fx-manga-incarnation';let img=piece(e.iid)?.querySelector('.sprite,.render,.card-fg');if(img)mask.append(img.cloneNode(true));let title=document.createElement('strong');title.textContent='INCARNATED WARLORD';mask.append(title);overlay().append(mask);await delay(reduce()?350:850);mask.remove();break}
 case 'phase':{if(!e.phaseAudible)playSound('phase');if(e.title==='STANDBY')playSound('ready');let title=document.createElement('div');title.className='fx-phase-title';title.textContent=e.title;overlay().append(title);await delay(reduce()?250:650);title.remove();break}
 case 'mana':{let point=center(all('[data-mana-owner]').find(x=>x.dataset.manaOwner===e.owner));pulse(point,'link','MANA '+e.amount);playSound(e.sound||'charge');await delay(280);break}
 case 'defeat':pulse(at,'fracture','DEFEAT');burst(at);playSound('fracture');await delay(440);break;
 case 'maneuver':{let from=center(slot(e.from));if(from&&at){let line=rectLine(from,at,'fx-trail',overlay());setTimeout(()=>line?.remove(),450)}playSound('maneuver');await delay(180);break}
 case 'departure':pulse(at,'departure');playSound('departure');await delay(130);break;
 case 'link':{let a=center(piece(e.a)),b=center(piece(e.b));if(a&&b){let e=rectLine(a,b,'fx-link-flash',overlay());setTimeout(()=>e?.remove(),850);pulse(a,'link');pulse(b,'link');playSound('link');await delay(250)}break}
 case 'attack':{let target=targetFor(e),dest=center(target),origin=center(elemFor(e.iid,e.slot));if(e.support){let support=center(elemFor(e.support,e.supportSlot));if(support&&origin){let line=rectLine(support,origin,'fx-link-flash',overlay());setTimeout(()=>line?.remove(),900)}}if(origin&&dest&&!pendingPath){let arrow=rectLine(origin,dest,'fx-trail',overlay());if(arrow){arrow.classList.add('fx-declared-arrow');setTimeout(()=>arrow.remove(),1400)}}pulse(origin,'attack',e.support?'LINK ATTACK DECLARED':'ATTACK DECLARED');playSound('attack');await delay(500);break}
 case 'hit':{await slide(elemFor(e.iid,e.slot),targetFor(e),e.slot);for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}let b=center(targetFor(e));pulse(b,'impact','HIT');slash(b,'hit');burst(b);let stage=$('.arena-stage');if(stage&&!reduce()){stage.classList.add('arena-shake');setTimeout(()=>stage.classList.remove('arena-shake'),260)}playSound('hit');await delay(440);break}
 case 'guard':{await slide(elemFor(e.iid,e.slot),targetFor(e),e.slot);for(let g of activeGuards.splice(0)){burst(center(g));g.remove()}let b=center(targetFor(e));pulse(b,'guard','GUARD');playSound('guard');await delay(380);break}
 case 'fracture':{let b=center(soul(e.owner));pulse(b,'fracture','−'+e.amount+' SOUL');if(b){let damage=node('fx-damage-number',b);damage.textContent='−'+e.amount;setTimeout(()=>damage.remove(),650)}burst(b);playSound('fracture');await delay(500);break}
 case 'card':playSound('card');break;
 case 'shuffle':playSound('shuffle');break;
 case 'ready':playSound('ready');break;
 case 'manaSound':playSound(e.sound);break;
 case 'drawSound':playSound('draw');break;
 case 'result':playSound(e.sound);break;
 }}
async function pump(){if(playing)return;playing=true;let token=epoch;try{while(queue.length&&token===epoch&&$('.duel')){try{await play(queue.shift())}catch(e){console.warn('Battle presentation:',e.message)}}}finally{playing=false;if(queue.length&&$('.duel'))pump()}}
export function renderDuelFX(room,links){
 startDuelMusic(room.code);currentLinks=links;clearHoverLinks();syncAttackPath(room.pendingAttack);
 let prev=snapshot?.code===room.code?snapshot:null;
 if(!prev){epoch++;queue=[];$('#duelFx')?.replaceChildren();if(room.phase!=='Mulligan')playSound('phase')}
 else if(room.version>prev.version){
  let fresh=(room.events||[]).filter(e=>e.version>prev.version).sort((a,b)=>a.version-b.version).map(e=>({...e}));
  const firstPhase=fresh.find(e=>e.kind==='phase');if(room.phase!==prev.phase||firstPhase){playSound('phase');if(firstPhase)firstPhase.phaseAudible=true}
  const decision=decisionCue(room,prev);if(decision)playSound(decision.type);
  // One event batch per version: no accidental repeats from selecting cards, resizing or seat redraws.
  const sealedIds=new Set(fresh.filter(e=>e.kind==='breach').map(e=>e.iid));for(let e of fresh)if(e.kind==='summon'&&sealedIds.has(e.iid))e.sealed=true;
  const mana=new Map(prev.mana);
  for(const e of fresh)if(e.kind==='mana'){e.sound=manaCue(e,mana.get(e.owner));mana.set(e.owner,e.amount)}
  // Costs paid by abilities and summons may not produce an explicit mana event.
  for(const p of room.players){let n=mana.get(p.id);if(Number.isFinite(n)&&p.mana!==n)fresh.push({kind:'manaSound',sound:p.mana>n?'charge':'spend'}); }
  // Draw effects and a charge replacement change deck size without a Draw phase event.
  if(!fresh.some(e=>e.kind==='draw')&&room.players.some(p=>prev.decks.has(p.id)&&p.deckCount<prev.decks.get(p.id)))fresh.push({kind:'drawSound'});
  if(room.winner&&!prev.winner){let me=room.players.find(p=>p.side===room.controlledSeat);fresh.push({kind:'result',sound:room.winner===me?.id?'win':'loss'})}
  queue.push(...fresh);if(queue.length>32)queue=queue.slice(-32)
 }
 snapshot={code:room.code,version:room.version,phase:room.phase,seat:room.controlledSeat,winner:room.winner,decisionKey:decisionKey(room),mana:new Map(room.players.map(p=>[p.id,p.mana])),decks:new Map(room.players.map(p=>[p.id,p.deckCount])),links:new Set(links.map(l=>l.key))};requestAnimationFrame(pump)
}
export function resetDuelFX(){syncAttackPath(null);stopDuelMusic();clearHoverLinks();activeGuards=[];epoch++;queue=[];snapshot=null;currentLinks=[];$('#duelFx')?.remove();cancelAnimationFrame(frame);clearTimeout(redrawTimeout)}
