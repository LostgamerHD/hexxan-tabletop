import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{Hub,DuelRoom} from '../src/worker.js';
import {SEED,starter} from '../src/seed.js';
import {validateDeck,parseDeck,formatDeck} from '../public/rules.js';
class Storage{
 constructor(){this.m=new Map();this.tail=Promise.resolve()}
 async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}
 async put(k,v){this.m.set(k,structuredClone(v))}
 async delete(k){return this.m.delete(k)}
 async list({prefix='',limit=Infinity}={}){return new Map([...this.m].filter(([k])=>k.startsWith(prefix)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))}
 async transaction(fn){let previous=this.tail,release;this.tail=new Promise(r=>release=r);await previous;let backup=structuredClone(this.m);try{return await fn(this)}catch(e){this.m=backup;throw e}finally{release()}}
}
function namespace(Class,env){let instances=new Map();return {idFromName:x=>x,get:id=>{if(!instances.has(id)){let ctx={storage:new Storage(),blockConcurrencyWhile:fn=>fn()};instances.set(id,new Class(ctx,env))}return instances.get(id)}}}
function setup(){let env={ADMIN_SETUP_KEY:'test-secret-long-key',ASSETS:{fetch:async()=>new Response('asset')}};env.HUB=namespace(Hub,env);env.ROOMS=namespace(DuelRoom,env);return env}
function client(env){let cookie='';return {async request(path,method='GET',data,expected){let res=await worker.fetch(new Request('https://hexxan.test'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(expected?{'X-Hexxan-Account':expected}:{}),...(method==='GET'?{}:{Origin:'https://hexxan.test','Content-Type':'application/json'})},body:method==='GET'?undefined:JSON.stringify(data||{})}),env);let s=res.headers.get('set-cookie');if(s)cookie=s.split(';')[0];let out;try{out=await res.json()}catch{out={}}return {status:res.status,...out}}}}
test('starter is legal; text roundtrip and duplicate checks',()=>{let d=starter();assert.equal(validateDeck(d,SEED).ok,true);let text=formatDeck(d,SEED);assert.ok(text.includes('4x Dragon of Damnation'));let parsed=parseDeck(text,SEED);assert.deepEqual(parsed.deck.sections,d.sections);assert.deepEqual(parsed.errors,[]);d.sections.main[0].count=5;assert.equal(validateDeck(d,SEED).ok,false);assert.equal(parseDeck('1x Unknown',SEED).errors.length,1)});
test('accounts, permissions, publication, room isolation and synchronized actions',async()=>{let env=setup(),admin=client(env),a=client(env),b=client(env),stranger=client(env);
 assert.equal((await admin.request('/api/register','POST',{username:'adminuser',password:'long-admin-password',setupKey:'test-secret-long-key'})).user.role,'admin');
 assert.equal((await a.request('/api/register','POST',{username:'player_one',password:'long-player-password'})).user.role,'player');
 assert.equal((await b.request('/api/register','POST',{username:'player_two',password:'long-player-password'})).status,200);
 await stranger.request('/api/register','POST',{username:'stranger',password:'long-player-password'});
 assert.equal((await a.request('/api/admin/catalog')).status,403);assert.equal((await a.request('/atelier.html')).status,403);assert.equal((await admin.request('/atelier.html')).status,200);
 let c=structuredClone(SEED[1]);c.id='custom-test';c.front.name='Custom Unit';c.front.render='';let pub=await admin.request('/api/admin/card','POST',{card:c});assert.equal(pub.status,200);assert.equal(pub.card.front.name,'Custom Unit');assert.ok((await a.request('/api/catalog')).cards.some(c=>c.id==='custom-test'));
 let bad=starter();bad.sections.main[0].count=5;let badSaved=await a.request('/api/decks','POST',{deck:bad});assert.equal(badSaved.validation.ok,false);assert.equal((await a.request('/api/rooms/create','POST',{deckId:badSaved.deck.id})).status,400);
 let da=(await a.request('/api/decks','POST',{deck:starter()})).deck,db=(await b.request('/api/decks','POST',{deck:starter()})).deck;
 let created=await a.request('/api/rooms/create','POST',{deckId:da.id,mode:'assisted'});assert.equal(created.status,200);let code=created.room.code;
 let joined=await b.request('/api/rooms/join','POST',{code,deckId:db.id});assert.equal(joined.status,200);assert.equal(joined.room.players.length,2);
 assert.equal((await stranger.request('/api/rooms/state?code='+code)).status,403);
 let r=(await a.request('/api/rooms/state?code='+code)).room,me=r.players.find(p=>p.name==='player_one'),other=r.players.find(p=>p.name==='player_two');assert.equal(me.handCount,6);assert.equal(other.handCount,6);assert.equal(other.cards.some(c=>c.zone==='hand'||c.zone==='deck'||c.zone==='sealed'),false);
 let hand=me.cards.find(c=>c.zone==='hand');let moved=await a.request('/api/rooms/action','POST',{code,version:r.version,action:{type:'move',iid:hand.iid,zone:'field',slot:'A-FL'}});assert.equal(moved.status,200);
 let rb=(await b.request('/api/rooms/state?code='+code)).room;assert.ok(rb.players.find(p=>p.name==='player_one').cards.some(c=>c.iid===hand.iid&&c.slot==='A-FL'));
 assert.equal((await b.request('/api/rooms/action','POST',{code,version:rb.version,action:{type:'rotate',iid:hand.iid}})).status,400);
 let flip=await a.request('/api/rooms/action','POST',{code,version:rb.version,action:{type:'flip',iid:hand.iid}});assert.equal(flip.status,200);rb=(await b.request('/api/rooms/state?code='+code)).room;let hidden=rb.players.find(p=>p.name==='player_one').cards.find(c=>c.iid===hand.iid);assert.equal(hidden.faceDown,true);assert.equal(hidden.cid,undefined);
 assert.equal((await a.request('/api/rooms/action','POST',{code,version:r.version,action:{type:'draw'}})).status,409);
 let draw=await a.request('/api/rooms/action','POST',{code,version:rb.version,action:{type:'draw'}});assert.equal(draw.status,200);assert.equal(draw.room.players.find(p=>p.name==='player_one').handCount,6);
 let frac=await a.request('/api/rooms/action','POST',{code,version:draw.room.version,action:{type:'fracture',amount:1}});assert.equal(frac.status,200);assert.equal(frac.room.players.find(p=>p.name==='player_one').cards.filter(c=>c.zone==='lost').length,1);
 let restart=await a.request('/api/rooms/state?code='+code);assert.equal(restart.room.version,frac.room.version);
 let inspection=await a.request('/api/rooms/inspect?code='+code);assert.equal(inspection.status,200);assert.ok(inspection.cards.every(c=>c.owner===me.id&&c.zone==='deck'));assert.equal((await stranger.request('/api/rooms/inspect?code='+code)).status,403);
 let current=restart.room,own=current.players.find(p=>p.id===me.id),familiar=own.cards.find(c=>c.cid==='familiar'&&c.zone==='hand');
 if(!familiar){let pick=inspection.cards.find(c=>c.cid==='familiar');if(pick){let take=await a.request('/api/rooms/action','POST',{code,version:current.version,action:{type:'take',iid:pick.iid}});assert.equal(take.status,200);current=take.room;familiar=current.players.find(p=>p.id===me.id).cards.find(c=>c.iid===pick.iid)}}
 if(familiar){let place=await a.request('/api/rooms/action','POST',{code,version:current.version,action:{type:'move',iid:familiar.iid,zone:'field',slot:'A-FC'}});assert.equal(place.status,200);let mana=await a.request('/api/rooms/action','POST',{code,version:place.room.version,action:{type:'mana',value:1}});assert.equal(mana.status,200);let assisted=await a.request('/api/rooms/action','POST',{code,version:mana.room.version,action:{type:'assist',iid:familiar.iid,index:0,target:familiar.iid}});assert.equal(assisted.status,200);let updated=assisted.room.players.find(p=>p.id===me.id);assert.equal(updated.mana,0);assert.equal(updated.cards.find(c=>c.iid===familiar.iid).power,2000)}

 await a.request('/api/logout','POST');assert.equal((await a.request('/api/me')).status,401);assert.equal((await a.request('/api/login','POST',{username:'player_one',password:'long-player-password'})).status,200)
});

