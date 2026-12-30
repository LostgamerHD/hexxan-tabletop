import test from 'node:test';
import assert from 'node:assert/strict';
import {renderArena} from '../public/arena.js';
import {readFileSync} from 'node:fs';

test('combat arena click handlers: field selection, cross-version targeting, unrestricted Guards, tapped inspect and grave inspection',()=>{
 const stub={ontoggle:null,addEventListener(){}},inspector={innerHTML:'',classList:{add(){},remove(){}}};
 globalThis.document={querySelector:s=>s==='.arena-settings'||s==='.arena-mat-shell'?stub:s==='.arena-inspector'?inspector:null};
 const card=(iid,owner,zone,slot,rotation=0)=>({iid,cid:iid,owner,zone,slot,rotation,power:iid==='atk'?5000:1000,guard:1000,critical:1,order:1,form:'front',faceDown:false});
 const me={id:'a',side:'A',name:'A',rank:1,mana:0,cards:[card('atk','a','field','A-BL'),...['h1','h2','h3','h4'].map(id=>card(id,'a','hand')),card('spent','a','grave')]};
 const op={id:'b',side:'B',name:'B',rank:3,mana:0,cards:[card('enemy','b','field','B-FL',90)]};
 const room={code:'TEST',mode:'automatic',controlledSeat:'A',players:[me,op],version:1,turn:5,active:'a',phase:'Battle',decisionSeat:'A',legal:{actions:['phase'],slots:{},abilities:[],attacks:{atk:{targets:['enemy'],supports:[]}},guard:[],mulligan:false}};
 const ui={};let html='',chosen=null,elementMap=new Map(),handlers=new Map(),calls=[],inspected=[],pileDialog;
 const make=(dataset)=>({dataset,querySelectorAll:()=>[],setAttribute(){},addEventListener(){},classList:{toggle(){}}});
 const esc=v=>String(v??'');
 let ctx={room,me,op,view:'perspective',ui,esc,piece:c=>'<div class="piece" data-piece="'+c.iid+'"><div class="piece-face"></div></div>',cardArt:()=>'<div class="card-art"></div>',face:d=>d?.front,roomDef:c=>c?{family:'Unit',front:{name:c.iid,power:c.power,guard:c.guard,affinity:'Demonic',abilities:[],ports:[]}}:null,identity:p=>p?.name||'Opponent',imageURL:()=>'',back:'',dialog(title,content,setup){pileDialog={title,content,setup}},inspectCard:(d,f,c)=>inspected.push(c?.iid),action:a=>calls.push(a),run:f=>f,toast(){},set:v=>html=v,q:s=>{
  if(s==='[data-piece]')return [...elementMap.values()];
  if(s==='[data-slot]')return [make({slot:'A-BL'})];
  if(s==='[data-pile]')return [elementMap.get('grave')];
  return [];
 },btn:(id,label,cls='')=>'<button id="'+id+'" class="'+cls+'">'+label+'</button>',on:(id,fn)=>handlers.set(id,fn),api(){},seatQuery(){},SOUL_WARD:{},redraw:()=>draw(),select:id=>chosen=id,getSelected:()=>chosen,changeView(){},switchSeat(){},audioControls:()=>'',bindAudioControls(){},bindLinkControl(){},battleGuide(){},fractures:new Set(),showHoverLinks(){},clearHoverLinks(){}};
 function draw(){elementMap=new Map([...me.cards,...op.cards].filter(c=>c.zone!=='grave').map(c=>[c.iid,make({piece:c.iid})]));elementMap.set('grave',make({pile:'grave',side:'A'}));renderArena(ctx)}
 const click=id=>elementMap.get(id).onclick({stopPropagation(){},preventDefault(){}});
 try{
  draw();assert.match(html,/attackable/);assert.match(html,/TAPPED/);assert.equal(elementMap.get('atk').draggable,false);
  elementMap.get('enemy').onpointerenter();assert.match(inspector.innerHTML,/TAPPED \/ EXHAUSTED/);
  click('atk');assert.equal(ui.intent.type,'attack');assert.match(html,/ATTACK POWER <strong>5000/);
  room.version++;draw();assert.equal(ui.intent.iid,'atk','harmless snapshot preserved targeting');
  click('enemy');assert.deepEqual(calls.pop(),{type:'attack',iid:'atk',target:'enemy'});
  room.active='b';room.decisionSeat='A';room.version++;room.pendingAttack={iid:'enemy',owner:'b',target:'atk',targetOwner:'a',stage:'guard',power:5000,slot:'B-FL',targetSlot:'A-BL',guardPower:0};room.legal={actions:['guard'],slots:{},abilities:[],attacks:{},guard:['h1','h2','h3','h4'],guardCapacity:4};
  draw();assert.match(html,/Your response/);assert.match(html,/ATTACK POWER <strong>5000/);assert.match(html,/GUARD SELECTED/);
  for(const id of ['h1','h2','h3','h4'])click(id);
  assert.equal(ui.marked.length,4);assert.match(html,/4000<\/strong> \/ 5000/);
  handlers.get('commitGuard')();assert.deepEqual(calls.pop(),{type:'guard',ids:['h1','h2','h3','h4']});
  click('grave');assert.equal(pileDialog.title,'Graveyard');assert.match(pileDialog.content,/spent/);
  const graveCard=make({id:'spent'});pileDialog.setup({querySelectorAll:()=>[graveCard]});graveCard.onclick();assert.deepEqual(inspected,['spent']);
  const css=readFileSync(new URL('../public/combat-0114.css',import.meta.url),'utf8');assert.match(css,/\.sprite\{pointer-events:auto!important/);assert.match(css,/is-tapped \.sprite\{filter:grayscale\(1\) brightness/);
 }finally{delete globalThis.document}
});
