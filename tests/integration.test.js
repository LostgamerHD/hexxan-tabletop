import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{Hub,DuelRoom} from '../src/worker.js';
import {SEED,starter} from '../src/seed.js';
import {validateDeck,parseDeck,formatDeck} from '../public/rules.js';
class Storage{
 constructor(){this.m=new Map()}
 async get(k){return this.m.has(k)?structuredClone(this.m.get(k)):undefined}
 async put(k,v){this.m.set(k,structuredClone(v))}
 async delete(k){return this.m.delete(k)}
 async list({prefix='',limit=Infinity}={}){return new Map([...this.m].filter(([k])=>k.startsWith(prefix)).slice(0,limit).map(([k,v])=>[k,structuredClone(v)]))}
 async transaction(fn){let backup=structuredClone(this.m);try{return await fn(this)}catch(e){this.m=backup;throw e}}
}
function namespace(Class,env){let instances=new Map();return {idFromName:x=>x,get:id=>{if(!instances.has(id)){let ctx={storage:new Storage(),blockConcurrencyWhile:fn=>fn()};instances.set(id,new Class(ctx,env))}return instances.get(id)}}}
function setup(){let env={ADMIN_SETUP_KEY:'test-secret-long-key',ASSETS:{fetch:async()=>new Response('asset')}};env.HUB=namespace(Hub,env);env.ROOMS=namespace(DuelRoom,env);return env}
function client(env){let cookie='';return {async request(path,method='GET',data){let res=await worker.fetch(new Request('https://hexxan.test'+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method==='GET'?{}:{Origin:'https://hexxan.test','Content-Type':'application/json'})},body:method==='GET'?undefined:JSON.stringify(data||{})}),env);let s=res.headers.get('set-cookie');if(s)cookie=s.split(';')[0];let out;try{out=await res.json()}catch{out={}}return {status:res.status,...out}}}}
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
 let replace=own().cards.find(c=>c.zone==='hand').iid;await act({type:'mulligan',ids:[replace]});assert.ok(!own().cards.some(c=>c.iid===replace&&c.zone==='hand'));assert.equal(own().handCount,6);
 await act({type:'mulligan',ids:[]},false);
 await view('B');await act({type:'mulligan',ids:[]});await view(r.decisionSeat);assert.equal(r.phase,'Recharge');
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