test('profile avatars are bounded, persisted, reflected in room and removable',async()=>{
 const env=setup(),a=client(env),b=client(env);let ua=(await a.request('/api/register','POST',{username:'profile_a',password:'long-player-password'})).user;
 let ub=(await b.request('/api/register','POST',{username:'profile_b',password:'long-player-password'})).user;
 let png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==';
 assert.equal((await a.request('/api/profile','POST',{displayName:'A',bio:'',avatar:'https://example.com/image.png'})).status,400);
 assert.equal((await a.request('/api/profile','POST',{displayName:'A',bio:'',avatar:'data:image/svg+xml;base64,PHN2Zy8+'})).status,400);
 assert.equal((await a.request('/api/profile','POST',{displayName:'A',bio:'',avatar:'data:image/png;base64,'+Buffer.alloc(100000).toString('base64')})).status,400);
 let saved=await a.request('/api/profile','POST',{displayName:'The Warlock',bio:'Hello',avatar:png});assert.equal(saved.status,200);assert.match(saved.user.avatar,/^\/api\/avatar\?id=[a-f0-9]{32}&v=[a-f0-9]{16}$/);
 let response=await worker.fetch(new Request('https://hexxan.test'+saved.user.avatar),env);assert.equal(response.status,200);assert.equal(response.headers.get('Content-Type'),'image/png');assert.deepEqual(Buffer.from(await response.arrayBuffer()),Buffer.from(png.split(',')[1],'base64'));
 assert.equal((await a.request('/api/me')).user.avatar,saved.user.avatar);
 let da=(await a.request('/api/decks','POST',{deck:starter()})).deck,db=(await b.request('/api/decks','POST',{deck:starter()})).deck;
 let room=(await a.request('/api/rooms/create','POST',{deckId:da.id})).room,code=room.code;
 room=(await b.request('/api/rooms/join','POST',{code,deckId:db.id})).room;
 assert.equal(room.players.find(p=>p.id===ua.id).avatar,saved.user.avatar);
 await a.request('/api/profile','POST',{displayName:'Updated',bio:'Hello',avatar:''});
 assert.equal((await a.request('/api/me')).user.avatar,'');
 assert.equal((await worker.fetch(new Request('https://hexxan.test'+saved.user.avatar),env)).status,404);
 await a.request('/api/rooms/state?code='+code);let rb=(await b.request('/api/rooms/state?code='+code)).room;
 assert.equal(rb.players.find(p=>p.id===ua.id).avatar,'');assert.equal(rb.players.find(p=>p.id===ua.id).name,'Updated');
});

