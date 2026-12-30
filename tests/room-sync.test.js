import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomSync,checkRoomSnapshot} from '../public/room-sync.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,msg)=>{const end=Date.now()+1800;while(!fn()){if(Date.now()>end)assert.fail(msg);await wait(5)}};
const incoming=(version=1,seat='A',id='one',code='R')=>({code,version,controlledSeat:seat,players:[{side:seat,id}]});
test('room snapshot rejects the other account and ignores lower versions',()=>{
 let ctx={code:'R',seat:'A',accountId:'one',currentVersion:4};
 assert.equal(checkRoomSnapshot(incoming(3),ctx),false);
 assert.equal(checkRoomSnapshot(incoming(4),ctx),true);
 assert.throws(()=>checkRoomSnapshot(incoming(5,'B','two'),ctx),/Account or seat changed/);
 assert.throws(()=>checkRoomSnapshot(incoming(5,'A','one','OTHER'),ctx),/Invalid room snapshot/);
});
test('failed and stalled reads retry, then reconnect without overlapping requests',async()=>{
 let context={code:'R',seat:'A',accountId:'one',version:1,currentVersion:1},calls=0,status=[],concurrent=0,maxConcurrent=0,applied=[];
 const controller=createRoomSync({getContext:()=>context,intervalMs:15,retryBaseMs:10,maxRetryMs:30,timeoutMs:30,onStatus:s=>status.push(s.kind),
  request:async(c,signal)=>{calls++;concurrent++;maxConcurrent=Math.max(maxConcurrent,concurrent);try{if(calls===1)throw Error('network down');if(calls===2)await new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('timed out')),{once:true}));if(calls===3)return {room:incoming(2)};return {unchanged:true,code:'R',controlledSeat:'A',version:context.version,players:1}}finally{concurrent--}},
  apply:r=>{applied.push(r.version);context.version=context.currentVersion=r.version}});
 try{controller.start();await until(()=>applied.includes(2)&&status.at(-1)==='connected','must recover without reload');assert.ok(status.filter(s=>s==='retrying').length>=2);assert.equal(maxConcurrent,1);assert.deepEqual(applied,[2])}finally{controller.stop()}
});
test('account collision is visible and blocked until an explicit reconnect',async()=>{
 let calls=0,wrong=true,status=[],context={code:'R',seat:'A',accountId:'one',version:1,currentVersion:1};
 const controller=createRoomSync({getContext:()=>context,intervalMs:15,retryBaseMs:10,onStatus:s=>status.push(s),
 request:async()=>{calls++;if(wrong)throw Object.assign(Error('different account'),{status:409,data:{code:'ACCOUNT_CHANGED'}});return {room:incoming(2)}},
 apply:r=>{context.version=context.currentVersion=r.version}});
 try{controller.start();await until(()=>controller.blocked,'must block');assert.match(status.at(-1).detail,/private window/);let n=calls;await wait(45);assert.equal(calls,n);controller.wake();await wait(25);assert.equal(calls,n);wrong=false;controller.wake(true);await until(()=>context.version===2&&status.at(-1).kind==='connected','manual reconnect must recover')}finally{controller.stop()}
});
test('late read cannot overwrite an accepted action or a different room',async()=>{
 let context={code:'R',seat:'A',accountId:'one',version:1,currentVersion:1},release,applied=[],requests=0;
 const controller=createRoomSync({getContext:()=>context,intervalMs:15,timeoutMs:200,
 request:()=>{requests++;if(requests===1)return new Promise(r=>release=r);return Promise.resolve({unchanged:true,code:context.code,controlledSeat:'A',version:context.version,players:1})},apply:r=>applied.push(r.version)});
 try{controller.start();await until(()=>!!release,'pending read');controller.pause();context.version=context.currentVersion=5;release({room:incoming(2)});controller.resume();await until(()=>requests>=2,'must resume after action');assert.deepEqual(applied,[]);controller.stop();const before=requests;await wait(45);assert.equal(requests,before)}finally{controller.stop()}
});

test('waiting and joined participant snapshots render the real arena controls',async()=>{
 const {renderArena}=await import('../public/arena.js');
 const stub={ontoggle:null,addEventListener(){}};
 globalThis.document={querySelector:s=>s==='.arena-settings'||s==='.arena-mat-shell'?stub:null};
 const own={id:'one',side:'A',name:'Host',rank:1,mana:0,cards:[],handCount:6,deckCount:44,sealedCount:1};
 const guest={...own,id:'two',side:'B',name:'Guest'};
 function render(players,seat,phase,version){
  const me=players.find(p=>p.side===seat),op=players.find(p=>p.side!==seat);
  const room={code:'1234567890',mode:'automatic',controlledSeat:seat,players,version,turn:1,active:'one',phase,legal:{actions:[],slots:{},abilities:[],attacks:{},guard:[],mulligan:phase==='Mulligan'}};
  let html='';
  renderArena({room,me,op,view:'perspective',ui:{},esc:v=>String(v??''),piece:()=>'',cardArt:()=>'',face:()=>null,roomDef:()=>null,identity:p=>p?.name||'Opponent',imageURL:()=>'',back:'',dialog(){},inspectCard(){},action(){},run:f=>f,toast(){},set:v=>html=v,q:()=>[],btn:(id,label,cls='')=>'<button id="'+id+'" class="'+cls+'">'+label+'</button>',on(){},api(){},seatQuery(){},SOUL_WARD:{},redraw(){},select(){},getSelected(){},changeView(){},switchSeat(){},audioControls:()=>'',bindAudioControls(){},bindLinkControl(){},battleGuide(){},fractures:new Set(),showHoverLinks(){},clearHoverLinks(){}});
  return html
 }
 try{
  let waiting=render([own],'A','Standby',1);assert.match(waiting,/Waiting for player 2/);assert.match(waiting,/id="copyInvite"/);assert.doesNotMatch(waiting,/id="commitMulligan"/);
  let host=render([own,guest],'A','Mulligan',2);assert.match(host,/Guest/);assert.match(host,/id="commitMulligan"/);assert.doesNotMatch(host,/Waiting for player 2/);
  let joined=render([own,guest],'B','Mulligan',2);assert.match(joined,/Host/);assert.match(joined,/id="commitMulligan"/);
 }finally{delete globalThis.document}
});
