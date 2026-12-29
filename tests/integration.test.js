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