test('public battle cues synchronize without doing combat or exposing hidden cards',async()=>{
 const env=setup(),a=client(env),b=client(env);let ua=(await a.request('/api/register','POST',{username:'battle_a',password:'long-player-password'})).user,ub=(await b.request('/api/register','POST',{username:'battle_b',password:'long-player-password'})).user;
 let da=(await a.request('/api/decks','POST',{deck:starter()})).deck,db=(await b.request('/api/decks','POST',{deck:starter()})).deck;
 let r=(await a.request('/api/rooms/create','POST',{deckId:da.id})).room,code=r.code;
 r=(await b.request('/api/rooms/join','POST',{code,deckId:db.id})).room;
 const act=async(client,action)=>{let response=await client.request('/api/rooms/action','POST',{code,version:r.version,action});if(response.status===200)r=response.room;return response};
 r=(await a.request('/api/rooms/state?code='+code)).room;
 let mine=r.players.find(p=>p.id===ua.id),first=mine.cards.find(c=>c.zone==='hand'&&r.catalog.find(d=>d.id===c.cid)?.family==='Unit');
 if(!first){let deck=(await a.request('/api/rooms/inspect?code='+code)).cards;let card=deck.find(c=>SEED.find(d=>d.id===c.cid)?.family==='Unit');assert.ok(card);assert.equal((await act(a,{type:'take',iid:card.iid})).status,200);first=r.players.find(p=>p.id===ua.id).cards.find(c=>c.iid===card.iid)}assert.ok(first);assert.equal((await act(a,{type:'move',iid:first.iid,zone:'field',slot:'A-FL'})).status,200);
 assert.equal(r.events.at(-1).kind,'summon');
 r=(await b.request('/api/rooms/state?code='+code)).room;let opponent=r.players.find(p=>p.id===ub.id),second=opponent.cards.find(c=>c.zone==='hand');
 assert.equal((await act(b,{type:'move',iid:second.iid,zone:'field',slot:'B-FR'})).status,200);
 assert.equal((await act(b,{type:'flip',iid:second.iid})).status,200);
 r=(await a.request('/api/rooms/state?code='+code)).room;
 let before=structuredClone(r.players);
 assert.equal((await act(a,{type:'battleCue',kind:'declare',iid:first.iid,target:second.iid,support:first.iid})).status,400);
 assert.equal((await act(a,{type:'battleCue',kind:'declare',iid:second.iid,target:'soul'})).status,400);
 assert.equal((await act(a,{type:'battleCue',kind:'declare',iid:first.iid,target:second.iid})).status,200);
 assert.deepEqual(r.players,before);assert.equal(r.events.at(-1).kind,'attack');assert.equal(r.events.at(-1).target,second.iid);assert.equal(r.events.at(-1).cid,undefined);assert.equal(r.pendingAttack.owner,ua.id);
 let remote=(await b.request('/api/rooms/state?code='+code)).room;assert.deepEqual(remote.events,r.events);assert.deepEqual(remote.pendingAttack,r.pendingAttack);
 assert.equal((await b.request('/api/rooms/action','POST',{code,version:r.version,action:{type:'battleCue',kind:'hit'}})).status,400);
 await new Promise(resolve=>setTimeout(resolve,370));
 assert.equal((await act(a,{type:'battleCue',kind:'hit'})).status,200);assert.equal(r.pendingAttack,null);assert.equal(r.events.at(-1).kind,'hit');assert.deepEqual(r.players,before);
 r=(await b.request('/api/rooms/state?code='+code)).room;assert.equal((await act(b,{type:'fracture',amount:2})).status,200);assert.equal(r.events.at(-1).kind,'fracture');assert.equal(r.events.at(-1).amount,2);
});

test('Covenant starter, solo isolation, effects, incarnation and recoil',async()=>{
 const {STARTER_CARDS,covenantStarter}=await import('../src/starter-v07.js');
 const {existsSync}=await import('node:fs');
 assert.equal(STARTER_CARDS.length,21);
 assert.equal(validateDeck(covenantStarter(),STARTER_CARDS).ok,true);
 for(const d of STARTER_CARDS)for(const f of [d.front,d.warlord].filter(Boolean)){
  assert.ok(f.abilities.every(a=>a.commands[0].v===2));
  for(const path of [f.art,f.background].filter(Boolean))assert.ok(existsSync('public'+path),path);
 }
 let env=setup(),a=client(env),b=client(env);
 await a.request('/api/register','POST',{username:'solo_tester',password:'long-player-password'});
 await b.request('/api/register','POST',{username:'outsider',password:'long-player-password'});
 let decks=(await a.request('/api/decks')).decks;
 let d=decks.find(d=>d.starterVersion===7);assert.ok(d);
 assert.equal((await a.request('/api/decks')).decks.filter(d=>d.starterVersion===7).length,1);
 let bd=(await b.request('/api/decks')).decks.find(d=>d.starterVersion===7);
 let created=await a.request('/api/rooms/solo','POST',{deckId:d.id,mode:'assisted'});assert.equal(created.status,200,JSON.stringify(created.error));
 let r=created.room,code=r.code,seat='A';const own=()=>r.players.find(p=>p.side===seat);
 assert.ok(r.solo);assert.equal(r.controlledSeat,'A');
 assert.equal((await b.request('/api/rooms/join','POST',{code,deckId:bd.id})).status,403);
 assert.equal((await b.request('/api/rooms/state?code='+code+'&seat=B')).status,403);
 assert.equal((await b.request('/api/rooms/inspect?code='+code+'&seat=B')).status,403);
 let originalHand=own().cards.filter(c=>c.zone==='hand').map(c=>c.iid);
 async function act(action,ok=true){let x=await a.request('/api/rooms/action','POST',{code,seat,version:r.version,action});assert.equal(x.status,ok?200:400,x.error);if(ok)r=x.room;return x}
 async function switchSeat(s){seat=s;r=(await a.request('/api/rooms/state?code='+code+'&seat='+s)).room;assert.equal(r.controlledSeat,s)}
 async function place(cid,slot){let c=own().cards.find(c=>c.zone==='hand'&&c.cid===cid);if(!c){let i=(await a.request('/api/rooms/inspect?code='+code+'&seat='+seat)).cards.find(c=>c.cid===cid);await act({type:'take',iid:i.iid});c=i}await act({type:'move',iid:c.iid,zone:'field',slot});return c.iid}
 await switchSeat('B');assert.equal(own().handCount,6);assert.ok(own().cards.filter(c=>c.zone==='hand').every(c=>!originalHand.includes(c.iid)));await act({type:'rotate',iid:originalHand[0]},false);
 let enemy=await place('covenant-imp','B-FL');await switchSeat('A');
 for(let i=0;i<3;i++)await act({type:'phase'});
 let imp=await place('covenant-imp','A-FL'),serpent=await place('covenant-serpent','A-FC');
 await act({type:'assist',iid:imp,index:0});assert.equal(own().cards.find(c=>c.iid===imp).power,1500);
 await act({type:'assist',iid:imp,index:0},false);
 await act({type:'rank',value:3});await act({type:'mana',value:8});
 let cmd=own().cards.find(c=>c.zone==='commander').iid;
 await act({type:'assist',iid:cmd,index:0,target:imp});assert.equal(own().cards.find(c=>c.iid===imp).power,2000);
 let soul=own().cards.find(c=>c.cid==='covenant-vigor').iid;
 await act({type:'assist',iid:soul,index:0,target:imp});assert.equal(own().cards.find(c=>c.iid===imp).power,3000);assert.equal(own().cards.find(c=>c.iid===soul).zone,'soul');
 await act({type:'assist',iid:soul,index:0,target:imp},false);
 await act({type:'incarnate',iid:cmd,slot:'A-FR'});assert.equal(own().cards.find(c=>c.iid===cmd).form,'warlord');assert.equal(own().cards.find(c=>c.iid===cmd).rotation,0);
 await act({type:'defeatWarlord',iid:cmd});assert.equal(own().cards.find(c=>c.iid===cmd).zone,'commander');assert.equal(own().cards.filter(c=>c.zone==='soul').length,5);
 await act({type:'incarnate',iid:cmd,slot:'A-FR'},false);
 let witness=await place('covenant-imp','A-FR'),ritual=own().cards.find(c=>c.zone==='sealed').iid;
 await act({type:'assist',iid:ritual,index:0,target:enemy});assert.equal(own().cards.find(c=>c.iid===serpent).zone,'grave');assert.equal(own().cards.find(c=>c.iid===ritual).zone,'grave');assert.equal(r.players.find(p=>p.side==='B').cards.find(c=>c.iid===enemy).zone,'grave');
 for(let i=0;i<3;i++)await act({type:'phase'});assert.equal(own().cards.find(c=>c.iid===imp).power,1000);
 await switchSeat('B');assert.equal(r.active,own().id);
});

test('automatic solo: opening Souls, mulligan, recharge, turn switching and combat',async()=>{
 const env=setup(),a=client(env);await a.request('/api/register','POST',{username:'auto_tester',password:'long-player-password'});
 const d=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===7);
 let result=await a.request('/api/rooms/solo','POST',{deckId:d.id,mode:'automatic'});assert.equal(result.status,200,result.error);
 let r=result.room,code=r.code,seat='A';const own=()=>r.players.find(p=>p.side===seat);
 async function view(s){seat=s;r=(await a.request('/api/rooms/state?code='+code+'&seat='+s)).room}
 async function act(action,ok=true){let x=await a.request('/api/rooms/action','POST',{code,seat,version:r.version,action});assert.equal(x.status,ok?200:400,x.error);if(ok)r=x.room;return x}
 assert.equal(r.phase,'Mulligan');for(let p of r.players){let souls=p.cards.filter(c=>c.zone==='soul');assert.equal(souls.length,6);assert.ok(souls.every(c=>c.cid&&!c.faceDown))}
 let replace=own().cards.find(c=>c.zone==='hand').iid;await act({type:'replaceHand',ids:[replace]});assert.ok(!own().cards.some(c=>c.iid===replace&&c.zone==='hand'));assert.equal(own().handCount,6);
 await act({type:'keepHand'},false);
 await view('B');await act({type:'keepHand'});await view(r.decisionSeat);assert.equal(r.phase,'Recharge');
 const first=seat;
 await act({type:'charge',iid:own().cards.find(c=>c.zone==='hand').iid});assert.equal(own().mana,1);assert.equal(own().cards.filter(c=>c.zone==='mana').length,1);assert.equal(own().handCount,6);
 await act({type:'charge',iid:own().cards.find(c=>c.zone==='hand').iid});assert.equal(own().mana,2);
 await act({type:'charge',iid:own().cards.find(c=>c.zone==='hand').iid},false);
 await act({type:'phase'});assert.equal(r.phase,'Main');await act({type:'phase'});assert.notEqual(r.decisionSeat,first);await view(r.decisionSeat);assert.equal(r.phase,'Draw');await act({type:'draw'});assert.equal(r.phase,'Recharge');assert.equal(own().handCount,7);
 // Set up an isolated legal breach attack to test the response and ordered fracture.
 const store=env.ROOMS.get(code).s,s=await store.get('state'),pa=s.players.find(p=>p.side==='A'),pb=s.players.find(p=>p.side==='B');
 let attacker=pa.cards.find(c=>c.cid==='covenant-imp');attacker.zone='field';attacker.slot='X-C';attacker.faceDown=false;attacker.rotation=0;attacker.newly=false;attacker.power=9000;attacker.critical=1;
 s.phase='Battle';s.active=pa.id;s.pendingAttack=null;s.response=null;s.optionalAuto=null;let next=pb.cards.filter(c=>c.zone==='soul').sort((a,b)=>a.order-b.order)[0].iid;await store.put('state',s);
 await view('A');assert.ok(r.legal.attacks[attacker.iid].targets.includes('soul'));await act({type:'attack',iid:attacker.iid,target:'soul'});if(r.pendingAttack?.stage==='guard'){await view('B');await act({type:'guard',ids:[]})}
 assert.equal(r.players.find(p=>p.side==='B').cards.find(c=>c.iid===next).zone,'lost');assert.equal(r.players.find(p=>p.side==='B').cards.filter(c=>c.zone==='soul').length,5);
 assert.ok(r.events.some(e=>e.kind==='fracture'));await view('B');await act({type:'move',iid:next,zone:'soul'},false);
});

test('0.11: breach assault bypasses front row, sacrifices hand Guards, and generates spend-first Mana',async()=>{
 const env=setup(),a=client(env);await a.request('/api/register','POST',{username:'breach_tester',password:'long-player-password'});
 const d=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96);
 let result=await a.request('/api/rooms/solo','POST',{deckId:d.id,mode:'automatic'});assert.equal(result.status,200,result.error);
 let r=result.room,code=r.code,seat='A';const store=env.ROOMS.get(code).s;
 async function view(s){seat=s;r=(await a.request('/api/rooms/state?code='+code+'&seat='+s)).room}
 async function act(action,ok=true){let x=await a.request('/api/rooms/action','POST',{code,seat,version:r.version,action});assert.equal(x.status,ok?200:400,x.error);if(ok)r=x.room;return x}
 async function drain(){for(let n=0;r.response&&n<20;n++){await view(r.decisionSeat);await act({type:'pass'})}assert.equal(r.response,null)}
 const state=await store.get('state'),pa=state.players[0],pb=state.players[1];
 function card(p,cid,zone,slot){let c=p.cards.find(c=>c.cid==='hx096-'+cid&&c.zone!=='field'&&c.zone!=='mana');Object.assign(c,{zone,slot:slot||null,faceDown:false,rotation:0,newly:false});return c}
 let attacker=card(pa,'imp','field','X-C'),other=card(pa,'watcher','field','X-L'),front=card(pb,'sentinel','field','B-FC'),fielder=card(pb,'imp','field','B-FL'),handGuard=card(pb,'watcher','hand');
 attacker.power=9000;pa.mana=pb.mana=0;pa.ownTurns=pb.ownTurns=2;pa.mulligan=pb.mulligan=true;state.phase='Battle';state.active=pa.id;state.pendingAttack=null;state.response=null;state.optionalAuto=null;await store.put('state',state);
 await view('A');assert.ok(r.legal.attacks[attacker.iid].targets.includes('soul'));await act({type:'attack',iid:attacker.iid,target:'soul'});await view('B');
 assert.equal(r.legal.handOnly,true);assert.ok(r.legal.guard.includes(handGuard.iid));assert.ok(!r.legal.guard.includes(fielder.iid));await act({type:'guard',ids:[fielder.iid]},false);await act({type:'guard',ids:[handGuard.iid]});await drain();
 let b=r.players.find(p=>p.side==='B');assert.equal(b.cards.find(c=>c.iid===handGuard.iid).zone,'grave');assert.equal(b.cards.find(c=>c.iid===front.iid).zone,'field');assert.equal(b.cards.filter(c=>c.zone==='lost').length,1);
 let s=await store.get('state');s.active=pb.id;s.phase='Battle';s.response=null;s.pendingAttack=null;let p=s.players[0],core=card(p,'runner','mana');p.rank=2;await store.put('state',s);await view('B');await act({type:'phase'});await view('A');
 let owner=()=>r.players.find(p=>p.side==='A');assert.equal(owner().breachMana,2);assert.equal(owner().mana,3);await act({type:'draw'});await act({type:'promote'});assert.equal(owner().breachMana,1);assert.equal(owner().mana,2);assert.equal(owner().cards.find(c=>c.iid===core.iid).rotation,0);
});

test('0.11: normal guarding sacrifices both field and hand support even on a failed block',async()=>{
 const env=setup(),a=client(env);await a.request('/api/register','POST',{username:'guard_tester',password:'long-player-password'});
 const deck=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96);let r=(await a.request('/api/rooms/solo','POST',{deckId:deck.id,mode:'automatic'})).room,code=r.code,seat='A';
 const store=env.ROOMS.get(code).s,s=await store.get('state'),[pa,pb]=s.players;
 function locate(p,cid,zone,slot,power){let c=p.cards.find(c=>c.cid==='hx096-'+cid);Object.assign(c,{zone,slot:slot||null,rotation:0,faceDown:false,newly:false});if(power)c.power=power;return c}
 let attacker=locate(pa,'imp','field','A-FC',9000),defender=locate(pb,'imp','field','B-FC'),guard=locate(pb,'watcher','field','B-FL'),hand=locate(pb,'sentinel','hand');s.phase='Battle';s.active=pa.id;pa.mana=pb.mana=0;await store.put('state',s);
 async function view(v){seat=v;r=(await a.request('/api/rooms/state?code='+code+'&seat='+v)).room}
 async function act(action){let q=await a.request('/api/rooms/action','POST',{code,seat,version:r.version,action});assert.equal(q.status,200,q.error);r=q.room}
 await view('A');await act({type:'attack',iid:attacker.iid,target:defender.iid});await view('B');assert.ok(r.legal.guard.includes(guard.iid));assert.ok(r.legal.guard.includes(hand.iid));assert.ok(!r.legal.guard.includes(defender.iid));await act({type:'guard',ids:[guard.iid,hand.iid]});
 while(r.response){await view(r.decisionSeat);await act({type:'pass'})}
 let b=r.players.find(p=>p.side==='B');for(let c of [guard,hand,defender])assert.equal(b.cards.find(x=>x.iid===c.iid).zone,'grave');assert.ok(r.events.find(e=>e.kind==='guardSacrifices').cards.length>=2);
});

test('0.11: paid two-card draw, Sealed summon HASTE and Sealed field ability',async()=>{
 const env=setup(),a=client(env);await a.request('/api/register','POST',{username:'sealed_tester',password:'long-player-password'});
 const deck=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96);let r=(await a.request('/api/rooms/solo','POST',{deckId:deck.id,mode:'automatic'})).room,code=r.code,seat='A';
 const store=env.ROOMS.get(code).s,s=await store.get('state'),[pa,pb]=s.players;
 function loc(p,id,zone,slot){let c=p.cards.find(c=>c.cid==='hx096-'+id&&c.zone!=='mana');Object.assign(c,{zone,slot:slot||null,faceDown:zone==='sealed',rotation:0,newly:false});return c}
 let draw=loc(pa,'rekindle','hand'),core=loc(pa,'runner','mana');pa.rank=3;pa.mana=1;pa.ownTurns=2;pb.mana=0;s.phase='Main';s.active=pa.id;await store.put('state',s);
 async function view(v){seat=v;r=(await a.request('/api/rooms/state?code='+code+'&seat='+v)).room}
 async function act(action){let q=await a.request('/api/rooms/action','POST',{code,seat,version:r.version,action});assert.equal(q.status,200,q.error);r=q.room}
 async function drain(){while(r.response){await view(r.decisionSeat);await act({type:'pass'})}await view('A')}
 let own=()=>r.players.find(p=>p.side==='A');await view('A');let h=own().handCount;let choice=r.legal.abilities.find(x=>x.iid===draw.iid);assert.equal(choice.cost,1);await act({type:'ability',iid:draw.iid,index:choice.index,target:choice.target});await drain();assert.equal(own().handCount,h+1);assert.equal(own().mana,0);
 let t=await store.get('state'),p=t.players[0],op=t.players[1];loc(p,'imp','field','A-FL');loc(p,'sentinel','field','A-FC');loc(p,'serpent','field','A-FR');let sealed=p.cards.find(c=>c.cid==='hx096-revenge');let enemy=loc(op,'imp','field','X-C');p.mana=5;p.breachMana=5;await store.put('state',t);await view('A');
 choice=r.legal.abilities.find(x=>x.iid===sealed.iid);assert.equal(choice.cost,3);await act({type:'ability',iid:sealed.iid,index:choice.index,target:choice.target});await drain();
 assert.equal(own().cards.find(c=>c.iid===sealed.iid).zone,'field');assert.ok(own().cards.find(c=>c.iid===sealed.iid).newly);assert.ok(r.events.some(e=>e.kind==='breach'));
 choice=r.legal.abilities.find(x=>x.iid===sealed.iid&&x.target===enemy.iid);assert.ok(choice,'Sealed Unit ACT must work after summoning');assert.equal(choice.cost,2);await act({type:'ability',iid:sealed.iid,index:choice.index,target:enemy.iid});await drain();assert.equal(r.players.find(p=>p.side==='B').cards.find(c=>c.iid===enemy.iid).zone,'grave');assert.equal(own().cards.find(c=>c.iid===sealed.iid).zone,'field');
 await act({type:'phase'});assert.equal(r.phase,'Battle');assert.ok(r.legal.attacks[sealed.iid]?.targets.includes('soul'));
});

test('0.11: persisted music admin controls, upload, permissions, and ranged playback',async()=>{
 const {musicRequest}=await import('../src/music.js');const s=new Storage(),admin={role:'admin'},player={role:'player'};
 const req=(url,method='GET',data,headers={})=>new Request('https://hexxan.test'+url,{method,headers,body:data});
 const get=async(url,user)=>{let r=await musicRequest(req(url),s,user);return {status:r.status,...await r.json()}};
 const post=async(d,user=admin)=>{let r=await musicRequest(req('/api/admin/music','POST',JSON.stringify(d),{'Content-Type':'application/json'}),s,user);return {status:r.status,...await r.json()}};
 assert.equal((await get('/api/music',null)).status,401);assert.equal((await get('/api/admin/music',player)).status,403);
 assert.equal((await get('/api/music',player)).tracks.length,1);
 let bytes=new Uint8Array(200000);bytes.set([73,68,51,3]);for(let i=4;i<bytes.length;i++)bytes[i]=i%256;
 const upload=(user,replace='')=>musicRequest(req('/api/admin/music/upload?name=Test'+replace,'POST',bytes,{'Content-Type':'audio/mpeg'}),s,user);
 assert.equal((await upload(player)).status,403);let result=await upload(admin);assert.equal(result.status,200);let list=await result.json(),track=list.tracks[1];
 let range=await musicRequest(req(track.url,'GET',undefined,{Range:'bytes=95998-96005'}),s,player);assert.equal(range.status,206);assert.equal(range.headers.get('Content-Range'),'bytes 95998-96005/200000');assert.deepEqual(new Uint8Array(await range.arrayBuffer()),bytes.slice(95998,96006));
 assert.equal((await post({action:'settings',mode:'shuffle',volume:.12})).mode,'shuffle');assert.equal((await get('/api/music',player)).volume,.12);
 assert.equal((await post({action:'move',id:track.id,direction:'up'})).tracks[0].id,track.id);
 assert.equal((await post({action:'edit',id:track.id,name:'Disabled',enabled:false})).tracks[0].enabled,false);assert.equal((await get('/api/music',player)).tracks.length,1);assert.equal((await musicRequest(req(track.url),s,player)).status,404);
 result=await upload(admin,'&replace='+track.id);assert.equal(result.status,200);assert.equal((await result.json()).tracks[0].id,track.id);assert.equal((await post({action:'delete',id:track.id})).tracks.length,1);assert.equal((await s.list({prefix:'music:bytes:'})).size,0);
});

test('0.11.2: two independent online sessions continuously synchronize join, mulligan, turn changes and field state',async()=>{
 const {createRoomSync}=await import('../public/room-sync.js');
 const env=setup(),a=client(env),b=client(env),stranger=client(env);
 const ua=(await a.request('/api/register','POST',{username:'online_host',password:'long-player-password'})).user;
 const ub=(await b.request('/api/register','POST',{username:'online_guest',password:'long-player-password'})).user;
 await stranger.request('/api/register','POST',{username:'online_stranger',password:'long-player-password'});
 const da=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96),db=(await b.request('/api/decks')).decks.find(d=>d.starterVersion===96);
 let created=await a.request('/api/rooms/create','POST',{deckId:da.id,mode:'automatic'},ua.id);assert.equal(created.status,200);const code=created.room.code;
 const waitFor=async(fn,msg)=>{let end=Date.now()+2500;while(!fn()){if(Date.now()>end)assert.fail(msg);await new Promise(r=>setTimeout(r,10))}};
 function peer(c,user,initial){
  let peer={state:initial,status:null,reads:0,unchanged:0,failNext:false,busy:false};
  peer.sync=createRoomSync({intervalMs:18,retryBaseMs:15,maxRetryMs:70,timeoutMs:500,getContext:()=>({code,seat:peer.state.controlledSeat,version:peer.state.version,currentVersion:peer.state.version,accountId:user.id,busy:peer.busy}),
   request:async(ctx,signal)=>{peer.reads++;if(peer.failNext){peer.failNext=false;throw Object.assign(Error('simulated dropped request'),{status:503})}let r=await c.request('/api/rooms/state?code='+code+'&seat='+ctx.seat+'&since='+ctx.version,'GET',undefined,user.id);if(r.status!==200)throw Object.assign(Error(r.error),{status:r.status,data:r});if(r.unchanged)peer.unchanged++;return r},
   apply:r=>{peer.state=r},onStatus:s=>{peer.status=s.kind}});
  peer.action=async action=>{peer.busy=true;peer.sync.pause();try{let result=await c.request('/api/rooms/action','POST',{code,seat:peer.state.controlledSeat,version:peer.state.version,action},user.id);assert.equal(result.status,200,result.error);peer.state=result.room;return result}finally{peer.busy=false;peer.sync.resume()}};
  return peer;
 }
 const host=peer(a,ua,created.room);let guest;
 try{
  host.sync.start();await waitFor(()=>host.status==='connected','waiting host must connect');assert.equal(host.state.players.length,1);await waitFor(()=>host.unchanged>0,'idle reads return unchanged payload');
  host.failNext=true;await waitFor(()=>host.status==='retrying','transient read failure should retry');
  let joined=await b.request('/api/rooms/join','POST',{code,deckId:db.id},ub.id);assert.equal(joined.status,200);guest=peer(b,ub,joined.room);guest.sync.start();
  await waitFor(()=>host.state.players.length===2&&host.state.phase==='Mulligan','host must see guest join even after failed poll');
  assert.equal(host.state.controlledSeat,'A');assert.equal(guest.state.controlledSeat,'B');
  assert.ok(host.state.players.find(p=>p.id===ub.id).cards.every(c=>!['hand','deck','sealed'].includes(c.zone)));
  assert.ok(guest.state.players.find(p=>p.id===ua.id).cards.every(c=>!['hand','deck','sealed'].includes(c.zone)));
  assert.equal((await stranger.request('/api/rooms/state?code='+code+'&since='+host.state.version)).status,403);
  // Both users may confirm at exactly the same board revision.
  await Promise.all([host.action({type:'keepHand'}),guest.action({type:'keepHand'})]);await waitFor(()=>host.state.version===guest.state.version&&host.state.phase==='Recharge'&&guest.state.phase==='Recharge','both must see simultaneous mulligan complete');
  let active=host.state.active===ua.id?host:guest,other=active===host?guest:host;
  const self=()=>active.state.players.find(p=>p.side===active.state.controlledSeat);
  const mana=self().cards.find(c=>c.zone==='hand');await active.action({type:'charge',iid:mana.iid});
  await waitFor(()=>other.state.version===active.state.version,'charge must propagate');
  assert.equal(other.state.players.find(p=>p.id===self().id).mana,self().mana);
  await active.action({type:'phase'});await waitFor(()=>other.state.phase==='Main','Main must propagate');
  const summon=Object.entries(active.state.legal.slots).find(([,v])=>v.type==='summon');
  if(summon){let [iid,legal]=summon;await active.action({type:'summon',iid,slot:legal.slots[0]});
   // The starter has no legal initial reactive counters with zero Mana, so resolution is immediate.
   await waitFor(()=>other.state.version===active.state.version,'summon update must propagate');
   assert.ok(other.state.players.find(p=>p.id===self().id).cards.some(c=>c.iid===iid&&c.zone==='field'));
  }
  await active.action({type:'phase'});await waitFor(()=>other.state.version===active.state.version,'turn transfer must propagate');
  assert.equal(other.state.active,active.state.active);assert.equal(other.state.turn,active.state.turn);
  let snapshot=await b.request('/api/rooms/state?code='+code+'&since='+guest.state.version,'GET',undefined,ub.id);
  assert.equal(snapshot.unchanged,true);assert.equal(snapshot.room,undefined);
  assert.equal((await b.request('/api/rooms/state?code='+code,'GET',undefined,ua.id)).code,'ACCOUNT_CHANGED');
  let bad=await b.request('/api/rooms/action','POST',{code,version:guest.state.version,action:{type:'phase'}},ua.id);assert.equal(bad.status,409);assert.equal(bad.code,'ACCOUNT_CHANGED');
 }finally{host.sync.stop();guest?.sync.stop()}
});

test('0.11.2: a second authenticated room client sees actual field placement and rotation using conditional state reads',async()=>{
 const env=setup(),a=client(env),b=client(env);
 const ua=(await a.request('/api/register','POST',{username:'online_field_a',password:'long-player-password'})).user;
 const ub=(await b.request('/api/register','POST',{username:'online_field_b',password:'long-player-password'})).user;
 const da=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96),db=(await b.request('/api/decks')).decks.find(d=>d.starterVersion===96);
 let r=(await a.request('/api/rooms/create','POST',{deckId:da.id,mode:'manual'},ua.id)).room,code=r.code;
 let joined=await b.request('/api/rooms/join','POST',{code,deckId:db.id},ub.id);assert.equal(joined.status,200);let guest=joined.room;
 r=(await a.request('/api/rooms/state?code='+code+'&since='+r.version,'GET',undefined,ua.id)).room;assert.equal(r.players.length,2);
 let card=r.players[0].cards.find(c=>c.zone==='hand');
 let move=await a.request('/api/rooms/action','POST',{code,version:r.version,action:{type:'move',iid:card.iid,zone:'field',slot:'A-FL'}},ua.id);assert.equal(move.status,200);r=move.room;
 let update=await b.request('/api/rooms/state?code='+code+'&since='+guest.version,'GET',undefined,ub.id);assert.equal(update.room.version,r.version);guest=update.room;assert.ok(guest.players[0].cards.some(c=>c.iid===card.iid&&c.slot==='A-FL'));
 assert.equal((await b.request('/api/rooms/state?code='+code+'&since='+guest.version,'GET',undefined,ub.id)).unchanged,true);
 let rotate=await a.request('/api/rooms/action','POST',{code,version:r.version,action:{type:'rotate',iid:card.iid}},ua.id);assert.equal(rotate.status,200);
 update=await b.request('/api/rooms/state?code='+code+'&since='+guest.version,'GET',undefined,ub.id);assert.equal(update.room.players[0].cards.find(c=>c.iid===card.iid).rotation,90);
});

async function combatFixture(name){
 const env=setup(),a=client(env),b=client(env);
 const ua=(await a.request('/api/register','POST',{username:name+'_a',password:'long-player-password'})).user;
 const ub=(await b.request('/api/register','POST',{username:name+'_b',password:'long-player-password'})).user;
 const da=(await a.request('/api/decks')).decks.find(d=>d.starterVersion===96),db=(await b.request('/api/decks')).decks.find(d=>d.starterVersion===96);
 let r=(await a.request('/api/rooms/create','POST',{deckId:da.id,mode:'automatic'})).room,code=r.code;
 assert.equal((await b.request('/api/rooms/join','POST',{code,deckId:db.id})).status,200);
 const store=env.ROOMS.get(code).s,s=await store.get('state'),[pa,pb]=s.players;
 for(const p of s.players){p.mulligan=true;p.ownTurns=3;p.mana=0;p.breachMana=0}
 s.active=pa.id;s.phase='Battle';s.response=null;s.pendingAttack=null;s.optionalAuto=null;
 const locate=(p,cid,zone,slot,extra={})=>{let c=p.cards.find(c=>c.cid==='hx096-'+cid&&!['field','mana','guarding'].includes(c.zone));assert.ok(c,cid);Object.assign(c,{zone,slot:slot||null,faceDown:zone==='sealed',rotation:0,newly:false},extra);return c};
 const save=async()=>{s.version++;await store.put('state',s)};
 const view=async side=>(await (side==='A'?a:b).request('/api/rooms/state?code='+code)).room;
 const act=async(side,action,status=200)=>{let snap=await view(side);let result=await (side==='A'?a:b).request('/api/rooms/action','POST',{code,version:snap.version,action});assert.equal(result.status,status,result.error);return result.room};
 return {a,b,ua,ub,store,s,pa,pb,locate,save,view,act};
}

test('0.11.4: cross-row Rank I attack on tapped Rank III, unlimited Guard, synchronized power and grave event',async()=>{
 const {s,pa,pb,locate,save,view,act}=await combatFixture('combat114');
 const atk=locate(pa,'imp','field','A-BL',{power:6000}),exhausted=locate(pa,'watcher','field','A-FL',{rotation:90});
 const target=locate(pb,'knight','field','B-FL',{rotation:90}),back=locate(pb,'runner','field','B-BR'),tapped=locate(pb,'imp','field','B-FC',{rotation:90});
 const handGuards=['watcher','sentinel','imp','serpent'].map(id=>locate(pb,id,'hand'));
 await save();let r=await view('A');assert.ok(r.legal.attacks[atk.iid]);assert.ok(r.legal.attacks[atk.iid].targets.includes(target.iid));assert.ok(!r.legal.attacks[atk.iid].targets.includes(back.iid));assert.ok(!r.legal.attacks[atk.iid].targets.includes('soul'));assert.ok(!r.legal.attacks[exhausted.iid]);
 await act('A',{type:'attack',iid:atk.iid,target:back.iid},400);
 r=await act('A',{type:'attack',iid:atk.iid,target:target.iid});assert.equal(r.pendingAttack.power,6000);
 let defending=await view('B');assert.equal(defending.pendingAttack.power,6000);assert.equal(defending.decisionSeat,'B');assert.equal(defending.pendingAttack.target,target.iid);assert.ok(!defending.legal.guard.includes(tapped.iid));assert.ok(!defending.legal.guard.includes(target.iid));
 const ids=[back.iid,...handGuards.map(c=>c.iid)];assert.ok(ids.every(id=>defending.legal.guard.includes(id)));assert.ok(defending.legal.guardCapacity>=5);
 await act('B',{type:'guard',ids:[ids[0],ids[0]]},400);
 r=await act('B',{type:'guard',ids});assert.equal(r.pendingAttack,null);
 let b=r.players.find(p=>p.side==='B');for(let id of [...ids,target.iid])assert.equal(b.cards.find(c=>c.iid===id).zone,'grave');
 assert.equal(r.events.find(e=>e.kind==='blockCards').cards.length,5);assert.equal(r.events.find(e=>e.kind==='guardSacrifices').cards.length,5);
 assert.ok(r.events.find(e=>e.kind==='destroy').cards.some(c=>c.iid===target.iid&&c.slot==='B-FL'));
 assert.equal((await view('A')).players[1].cards.find(c=>c.iid===target.iid).zone,'grave');
});

test('0.11.4: eight physical Mana cores skip Recharge; temporary Breach bonus does not',async()=>{
 const {s,pa,locate,save,view,act,store}=await combatFixture('mana114');
 pa.rank=4;s.phase='Draw';pa.breachMana=1;pa.mana=8;
 for(let i=0;i<7;i++)locate(pa,i<4?'imp':'watcher','mana');
 const charge=locate(pa,'runner','hand');await save();
 let r=await act('A',{type:'draw'});assert.equal(r.phase,'Recharge');
 r=await act('A',{type:'charge',iid:charge.iid});assert.equal(r.phase,'Main');assert.equal(r.players[0].cards.filter(c=>c.zone==='mana').length,8);
 let next=await store.get('state');next.phase='Draw';next.version++;await store.put('state',next);
 r=await act('A',{type:'draw'});assert.equal(r.phase,'Main');assert.ok(r.events.some(e=>e.version===r.version&&e.kind==='phase'&&e.title==='MAIN'));assert.ok(!r.events.some(e=>e.version===r.version&&e.title==='RECHARGE'));
});

test('0.11.4: ordinary, Sealed and Incarnation placements skip opponent BLITZ, but ACT still permits it',async()=>{
 const {s,pa,pb,locate,save,view,act,store}=await combatFixture('summon114');
 s.phase='Main';pa.rank=3;pa.mana=6;pa.breachMana=6;pb.rank=2;pb.mana=3;pb.breachMana=3;
 const summon=locate(pa,'imp','hand'),reflex=locate(pb,'reflex','hand');
 locate(pb,'imp','field','B-FL');locate(pb,'watcher','field','B-FC');await save();
 let r=await act('A',{type:'summon',iid:summon.iid,slot:'A-BL'});assert.equal(r.response,null);assert.equal(r.players[0].cards.find(c=>c.iid===summon.iid).zone,'field');
 let ability=r.legal.abilities.find(x=>x.iid===summon.iid);assert.ok(ability);
 r=await act('A',{type:'ability',iid:ability.iid,index:ability.index,target:ability.target});assert.ok(r.response);
 let def=await view('B');assert.ok(def.legal.abilities.some(x=>x.iid===reflex.iid),'opponent genuinely has a legal BLITZ');
 r=await act('B',{type:'pass'});while(r.response)r=await act(r.decisionSeat,{type:'pass'});
 let t=await store.get('state'),p=t.players[0];p.mana=9;p.breachMana=9;
 locate(p,'watcher','field','A-FL');locate(p,'sentinel','field','A-FC');locate(p,'serpent','field','A-FR');
 const sealed=p.cards.find(c=>c.zone==='sealed');t.version++;await store.put('state',t);
 r=await view('A');ability=r.legal.abilities.find(x=>x.iid===sealed.iid);assert.ok(ability);
 r=await act('A',{type:'ability',iid:sealed.iid,index:ability.index,target:ability.target});assert.equal(r.response,null);assert.equal(r.players[0].cards.find(c=>c.iid===sealed.iid).zone,'field');
 t=await store.get('state');p=t.players[0];const right=p.cards.find(c=>c.slot==='A-FR');right.zone='hand';right.slot=null;right.rotation=0;p.mana=3;p.breachMana=3;t.version++;await store.put('state',t);
 r=await view('A');const commander=p.cards.find(c=>c.zone==='commander');assert.ok(r.legal.slots[commander.iid]?.slots.includes('A-FR'));
 r=await act('A',{type:'incarnation',iid:commander.iid,slot:'A-FR'});assert.equal(r.response,null);assert.equal(r.players[0].cards.find(c=>c.iid===commander.iid).form,'warlord');
});
