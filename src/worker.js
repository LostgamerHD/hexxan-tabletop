import {SEED,starter,EXPANSION_09} from './seed.js';
import {STARTER_CARDS,covenantStarter} from './starter-v07.js';
import {HEXXAN_096_CARDS,HEXXAN_096_PLANS,hexxanStarter} from './starter-v096.js';
import {isCombat,linkedPairs,adjacent,suggestedTargets,SOUL_WARD} from '../public/battle.js';
import {rebalanceDraw,hasHaste,grantSealedHaste} from './card-update.js';
import {musicRequest} from './music.js';
import {validateDeck,FAMILIES} from '../public/rules.js';
const JSON_HEADERS={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...extra}});
const fail=(msg,status=400)=>json({error:msg},status);
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const random=(n=24)=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const derive=async(p,s)=>{let k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(s),iterations:100000,hash:'SHA-256'},k,256))};
const safeEq=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const clean=(v,n=100)=>String(v??'').trim().slice(0,n);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const cookie=req=>req.headers.get('Cookie')?.match(/(?:^|;\s*)hx_session=([a-f0-9]{64})/)?.[1];
const publicUser=u=>({id:u.id,username:u.username,displayName:u.displayName,bio:u.bio||'',role:u.role,avatar:u.avatarVersion?'/api/avatar?id='+u.id+'&v='+u.avatarVersion:''});
const body=async(req,limit=15_000_000)=>{const len=Number(req.headers.get('content-length')||0);if(len>limit)throw Error('Request too large');let text=await req.text();if(text.length>limit)throw Error('Request too large');return JSON.parse(text||'{}')};
function sessionCookie(req,token,maxAge){return 'hx_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(new URL(req.url).protocol==='https:'?'; Secure':'')}
async function internal(stub,path,data){return stub.fetch(new Request('https://internal'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}))}
function parseAvatar(value){if(value==='')return null;if(typeof value!=='string')throw Error('Invalid avatar');let m=value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error('Choose a PNG, JPEG or WebP profile picture');let bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));if(bytes.length<16||bytes.length>90000)throw Error('Profile picture must be below 90 KB after compression');let signature=(start,arr)=>arr.every((x,i)=>bytes[start+i]===x);let ok=m[1]==='image/png'?signature(0,[137,80,78,71,13,10,26,10]):m[1]==='image/jpeg'?signature(0,[255,216,255]):signature(0,[82,73,70,70])&&signature(8,[87,69,66,80]);if(!ok)throw Error('Invalid image signature');return {mime:m[1],bytes:bytes.buffer}}
const secretOk=(req)=>{let origin=req.headers.get('Origin');return !origin||origin===new URL(req.url).origin};
export default {async fetch(req,env){let u=new URL(req.url);try{
 if(u.pathname==='/api/version'&&req.method==='GET')return json({build:'0.11.4',duelProtocol:3});
 if(u.pathname.startsWith('/api/')){if(!['GET','HEAD'].includes(req.method)&&!secretOk(req))return fail('Invalid origin',403);let hub=env.HUB.get(env.HUB.idFromName('main-v1'));return await hub.fetch(req)}
 if(/^\/atelier(?:\.html)?\/?$/i.test(decodeURIComponent(u.pathname))){let hub=env.HUB.get(env.HUB.idFromName('main-v1')),r=await hub.fetch(new Request(new URL('/api/me',u),{headers:req.headers}));if(!r.ok||((await r.json()).user?.role!=='admin'))return new Response('Administrator access required',{status:403})}
 let assetReq=u.pathname==='/'?new Request(new URL('/index.html',u),req):req;let r=await env.ASSETS.fetch(assetReq);let h=new Headers(r.headers);if(u.pathname==='/'||/\.html$/i.test(u.pathname)){h.set('Cache-Control','no-cache, max-age=0, must-revalidate')}h.set('X-Content-Type-Options','nosniff');h.set('X-Frame-Options','SAMEORIGIN');h.set('Referrer-Policy','same-origin');return new Response(r.body,{status:r.status,headers:h});
 }catch(e){console.error('worker',e.message);return fail('Request failed',500)}}};
export class Hub{
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.s=ctx.storage;this.ready=ctx.blockConcurrencyWhile(async()=>{if(!await this.s.get('initialized')){for(const c of SEED)await this.s.put('card:'+c.id,c);await this.s.put('initialized',true)}if(!await this.s.get('covenant-v07')){for(const c of STARTER_CARDS)if(!await this.s.get('card:'+c.id))await this.s.put('card:'+c.id,c);await this.s.put('covenant-v07',true)}if(!await this.s.get('expansion-09')){for(const c of EXPANSION_09){if(!await this.s.get('card:'+c.id))await this.s.put('card:'+c.id,c)}await this.s.put('expansion-09',true)}if(!await this.s.get('starter-v096')){for(const c of HEXXAN_096_CARDS)await this.s.put('card:'+c.id,c);await this.s.put('starter-v096',true)}if(!await this.s.get('starter-v101')){for(const c of HEXXAN_096_CARDS)await this.s.put('card:'+c.id,c);await this.s.put('starter-v101',true)}if(!await this.s.get('rules-v110')){let known=new Set([...SEED,...STARTER_CARDS,...HEXXAN_096_CARDS].map(c=>c.id));for(let [key,c] of await this.s.list({prefix:'card:'})){let changed=known.has(c.id)&&rebalanceDraw(c);if(grantSealedHaste(c))changed=true;if(changed){c.revision=(c.revision||0)+1;await this.s.put(key,c)}}await this.s.put('rules-v110',true)}})}
 async auth(req){let t=cookie(req);if(!t)return null;let session=await this.s.get('session:'+await hash(t));if(!session||session.expires<Date.now())return null;return this.s.get('user:'+session.uid)}
 async catalog(){return [...(await this.s.list({prefix:'card:'})).values()].filter(c=>!c.archived)}
 async session(req,u){let t=random(32);await this.s.put('session:'+await hash(t),{uid:u.id,expires:Date.now()+7*86400000});return json({user:publicUser(u) },200,{'Set-Cookie':sessionCookie(req,t,604800)})}
 async throttle(key,max=12){const t=Date.now(),k='rate:'+key;let r=await this.s.get(k)||{until:0,n:0};if(r.until<t)r={until:t+600000,n:0};if(r.n>=max)return false;r.n++;await this.s.put(k,r);return true}
 async fetch(req){await this.ready;try{const u=new URL(req.url),p=u.pathname,m=req.method;
 if(p==='/api/asset'&&m==='GET'){let id=u.searchParams.get('id');if(!/^[a-f0-9]{32}$/.test(id||''))return fail('Not found',404);let meta=await this.s.get('asset:'+id);if(!meta)return fail('Not found',404);let bytes=new Uint8Array(meta.size),offset=0;for(let i=0;i<meta.count;i++){let part=await this.s.get('asset:'+id+':'+i);if(!part)return fail('Missing asset',404);bytes.set(new Uint8Array(part),offset);offset+=part.byteLength}return new Response(bytes,{headers:{'Content-Type':meta.mime,'Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}})}
 if(p==='/api/avatar'&&m==='GET'){let id=u.searchParams.get('id'),v=u.searchParams.get('v');if(!/^[a-f0-9]{32}$/.test(id||'')||!/^[a-f0-9]{16}$/.test(v||''))return fail('Not found',404);let avatar=await this.s.get('avatar:'+id);if(!avatar||avatar.version!==v)return fail('Not found',404);return new Response(avatar.bytes,{headers:{'Content-Type':avatar.mime,'Cache-Control':'public,max-age=60','X-Content-Type-Options':'nosniff'}})}
 if(p==='/api/register'&&m==='POST'){let d=await body(req,4000),username=clean(d.username,30).toLowerCase(),password=String(d.password||'');if(!/^[a-z0-9_]{3,24}$/.test(username)||password.length<10||password.length>128)return fail('Username: 3–24 letters/numbers/underscore. Password: 10–128 characters.');if(!await this.throttle('register:'+clean(req.headers.get('CF-Connecting-IP')||'local'),15))return fail('Try again later',429);let salt=random(16),digest=await derive(password,salt);let uid=random(16);let admin=!!this.env.ADMIN_SETUP_KEY&&safeEq(String(d.setupKey||''),this.env.ADMIN_SETUP_KEY);let user={id:uid,username,displayName:username,role:'player',salt,digest,bio:''};let created=await this.s.transaction(async t=>{if(await t.get('username:'+username))return false;if(admin&&!await t.get('admin-created')){user.role='admin';await t.put('admin-created',true)}else if(d.setupKey)return false;await t.put('username:'+username,uid);await t.put('user:'+uid,user);return true});if(!created)return fail('Name unavailable or administrator setup key invalid/already used',409);return this.session(req,user)}
 if(p==='/api/login'&&m==='POST'){let d=await body(req,4000),username=clean(d.username,24).toLowerCase(),pw=String(d.password||'');if(pw.length>128||!await this.throttle('login-ip:'+clean(req.headers.get('CF-Connecting-IP')||'local'),35)||!await this.throttle('login-user:'+username,15))return fail('Try again later',429);let id=await this.s.get('username:'+username),user=id&&await this.s.get('user:'+id);let digest=await derive(pw,user?.salt||'dummy_random_salt');if(!user||!safeEq(digest,user.digest))return fail('Invalid credentials',401);return this.session(req,user)}
 let user=await this.auth(req);if(!user)return fail('Login required',401);
 // This header is only a tab's expected identity, never an authentication token.
 // A cookie login overwritten by a second normal tab must not silently control its seat.
 let expected=req.headers.get('X-Hexxan-Account');if(expected&&expected!==user.id)return json({error:'This browser session is signed into a different account. Use a separate browser profile or private window.',code:'ACCOUNT_CHANGED'},409);
 if(p==='/api/music'||p==='/api/music/stream'||p.startsWith('/api/admin/music')){return await musicRequest(req,this.s,user)}
 if(p==='/api/me'&&m==='GET')return json({user:publicUser(user)});
 if(p==='/api/logout'&&m==='POST'){let t=cookie(req);if(t)await this.s.delete('session:'+await hash(t));return json({ok:true},200,{'Set-Cookie':sessionCookie(req,'',0)})}
 if(p==='/api/profile'&&m==='POST'){let d=await body(req,135000),avatar=d.avatar===undefined?undefined:parseAvatar(d.avatar);if(avatar!==undefined&&!await this.throttle('avatar:'+user.id,30))return fail('Too many image changes. Try again later.',429);user=await this.s.transaction(async t=>{let current=await t.get('user:'+user.id);current.displayName=clean(d.displayName,40)||current.username;current.bio=clean(d.bio,500);if(avatar===null){delete current.avatarVersion;await t.delete('avatar:'+current.id)}else if(avatar!==undefined){current.avatarVersion=random(8);await t.put('avatar:'+current.id,{...avatar,version:current.avatarVersion})}await t.put('user:'+current.id,current);return current});return json({user:publicUser(user)})}
 if(p==='/api/catalog'&&m==='GET')return json({cards:await this.catalog()});
 if(p==='/api/starter'&&m==='GET')return json({deck:hexxanStarter(u.searchParams.get('variant')||'weave'),variants:HEXXAN_096_PLANS});
 if(p==='/api/decks'&&m==='GET'){let prefix='deck:'+user.id+':';await this.s.transaction(async t=>{const key='starter-v096:'+user.id;if(await t.get(key))return;let existing=await t.list({prefix,limit:50});if(existing.size<=48){for(const variant of ['weave','rupture']){let id=random(16);await t.put(prefix+id,{...hexxanStarter(variant),id,updated:Date.now(),starterVersion:96})}}await t.put(key,true)});await this.s.transaction(async t=>{let k='starter-v07:'+user.id;if(await t.get(k))return;if((await t.list({prefix,limit:50})).size>=50)return;let id=random(16);await t.put(prefix+id,{...covenantStarter(),id,updated:Date.now(),starterVersion:7});await t.put(k,true)});await this.s.transaction(async t=>{const k='starter-v101:'+user.id;if(await t.get(k))return;let existing=await t.list({prefix,limit:50});if(existing.size<=48){for(const variant of ['weave','rupture']){let id=random(16);await t.put(prefix+id,{...hexxanStarter(variant),name:'0.10.1 — '+(variant==='weave'?'Chain Weave':'Rupture'),id,updated:Date.now(),starterVersion:101})}}await t.put(k,true)});return json({decks:[...(await this.s.list({prefix})).values()]})}
 if(p==='/api/decks'&&m==='POST'){let d=await body(req,50000),deck=d.deck;if(!deck||!deck.sections||!['commander','main','soul','sealed'].every(k=>Array.isArray(deck.sections[k])&&deck.sections[k].length<=50&&deck.sections[k].every(e=>e&&typeof e.id==='string'&&int(e.count,1,50))))return fail('Invalid deck data');let cat=await this.catalog(),validation=validateDeck(deck,cat);let id=typeof deck.id==='string'&&/^[a-f0-9]{32}$/.test(deck.id)?deck.id:random(16);let key='deck:'+user.id+':'+id;if(!await this.s.get(key)&&(await this.s.list({prefix:'deck:'+user.id+':',limit:50})).size>=50)return fail('Maximum 50 saved decks');let saved={id,name:clean(deck.name,80)||'Untitled deck',sections:Object.fromEntries(['commander','main','soul','sealed'].map(k=>[k,deck.sections[k]])),updated:Date.now()};await this.s.put(key,saved);return json({deck:saved,validation})}
 if(p==='/api/decks/delete'&&m==='POST'){let d=await body(req,1000);await this.s.delete('deck:'+user.id+':'+clean(d.id,32));return json({ok:true})}
 if(p.startsWith('/api/admin/')){if(user.role!=='admin')return fail('Administrator only',403);
 if(p==='/api/admin/catalog'&&m==='GET')return json({cards:[...(await this.s.list({prefix:'card:'})).values()]});
 if(p==='/api/admin/card'&&m==='POST'){let d=await body(req),c=await this.normalizeCard(d.card);let old=await this.s.get('card:'+c.id);c.revision=(old?.revision||0)+1;await this.s.put('card:'+c.id,c);return json({card:c})}
 if(p==='/api/admin/archive'&&m==='POST'){let d=await body(req,1000),c=await this.s.get('card:'+clean(d.id,100));if(!c)return fail('Card not found',404);c.archived=!!d.archived;await this.s.put('card:'+c.id,c);return json({ok:true})}
 return fail('Unknown admin action',404)}
 if(['/api/rooms/create','/api/rooms/join','/api/rooms/solo'].includes(p)&&m==='POST'){let d=await body(req,5000),deck=await this.s.get('deck:'+user.id+':'+clean(d.deckId,32));if(!deck)return fail('Save a valid deck first');let cat=await this.catalog(),v=validateDeck(deck,cat);if(!v.ok)return fail(v.errors.join(' · '));let solo=p.endsWith('/solo'),creating=solo||p.endsWith('/create'),deckB=solo?await this.s.get('deck:'+user.id+':'+clean(d.deckBId||d.deckId,32)):null;if(solo&&(!deckB||!validateDeck(deckB,cat).ok))return fail('Choose a legal second deck');let code=creating?random(5).toUpperCase():clean(d.code,10).toUpperCase();if(!/^[A-F0-9]{10}$/.test(code))return fail('Invalid room code');let room=this.env.ROOMS.get(this.env.ROOMS.idFromName(code));return internal(room,creating?'/create':'/join',{code,user:publicUser(user),deck,solo,deckB,catB:solo?cat.filter(c=>Object.values(deckB.sections).flat().some(e=>e.id===c.id)):[],cat:cat.filter(c=>Object.values(deck.sections).flat().some(e=>e.id===c.id)),mode:['assisted','automatic'].includes(d.mode)?d.mode:'manual'})}
 if((p==='/api/rooms/state'||p==='/api/rooms/inspect')&&m==='GET'||p==='/api/rooms/action'&&m==='POST'){let d=m==='POST'?await body(req,20000):{code:u.searchParams.get('code'),seat:u.searchParams.get('seat'),since:u.searchParams.get('since')};let code=clean(d.code,10).toUpperCase();if(!/^[A-F0-9]{10}$/.test(code))return fail('Invalid room code');let room=this.env.ROOMS.get(this.env.ROOMS.idFromName(code));return internal(room,m==='POST'?'/action':p.endsWith('/inspect')?'/inspect':'/state',{...d,uid:user.id,profile:publicUser(user)})}
 return fail('Not found',404);
 }catch(e){console.error('hub',e.message);return fail(clean(e.message,200)||'Request failed',400)}}
 async saveAsset(value){if(!value)return '';if(typeof value!=='string')throw Error('Invalid image');if(/^\/assets\/[a-zA-Z0-9_.-]+$/.test(value))return value;if(/^\/api\/asset\?id=[a-f0-9]{32}$/.test(value)){let id=value.slice(-32);if(!await this.s.get('asset:'+id))throw Error('Unknown image asset');return value}
 let m=value.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error('Images must be PNG, JPEG, WebP or GIF');let data=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));if(data.length>3_000_000)throw Error('Image exceeds 3 MB; compress it before publishing');let id=random(16),count=Math.ceil(data.length/100000);for(let i=0;i<count;i++)await this.s.put('asset:'+id+':'+i,data.slice(i*100000,(i+1)*100000).buffer);await this.s.put('asset:'+id,{size:data.length,count,mime:m[1]});return '/api/asset?id='+id}
 async normalizeCard(c){if(!c||!FAMILIES.includes(c.family)||!c.front||typeof c.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(c.id))throw Error('Invalid card identity');let result={id:c.id,family:c.family,archived:!!c.archived,allowedAffinities:Array.isArray(c.allowedAffinities)?c.allowedAffinities.slice(0,6).map(x=>clean(x,40)):[]};
 for(const k of c.family==='Commander'?['front','warlord']:['front']){let f=c[k];if(!f||!clean(f.name,80)||!int(Number(f.rank),1,4)||!int(Number(f.mana),0,8)||!int(Number(f.power),0,50000)||!int(Number(f.guard),0,50000)||!int(Number(f.critical),1,2))throw Error('Invalid '+k+' statistics');let out={name:clean(f.name,80),affinity:clean(f.affinity,40)||'Neutral',species:clean(f.species,80),rank:Number(f.rank),mana:Number(f.mana),power:Number(f.power),guard:Number(f.guard),critical:Number(f.critical),ports:Array.isArray(f.ports)?f.ports.filter(x=>['↖','↑','↗','←','→','↙','↓','↘'].includes(x)):[],footer:clean(f.footer,80),notes:clean(f.notes,2000),abilities:[],keywordIds:Array.isArray(f.keywordIds)?f.keywordIds.slice(0,40).map(x=>clean(x,100)):[],monochrome:f.monochrome!==false,layout:f.layout&&JSON.stringify(f.layout).length<12000?f.layout:undefined};
 for(let a of (Array.isArray(f.abilities)?f.abilities.slice(0,20):[])){let commands=Array.isArray(a.commands)?a.commands.filter(x=>x&&['draw','power','guard','ready','exhaust','fracture','move','destroy','weaken','ritual'].includes(x.op)).slice(0,8).map(x=>({op:x.op,amount:int(x.amount,0,5000)?x.amount:0,target:['own-field','enemy-field'].includes(x.target)?x.target:'self',zone:x.zone==='hand'?'hand':'grave',...(x.v===2?{v:2,linked:!!x.linked,sourceLinked:!!x.sourceLinked,targetLinked:!!x.targetLinked,breach:!!x.breach,maxRank:int(x.maxRank,1,4)?x.maxRank:undefined,affinity:clean(x.affinity,40)}:{})})):[];out.abilities.push({id:clean(a.id,100),trigger:clean(a.trigger,30),text:clean(a.text,2400),structured:a.structured!==false,event:clean(a.event,50),condition:clean(a.condition,80),conditionValue:clean(a.conditionValue,80),cost:clean(a.cost,50),costAmount:int(a.costAmount,0,8)?a.costAmount:0,target:clean(a.target,80),effect:clean(a.effect,80),amount:int(a.amount,0,5000)?a.amount:0,duration:clean(a.duration,80),parameter:clean(a.parameter,80),limit:int(a.limit,1,4)?a.limit:1,commands})}
 out.art=await this.saveAsset(f.art||'');out.background=await this.saveAsset(f.background||'');out.render=await this.saveAsset(f.render||'');result[k]=out}
 if(c.family==='Commander'){result.incarnation=c.incarnation&&JSON.stringify(c.incarnation).length<3000?c.incarnation:{};result.warlord.affinity=result.front.affinity}
 if(c.family.startsWith('Sealed')){result.pattern={};for(const p of ['FL','FC','FR','BL','BR'])result.pattern[p]=['Witness','Vessel'].includes(c.pattern?.[p])?c.pattern[p]:'';result.vesselAffinity=clean(c.vesselAffinity,40);result.vesselRank=int(c.vesselRank,1,4)?c.vesselRank:1;result.witnessAffinity=clean(c.witnessAffinity,40)}
 result.keywords=Array.isArray(c.keywords)?c.keywords.slice(0,50).map(k=>({id:clean(k.id,100),name:clean(k.name,80),description:clean(k.description,500),weight:Number(k.weight)||0})):[];grantSealedHaste(result);return result}
}
const ZONES=['deck','hand','field','commander','mana','grave','banished','soul','lost','sealed','guarding'];
const slotsFor=side=>['FL','FC','FR','BL','BR'].map(x=>side+'-'+x).concat(['X-L','X-C','X-R']);
const fieldSlots=new Set([...slotsFor('A'),...slotsFor('B')]);
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function createPlayer(user,deck,cat,side){let map=new Map(cat.map(c=>[c.id,c])),cards=[],order=0;for(const [sec,entries] of Object.entries(deck.sections))for(let e of entries)for(let n=0;n<e.count;n++){let c=map.get(e.id);if(!c)throw Error('Invalid catalog snapshot');cards.push({iid:random(12),cid:e.id,owner:user.id,zone:sec==='main'?'deck':sec,faceDown:sec==='main'||sec==='sealed',rotation:0,slot:null,form:'front',power:c.front.power,guard:c.front.guard,critical:c.front.critical,order:order++})}
 let deckCards=shuffle(cards.filter(c=>c.zone==='deck'));deckCards.forEach((c,i)=>{c.order=i;if(i<6){c.zone='hand';c.rotation=0;c.faceDown=false}});return {id:user.id,name:user.displayName,avatar:user.avatar||'',side,rank:1,mana:0,breachMana:0,rankedTurn:0,incarnated:false,handCount:6,cards,catalog:cat}}
function visible(state,uid){let players=state.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar||'',side:p.side,rank:p.rank,mana:p.mana,breachMana:p.breachMana||0,incarnated:p.incarnated,handCount:p.cards.filter(c=>c.zone==='hand').length,deckCount:p.cards.filter(c=>c.zone==='deck').length,sealedCount:p.cards.filter(c=>c.zone==='sealed').length,cards:p.cards.filter(c=>c.zone!=='deck'&&(p.id===uid||!['hand','sealed'].includes(c.zone))).map(c=>p.id!==uid&&c.faceDown?{iid:c.iid,owner:c.owner,zone:c.zone,slot:c.slot,rotation:c.rotation,faceDown:true,order:c.order}:c)}));
 let known=new Set(players.flatMap(p=>p.cards.map(c=>c.cid).filter(Boolean)));let catalog=state.players.flatMap(p=>p.catalog).filter(c=>known.has(c.id));return {engineVersion:'0.11.4',duelProtocol:3,solo:!!state.soloOwner,controlledSeat:state.players.find(p=>p.id===uid)?.side||'A',code:state.code,mode:state.mode,version:state.version,players,catalog:[...new Map(catalog.map(c=>[c.id,c])).values()],active:state.active,phase:state.phase,turn:state.turn,winner:state.winner||null,events:(state.events||[]).slice(-32),pendingAttack:publicAttack(state),legal:state.mode==='automatic'?automaticLegal(state,state.players.find(p=>p.id===uid)):null,response:state.response?{priority:state.response.priority,count:state.response.stack.length}:null,decisionSeat:state.mode==='automatic'?state.players.find(p=>p.id===decisionOwner(state))?.side:null,log:state.log.slice(-30)}}
function publicAttack(s){
 const a=s.pendingAttack;if(!a)return null;
 const p=s.players.find(x=>x.id===a.owner),op=s.players.find(x=>x.id===a.targetOwner);
 if(!p||!op)return a;
 const src=findCard(p,a.iid),sup=findCard(p,a.support),target=findCard(op,a.target);
 return {...a,power:fieldUnit(p,src)?src.power+(fieldUnit(p,sup)?sup.power:0):0,targetPower:a.target==='soul'?(SOUL_WARD[op.rank]||0):fieldUnit(op,target)?target.power:0};
}
const phases=['Standby','Draw','Recharge','Main','Battle','End'];
export class DuelRoom{
 constructor(ctx,env){this.s=ctx.storage;this.env=env}
 async fetch(req){try{let d=await body(req,10_000_000),p=new URL(req.url).pathname;
 return await this.s.transaction(async t=>{let s=await t.get('state');if(p==='/create'){if(s)return fail('Room code collision, try again',409);let player=createPlayer(d.user,d.deck,d.cat,'A');s={code:d.code,mode:d.mode,players:[player],active:player.id,phase:'Standby',turn:1,version:1,winner:null,log:['Room created. Waiting for opponent.']};if(d.solo){s.soloOwner=d.user.id;s.players.push(createPlayer({id:random(16),displayName:d.user.displayName+' · Seat B',avatar:d.user.avatar},d.deckB,d.catB,'B'));s.log=['Private solo practice. You control both seats.']}if(s.mode==='automatic'&&s.players.length===2)initAutomatic(s);await t.put('state',s);return json({room:visible(s,d.user.id)})}
 if(!s)return fail('Room not found',404);
 if(p==='/join'){if(s.soloOwner)return fail('Private solo room',403);let exists=s.players.find(x=>x.id===d.user.id);if(exists){if(updateRoomProfile(exists,d.user)){s.version++;await t.put('state',s)}return json({room:visible(s,d.user.id)})};if(s.players.length>=2)return fail('Room is full',409);s.players.push(createPlayer(d.user,d.deck,d.cat,'B'));s.version++;s.log.push(d.user.displayName+' joined.');if(s.mode==='automatic')initAutomatic(s);await t.put('state',s);return json({room:visible(s,d.user.id)})}
 let player=s.soloOwner?(s.soloOwner===d.uid?s.players.find(x=>x.side===(d.seat==='B'?'B':'A')):null):s.players.find(x=>x.id===d.uid);if(!player)return fail('Not a room member',403);if(p==='/state'){
  if(updateRoomProfile(player,d.profile)){s.version++;await t.put('state',s)}
  // Authorization and current profile are checked before the unchanged response.
  if(d.since!==null&&d.since!==undefined&&d.since!==''&&Number.isSafeInteger(Number(d.since))&&Number(d.since)===s.version)return json({unchanged:true,code:s.code,version:s.version,controlledSeat:player.side,players:s.players.length});
  return json({room:visible(s,player.id)})
 };if(p==='/inspect'&&s.mode==='automatic')return fail('Deck order is hidden in automatic mode',403);if(p==='/inspect')return json({cards:player.cards.filter(c=>c.zone==='deck').sort((a,b)=>a.order-b.order).map(c=>({...c,name:definition(player,c)?.front.name})),version:s.version});
 if(p!=='/action')return fail('Not found',404);if(s.winner)return fail('Duel has ended');if(s.players.length<2)return fail('Wait for a second player');
 // Both opening hands are independent. If the opponent's confirmation advanced
 // the global version, accept a still-pending legal mulligan without a needless
 // second click; automaticAction validates ownership and selected hand cards.
 const independentOpening=s.mode==='automatic'&&s.phase==='Mulligan'&&!player.mulligan&&Number.isSafeInteger(d.version)&&d.version>=2&&d.version<s.version&&['mulligan','keepHand','replaceHand'].includes(d.action?.type);
 if(d.version!==s.version&&!independentOpening)return json({error:'Board changed; refresh and retry',room:visible(s,player.id)},409);
 let a=d.action||{};if(a.type==='keepHand')a={type:'mulligan',ids:[]};if(a.type==='replaceHand')a={type:'mulligan',ids:a.ids};if(a.type==='mulligan'&&s.mode!=='automatic')return fail('Mulligan is only supported in Automatic rooms. Create a new Automatic room.');let before=visualState(s),cue=null,message;if(s.mode==='automatic'){let result=automaticAction(s,player,a);message=result.message;cue=result.events}else if(a.type==='battleCue'){let result=battleCue(s,player,a);message=result.message;cue=result.event}else{message=applyAction(s,player,a);if(a.type==='phase'||a.type==='concede')s.pendingAttack=null}updateRoomProfile(player,d.profile);s.version++;let cues=[...(Array.isArray(cue)?cue:cue?[cue]:[]),...(Array.isArray(cue)||!cue?visualDiff(before,s,a,player):[])];s.events=[...(s.events||[]),...cues.map((event,i)=>({...event,version:s.version,id:s.version+':'+i}))].slice(-32);s.log.push(message);if(s.log.length>60)s.log=s.log.slice(-60);await t.put('state',s);return json({room:visible(s,player.id)})});
 }catch(e){return fail(clean(e.message,200)||'Invalid action',400)}}
}
function updateRoomProfile(p,u){if(!u||u.id!==p.id)return false;let avatar=u.avatar||'',name=u.displayName;if((p.avatar||'')===avatar&&p.name===name)return false;p.avatar=avatar;p.name=name;return true}
function visualState(s){return {cards:new Map(s.players.flatMap(p=>p.cards).filter(c=>c.zone==='field').map(c=>[c.iid,{iid:c.iid,owner:c.owner,slot:c.slot,form:c.form,down:c.faceDown,rotation:c.rotation,power:c.power,guard:c.guard}])),souls:new Map(s.players.map(p=>[p.id,p.cards.filter(c=>c.zone==='soul').length]))}}
function visualDiff(before,s,a,p){let after=visualState(s),events=[];for(let [id,c] of after.cards){let old=before.cards.get(id);if(!old)events.push({kind:c.form==='warlord'?'incarnate':'summon',iid:id,slot:c.slot,owner:c.owner});else if(old.form!==c.form)events.push({kind:c.form==='warlord'?'incarnate':'defeat',iid:id,slot:c.slot,owner:c.owner});else if(old.slot!==c.slot)events.push({kind:'maneuver',iid:id,slot:c.slot,from:old.slot,owner:c.owner});else if(old.rotation!==c.rotation||old.down!==c.down)events.push({kind:'card',iid:id,slot:c.slot,owner:c.owner});if(old&&c.power!==old.power)events.push({kind:c.power>old.power?'buff':'debuff',iid:id,slot:c.slot,owner:c.owner,amount:Math.abs(c.power-old.power)});}const destroyed=[];for(let [id,c] of before.cards)if(!after.cards.has(id)){let next=s.players.find(p=>p.id===c.owner)?.cards.find(x=>x.iid===id);if(next?.zone==='grave')destroyed.push({iid:id,slot:c.slot,owner:c.owner});else events.push({kind:'departure',slot:c.slot,owner:c.owner,iid:id})}if(destroyed.length)events.push({kind:'destroy',cards:destroyed});for(let [id,n] of after.souls){let lost=(before.souls.get(id)??n)-n;if(lost>0)events.push({kind:'fracture',owner:id,amount:lost})}if(a.type==='shuffle'||(a.type==='mulligan'&&a.ids?.length))events.push({kind:'shuffle',owner:p.id});else if(a.type==='readyAll')events.push({kind:'ready',owner:p.id});else if(!events.length&&['draw','move','take','rotate','flip'].includes(a.type))events.push({kind:a.type==='draw'?'draw':'card',owner:p.id});return events.slice(0,20)}
function battleCue(s,p,a){
 let kind=a.kind,op=s.players.find(x=>x.id!==p.id);
 if(!op)throw Error('Opponent is not present');
 if(Date.now()-(p.lastCue||0)<350)throw Error('Wait a moment before another battle cue');
 if(kind==='declare'){
  let source=findCard(p,a.iid),target=a.target==='soul'?null:findCard(op,a.target),support=a.support?findCard(p,a.support):null;
  if(!source||source.zone!=='field'||source.faceDown||!isCombat(source,definition(p,source)))throw Error('Choose your face-up combat unit');
  if(a.target!=='soul'&&(!target||target.zone!=='field'))throw Error('Choose an opposing field card or Soul');
  if(a.support&&(!support||support===source||support.zone!=='field'||support.faceDown||!isCombat(support,definition(p,support))))throw Error('Choose a different face-up friendly combat unit');
  let event={kind:'attack',owner:p.id,iid:source.iid,slot:source.slot,target:target?.iid||'soul',targetSlot:target?.slot||null,targetOwner:op.id,support:support?.iid||null,supportSlot:support?.slot||null};
  s.pendingAttack={...event,declaredVersion:s.version+1};p.lastCue=Date.now();return {event,message:p.name+': declared '+(support?'a Link Attack':'an attack')+'. (Manual resolution.)'}
 }
 if(!['hit','guard'].includes(kind))throw Error('Unknown battle cue');
 let pending=s.pendingAttack;if(!pending||pending.owner!==p.id)throw Error('Declare your attack first');
 let event={...pending,kind};delete event.declaredVersion;s.pendingAttack=null;p.lastCue=Date.now();return {event,message:p.name+': marked the attack '+(kind==='hit'?'as a hit':'as guarded')+'. (Visual cue only.)'}
}
const findCard=(p,id)=>p.cards.find(c=>c.iid===id);
const definition=(p,c)=>p?.catalog.find(x=>x.id===c?.cid);
const destroyCheck=(c,z)=>{if(c.zone==='commander'&&z!=='field')throw Error('Commander can only move to the Arena');};
function moveCard(s,p,c,z,slot,top=false){if(!ZONES.includes(z))throw Error('Unknown zone');if(c.zone==='lost'&&z!=='lost')throw Error('Fractured Soul is permanently unavailable');if(z==='field'){if(!fieldSlots.has(slot)||!slotsFor(p.side).includes(slot))throw Error('Invalid field slot');if(s.players.some(x=>x.cards.some(k=>k!==c&&k.zone==='field'&&k.slot===slot)))throw Error('Slot occupied')}else slot=null;let def=definition(p,c);if(def.family==='Commander'&&!['commander','field'].includes(z))throw Error('Commander belongs in Commander zone or Arena');if(z==='commander'&&def.family!=='Commander')throw Error('Only Commander can occupy that zone');if(z==='commander'&&c.form==='warlord'){clearBonus(c);c.form='front';c.rotation=0;p.incarnated=true;c.power=def.front.power;c.guard=def.front.guard;c.critical=def.front.critical}if(z!=='field')clearBonus(c);c.zone=z;c.slot=slot;if(z==='hand')c.rotation=0;c.faceDown=['deck','sealed'].includes(z);c.order=top?Math.min(0,...p.cards.filter(x=>x.zone===z).map(x=>x.order))-1:Math.max(0,...p.cards.filter(x=>x.zone===z).map(x=>x.order))+1}
function drawCards(p,n){let cards=p.cards.filter(x=>x.zone==='deck').sort((a,b)=>a.order-b.order).slice(0,n);for(let c of cards){c.zone='hand';c.rotation=0;c.faceDown=false}return cards.length}
function fracture(p,n){let c=p.cards.filter(x=>x.zone==='soul').sort((a,b)=>a.order-b.order).slice(0,n);for(let x of c)x.zone='lost';return c.length}
export function applyAction(s,p,a){let c=a.iid&&findCard(p,a.iid),name=c?definition(p,c)?.front.name:'card',lead=p.name+': ';
 switch(a.type){
 case 'draw':return lead+'drew '+drawCards(p,Math.max(1,Math.min(5,Number(a.amount)||1)))+' card(s).';
 case 'take':if(!c||c.zone!=='deck')throw Error('Choose a card from your inspected deck');c.zone='hand';c.rotation=0;c.faceDown=false;return lead+'took a card from deck (manual search).';
 case 'bottom':if(!c||c.zone!=='deck')throw Error('Choose a deck card');c.order=Math.max(...p.cards.filter(x=>x.zone==='deck').map(x=>x.order))+1;return lead+'reordered a deck card.';
 case 'shuffle':{let list=shuffle(p.cards.filter(x=>x.zone==='deck'));list.forEach((c,i)=>c.order=i);return lead+'shuffled deck.'}
 case 'fracture':return lead+'fractured '+fracture(p,Math.min(2,Math.max(1,Number(a.amount)||1)))+' Soul fragment(s).';
 case 'rank':if(!int(a.value,1,4))throw Error('Rank I–IV');p.rank=a.value;return lead+'set Rank '+a.value+'.';
 case 'mana':if(!int(a.value,0,8))throw Error('Mana 0–8');p.mana=a.value;return lead+'set ready mana to '+a.value+'.';
 case 'phase':if(p.id!==s.active)throw Error('Only active player can advance phase');{let i=phases.indexOf(s.phase);if(i===5){for(let pl of s.players)for(let x of pl.cards)clearBonus(x);s.active=s.players.find(x=>x.id!==p.id)?.id||p.id;s.turn++;s.phase=phases[0];let next=s.players.find(x=>x.id===s.active);if(next)next.soulUsed=false}else s.phase=phases[i+1];return lead+'advanced to '+s.phase+'.'}
 case 'concede':s.winner=s.players.find(x=>x.id!==p.id)?.id||null;return lead+'conceded.';
 case 'readyAll':for(let x of p.cards)if(['field','mana','commander','soul'].includes(x.zone))x.rotation=0;return lead+'readied cards.';
 case 'move':if(!c||c.zone==='deck')throw Error('Choose a visible owned card');moveCard(s,p,c,a.zone,a.slot,!!a.top);return lead+'moved a card to '+a.zone+'.';
 case 'rotate':if(!c||c.zone==='deck')throw Error('Choose a card');c.rotation=(c.rotation+90)%360;return lead+'rotated a card.';
 case 'flip':if(!c||c.zone==='deck'||c.zone==='hand')throw Error('Choose a non-deck/hand card');if(definition(p,c).family==='Commander'){if(c.zone!=='field')throw Error('Move Commander to an empty field slot first');let def=definition(p,c);if(!def.warlord)throw Error('Warlord face unavailable');clearBonus(c);c.form=c.form==='warlord'?'front':'warlord';let f=c.form==='warlord'?def.warlord:def.front;c.power=f.power;c.guard=f.guard;c.critical=f.critical;if(c.form==='warlord')p.incarnated=true;return lead+'flipped Commander form (manual).';}c.faceDown=!c.faceDown;return lead+'flipped a card.';
 case 'stats':if(!c||c.zone==='deck'||!int(a.power,0,50000)||!int(a.guard,0,50000)||!int(a.critical,1,2))throw Error('Invalid statistics');c.cvPowerBonus=0;c.power=a.power;c.guard=a.guard;c.critical=a.critical;return lead+'updated card stats.';
 case 'incarnate':return incarnateStarter(s,p,c,a);
 case 'defeatWarlord':if(s.mode!=='assisted'||!c||!['covenant-serph','hx096-serph'].includes(c.cid)||c.form!=='warlord'||c.zone!=='field')throw Error('Choose your Incarnated Warlord');moveCard(s,p,c,'commander');return lead+'Warlord defeated; fractured '+fracture(p,1)+' Soul as recoil.';
 case 'assist':{if(s.mode!=='assisted')throw Error('This is a manual room');if(!c||!['field','hand','soul','commander','sealed'].includes(c.zone)||c.faceDown&&c.zone!=='sealed')throw Error('Ability unavailable');let def=definition(p,c),face=c.form==='warlord'?def.warlord:def.front,ability=face.abilities?.[a.index];if(!ability?.commands?.length)throw Error('No approved executable commands; resolve manually');if(ability.commands[0].v===2)return resolveStarter(s,p,c,def,face,ability,a);let target=findCard(p,a.target);if(ability.cost==='Pay mana'&&p.mana<(ability.costAmount||0))throw Error('Insufficient ready mana');if(ability.cost&& !['None','Pay mana'].includes(ability.cost))throw Error('This cost is manual');
 // Validate every command before mutating; unimplemented conditions and durations are handled by players.
 for(let cmd of ability.commands){if(cmd.target==='own-field'&&(!target||target.zone!=='field'))throw Error('Select your field unit');if(!['draw','power','guard','ready','exhaust','fracture','move'].includes(cmd.op))throw Error('Unsupported approved command')}
 if(ability.cost==='Pay mana')p.mana-=ability.costAmount||0;
 for(let cmd of ability.commands){let x=cmd.target==='own-field'?target:c;switch(cmd.op){case'draw':drawCards(p,Math.min(5,cmd.amount));break;case'fracture':fracture(p,Math.min(2,cmd.amount));break;case'power':x.power=Math.min(50000,x.power+cmd.amount);break;case'guard':x.guard=Math.min(50000,x.guard+cmd.amount);break;case'ready':x.rotation=0;break;case'exhaust':x.rotation=90;break;case'move':moveCard(s,p,x,cmd.zone);break}}
 return lead+'resolved an assisted effect from '+name+'. (Timing and duration are manual.)'}
 default:throw Error('Unknown action');
 }
}

function clearBonus(c){if(c.cvPowerBonus){c.power=Math.max(0,c.power-c.cvPowerBonus);c.cvPowerBonus=0}}
function requireMain(s,p){if(s.active!==p.id||s.phase!=='Main')throw Error('Use this ACT during your own Main phase')}
function fieldUnit(p,c){return c&&c.zone==='field'&&!c.faceDown&&isCombat(c,definition(p,c))}
function rankOf(p,c){let d=definition(p,c);return c.form==='warlord'?p.rank:d.front.rank}
function affinityOf(p,c){let d=definition(p,c);return (c.form==='warlord'?d.warlord:d.front).affinity}
function pairHas(pair,id){return pair.a===id||pair.b===id}
function incarnateStarter(s,p,c,a){
 if(!['assisted','automatic'].includes(s.mode)||!c||!['covenant-serph','hx096-serph'].includes(c.cid)||c.zone!=='commander'||c.form!=='front'||p.incarnated)throw Error('Incarnation unavailable');
 requireMain(s,p);let d=definition(p,c),inc=d.incarnation;
 if(p.rank<inc.minRank||p.mana<inc.mana)throw Error('Requires Rank III and 3 ready mana');
 if(!linkedPairs([p],p.catalog).some(pair=>[pair.a,pair.b].every(i=>affinityOf(p,findCard(p,i))==='Demonic')))throw Error('Control two linked Demonic units');
 if(!['FL','FC','FR'].map(x=>p.side+'-'+x).includes(a.slot))throw Error('Choose an open home front slot');
 moveCard(s,p,c,'field',a.slot);c.form='warlord';c.power=d.warlord.power;c.guard=d.warlord.guard;c.critical=d.warlord.critical;p.mana-=inc.mana;p.incarnated=true;c.rotation=0;return p.name+': Incarnated '+d.warlord.name+'.';
}
function resolveStarter(s,p,c,d,f,a,request,options={}){
 if(!options.reactive&&!options.check)requireMain(s,p);
 let cmd=a.commands[0],family=d.family,spell=family==='Spell',soul=family==='Soul',ritual=family==='Sealed Ritual',sealedUnit=family==='Sealed Unit'&&c.zone==='sealed',commander=family==='Commander';
 if(a.commands.length!==1||a.trigger!==(options.triggered?'AUTO':options.reactive?'BLITZ':'ACT'))throw Error('Unsupported starter script');
 let zone=spell?'hand':soul?'soul':ritual||sealedUnit?'sealed':commander&&c.form==='front'?'commander':'field';
 if(c.zone!==zone||c.faceDown&&zone!=='sealed')throw Error('Ability unavailable in this zone');
 if((spell||ritual||sealedUnit)&&p.rank<f.rank)throw Error('Rank too low');
 if(soul&&p.soulUsed&&!options.prepaid)throw Error('Only one Soul spell per Standby interval');
 if(!options.prepaid&&!spell&&!soul&&!ritual&&!sealedUnit&&c.effectTurns?.[c.form]===s.turn)throw Error('Ability already used this turn');
 let cost=(spell||soul||ritual||sealedUnit?f.mana:0)+(a.cost==='Pay mana'?a.costAmount||0:0);
 if(!options.prepaid&&p.mana<cost)throw Error('Insufficient ready mana');
 let opponent=s.players.find(x=>x.id!==p.id),owner=cmd.target==='enemy-field'?opponent:p,x=cmd.target==='self'?c:findCard(owner,request.target);
 if(cmd.target==='own-field'||cmd.target==='enemy-field'){if(!fieldUnit(owner,x))throw Error('Choose a face-up combat unit');}
 if(['move','destroy','ritual'].includes(cmd.op)&&(!fieldUnit(owner,x)||definition(owner,x).family==='Commander'))throw Error('Choose a non-Warlord unit');
 if(cmd.maxRank&&rankOf(owner,x)>cmd.maxRank)throw Error('Target rank exceeds limit');
 if(cmd.affinity&&affinityOf(owner,x)!==cmd.affinity)throw Error('Incorrect affinity');
 if(cmd.breach&&!x.slot?.startsWith('X-'))throw Error('Target must occupy a breach');
 let pairs=linkedPairs([p],p.catalog);
 if(cmd.minChain||cmd.chainShape){const neighbors=new Map();for(const link of pairs){if(!neighbors.has(link.a))neighbors.set(link.a,new Set());if(!neighbors.has(link.b))neighbors.set(link.b,new Set());neighbors.get(link.a).add(link.b);neighbors.get(link.b).add(link.a)}const seen=new Set();let qualifying=new Set();for(const start of neighbors.keys()){if(seen.has(start))continue;let stack=[start],group=[];seen.add(start);while(stack.length){let cur=stack.pop();group.push(cur);for(const next of neighbors.get(cur)||[]){if(!seen.has(next)){seen.add(next);stack.push(next)}}}if(group.length>=cmd.minChain)for(const id of group)qualifying.add(id)}if(!qualifying.size)throw Error('Requires Chain '+(cmd.minChain||3)+'+: three or more connected friendly units');if(cmd.chainShape){let good=false;for(const id of qualifying){const degree=(neighbors.get(id)||new Set()).size;if(cmd.chainShape==='fork'&&degree>=2)good=true;if(cmd.chainShape==='line'&&degree===2&&[...neighbors.get(id)].some(n=>(neighbors.get(n)||new Set()).size===1))good=true}if(!good)throw Error('Requires a '+cmd.chainShape+' chain shape');}if(cmd.target==='self'&&!qualifying.has(c.iid))throw Error('This unit must be in a Chain '+cmd.minChain+'+');if(cmd.target==='own-field'&&!qualifying.has(x?.iid))throw Error('Target must belong to a Chain '+cmd.minChain+'+')}
 if(cmd.linked&&(!x||x===c||!pairs.some(l=>pairHas(l,c.iid)&&pairHas(l,x.iid))))throw Error('Target must be linked to this unit');
 if(cmd.sourceLinked&&!pairs.some(l=>pairHas(l,c.iid)))throw Error('This unit must be linked');
 if(cmd.targetLinked&&!pairs.some(l=>pairHas(l,x.iid)))throw Error('Target must be linked');
 let vessel;
 if(ritual||sealedUnit){if(s.mode==='automatic'&&p.sealedTurn===s.turn&&!options.prepaid)throw Error('One Sealed play per turn');let positions=['FL','FC','FR'].map(z=>p.cards.find(k=>k.slot===p.side+'-'+z&&fieldUnit(p,k)&&(z!=='FC'||definition(p,k).family!=='Commander')&&affinityOf(p,k)==='Demonic'));vessel=positions[1];if(positions.some(k=>!k)||rankOf(p,vessel)<2)throw Error('Requires Demonic front row: Witness / Rank II+ Vessel / Witness')}
 if(!sealedUnit&&!['draw','power','weaken','move','destroy','ritual','negate'].includes(cmd.op))throw Error('Unsupported starter effect');
 if(cmd.onceDuel&&p.usedNegations?.includes(c.cid))throw Error('This negation is once per duel');if(options.check)return cost;
 if(!options.prepaid){if(s.mode==='automatic')spendMana(p,cost);else p.mana-=cost;}
 if(soul){p.soulUsed=true;c.rotation=90;}else if(!spell&&!ritual&&!sealedUnit)c.effectTurns={...c.effectTurns,[c.form]:s.turn};
 if(cmd.op==='negate'){if(!options.reactive)throw Error('Negation requires a response window');let pending=options.pending;if(!pending||pending.cancelled)throw Error('No unresolved effect to negate');pending.cancelled=true;if(cmd.onceDuel)p.usedNegations=[...(p.usedNegations||[]),c.cid];if(cmd.fractureSelf)moveCard(s,p,c,'lost');}
 if(cmd.op==='draw'){if(drawCards(p,cmd.amount||1)<(cmd.amount||1))s.winner=opponent.id}
 if(cmd.op==='power'||cmd.op==='weaken'){let previous=x.power;x.power=Math.max(0,Math.min(50000,x.power+(cmd.op==='power'?1:-1)*cmd.amount));x.cvPowerBonus=(x.cvPowerBonus||0)+x.power-previous}
 if(cmd.op==='move')moveCard(s,owner,x,cmd.zone);
 if(cmd.op==='destroy'||cmd.op==='ritual'){if(ritual)moveCard(s,p,vessel,'grave');moveCard(s,owner,x,'grave')}
 if(sealedUnit){moveCard(s,p,vessel,'grave');moveCard(s,p,c,'field',p.side+'-FC');c.faceDown=false;c.newly=true;p.sealedTurn=s.turn;}if(spell||ritual)moveCard(s,p,c,'grave');if(ritual)p.sealedTurn=s.turn;
 return p.name+': resolved '+f.name+' ('+cost+' mana).';
}

// Phase 3 authoritative duel rules. Manual and legacy assisted rooms retain their original semantics.
const field=p=>p.cards.filter(c=>fieldUnit(p,c));
const opponentOf=(s,p)=>s.players.find(x=>x.id!==p.id);
const fresh=c=>!!c.newly;
const ready=c=>c.rotation===0&&!fresh(c);
const attackReady=(p,c)=>c.rotation===0&&(!fresh(c)||hasHaste(definition(p,c),c.form));
const vacant=(s,slot)=>!s.players.some(p=>p.cards.some(c=>c.zone==='field'&&c.slot===slot));
const homeSlots=p=>slotsFor(p.side).filter(z=>z.startsWith(p.side+'-'));
const hand=p=>p.cards.filter(c=>c.zone==='hand');
const cores=p=>p.cards.filter(c=>c.zone==='mana');
const maxCores=p=>cores(p).length>=8;
function enterRecharge(s,p,events){s.phase=maxCores(p)?'Main':'Recharge';events.push({kind:'phase',title:s.phase.toUpperCase(),owner:p.id})}
function spendMana(p,n){if(!Number.isInteger(n)||n<0||p.mana<n)throw Error('Insufficient ready mana');let bonus=Math.min(n,p.breachMana||0),r=cores(p).filter(c=>!c.rotation);if(r.length<n-bonus)throw Error('Mana cores unavailable');p.breachMana=(p.breachMana||0)-bonus;r.slice(0,n-bonus).forEach(c=>c.rotation=90);p.mana-=n}
function requiredDraw(s,p,n=1){if(drawCards(p,n)<n)s.winner=opponentOf(s,p).id}
function initAutomatic(s){s.phase='Mulligan';s.first=s.players[crypto.getRandomValues(new Uint8Array(1))[0]%2].id;s.active=s.first;for(let p of s.players){p.mulligan=false;p.ownTurns=0;p.chargeCount=0} }
function autoStart(s,p,events){s.active=p.id;p.ownTurns++;p.chargeCount=0;p.rankedTurn=0;p.maneuverTurn=0;p.soulUsed=false;for(let c of p.cards){if(['field','mana','commander','soul'].includes(c.zone))c.rotation=0;c.newly=false}p.breachMana=field(p).filter(c=>c.slot?.startsWith('X-')).length;p.mana=cores(p).length+p.breachMana;s.phase=p.id===s.first&&p.ownTurns===1?(maxCores(p)?'Main':'Recharge'):'Draw';events.push({kind:'phase',title:'STANDBY',owner:p.id},{kind:'mana',owner:p.id,amount:p.mana},{kind:'phase',title:s.phase.toUpperCase(),owner:p.id})}
function decisionOwner(s){if(s.phase==='Mulligan')return s.players.find(p=>!p.mulligan)?.id;if(s.optionalAuto)return s.optionalAuto.owner;if(s.pendingAttack?.stage==='guard')return s.pendingAttack.targetOwner;if(s.response)return s.response.priority;return s.active}
function scriptFace(p,c){let d=definition(p,c);return c.form==='warlord'?d?.warlord:d?.front}
function scriptChoices(s,p,trigger='ACT',source=null){
 let out=[];for(let c of p.cards){if(source&&c.iid!==source)continue;if(!['hand','soul','commander','field','sealed'].includes(c.zone))continue;
 let d=definition(p,c),f=scriptFace(p,c);for(let [index,a] of (d.family==='Sealed Unit'&&c.zone==='sealed'?[{trigger:'ACT',text:'INTERDIMENSION BREACH — sacrifice the central Vessel and summon this Sealed Unit.',commands:[{v:2,op:'sealedSummon',target:'none'}]}]:(f?.abilities||[])).entries()){
 if(a.trigger!==trigger||(trigger==='AUTO'&&!['BATTLECRY','ON SUMMON','On summon','Summoned'].includes(a.event))||a.commands?.length!==1||a.commands[0].v!==2)continue;
 if(s.response?.stack.some(x=>x.iid===c.iid&&x.index===index)||s.response?.base?.iid===c.iid)continue;if(trigger==='BLITZ'&&a.commands[0].op==='negate'&&!responseTop(s.response))continue;if(d.family==='Soul'&&[...(s.response?.stack||[]),s.response?.base].some(x=>x?.owner===p.id&&definition(p,findCard(p,x.iid))?.family==='Soul'))continue;
 let cmd=a.commands[0],targets=cmd.target==='own-field'?field(p).map(x=>x.iid):cmd.target==='enemy-field'?field(opponentOf(s,p)).map(x=>x.iid):[null];
 for(let target of targets){try{let cost=resolveStarter(s,p,c,d,f,a,{target},{check:true,reactive:trigger==='BLITZ',triggered:trigger==='AUTO'});out.push({type:'ability',iid:c.iid,index,target,cost,label:f.name})}catch{}}
 }}return out
}
function responseTop(r){return r?.stack?.length?r.stack[r.stack.length-1]:r?.base||null}
function guardOptions(s,p){
 let ap=s.pendingAttack,handOnly=ap?.target==='soul'&&ap?.slot?.startsWith('X-');
 let cards=hand(p).filter(c=>definition(p,c).front.guard>0);
 if(!handOnly)cards.push(...field(p).filter(c=>c.iid!==ap?.target&&c.form!=='warlord'&&c.guard>0&&!c.rotation));
 return {guard:cards.map(c=>c.iid),guardCapacity:cards.length,handOnly:!!handOnly};
}
function automaticLegal(s,p){
 let l={actions:[],slots:{},abilities:[],attacks:{},guard:[],mulligan:false,unsupported:[]};
 if(!p||s.players.length<2||s.winner)return l;
 if(s.phase==='Mulligan'){l.mulligan=!p.mulligan;return l}
 if(decisionOwner(s)!==p.id)return l;
 if(s.optionalAuto){l.actions=['passAuto'];l.abilities=scriptChoices(s,p,'AUTO',s.optionalAuto.iid);return l}
 if(s.pendingAttack?.stage==='guard'){Object.assign(l,guardOptions(s,p));l.actions=['guard'];return l}
 if(s.response){l.actions=['pass'];l.abilities=s.response.stack.length<8?scriptChoices(s,p,'BLITZ'):[];return l}
 if(s.phase==='Draw'){l.actions=['draw'];return l}
 if(s.phase==='Recharge'){l.actions=['phase'];if(p.ownTurns>1&&p.rank<4&&!p.rankedTurn&&!p.chargeCount&&p.mana>=1)l.actions.push('promote');if(p.chargeCount<2&&cores(p).length<p.rank*2&&hand(p).length)l.actions.push('charge');return l}
 if(s.phase==='Main'){
 l.actions=['phase'];for(let c of hand(p)){let d=definition(p,c),f=d.front;if(d.family==='Unit'&&f.rank<=p.rank&&f.mana<=p.mana){let placed=field(p).filter(x=>x.zone==='field');let slots=homeSlots(p).filter(z=>vacant(s,z)&&(placed.length?placed.some(x=>adjacent(x.slot,z)):['BL','BR'].includes(z.split('-')[1])));if(slots.length)l.slots[c.iid]={type:'summon',slots,cost:f.mana}}}
 if(p.maneuverTurn!==s.turn)for(let c of field(p).filter(ready)){let slots=slotsFor(p.side).filter(z=>vacant(s,z)&&adjacent(c.slot,z));if(slots.length)l.slots[c.iid]={type:'maneuver',slots,cost:0}}
 let c=p.cards.find(x=>x.zone==='commander'&&['covenant-serph','hx096-serph'].includes(x.cid));if(c&&!p.incarnated&&p.incAttemptTurn!==s.turn&&p.rank>=3&&p.mana>=3&&linkedPairs([p],p.catalog).some(pair=>[pair.a,pair.b].every(i=>affinityOf(p,findCard(p,i))==='Demonic'))){let slots=homeSlots(p).filter(z=>z.includes('-F')&&vacant(s,z));if(slots.length)l.slots[c.iid]={type:'incarnation',slots,cost:3}}
 l.abilities=scriptChoices(s,p);return l
 }
 if(s.phase==='Battle'){l.actions=['phase'];let op=opponentOf(s,p),pairs=linkedPairs([p],p.catalog);for(let c of field(p).filter(c=>attackReady(p,c))){let targets=suggestedTargets(c,p,op);if(targets.length)l.attacks[c.iid]={targets,supports:field(p).filter(x=>x!==c&&x.form!=='warlord'&&attackReady(p,x)&&pairs.some(y=>pairHas(y,c.iid)&&pairHas(y,x.iid))).map(x=>x.iid)}}return l}
 return l
}
function settleAttack(s,events){
 let a=s.pendingAttack,p=s.players.find(x=>x.id===a.owner),op=opponentOf(s,p),src=findCard(p,a.iid),target=findCard(op,a.target),sup=findCard(p,a.support);
 s.pendingAttack=null;
 const finishGuards=()=>{let sacrificed=[];for(const id of a.guardIds||[]){const c=findCard(op,id);if(c&&['guarding','field','hand'].includes(c.zone)&&c.form!=='warlord'){let from=c.slot;moveCard(s,op,c,'grave');sacrificed.push({iid:id,slot:from})}}if(sacrificed.length)events.push({kind:'guardSacrifices',owner:op.id,cards:sacrificed,targetSlot:a.targetSlot});};
 const finishSupport=()=>{if(sup&&['field','hand'].includes(sup.zone)&&sup.form!=='warlord'){moveCard(s,p,sup,'grave');events.push({kind:'linkSacrifice',owner:p.id,iid:sup.iid,slot:a.supportSlot})}};
 if(!fieldUnit(p,src)||(a.target!=='soul'&&!fieldUnit(op,target))||(a.target==='soul'&&!suggestedTargets(src,p,op).includes('soul'))){finishGuards();finishSupport();s.log.push('Attack ended: target or attacker no longer valid.');return}
 let power=src.power+(fieldUnit(p,sup)?sup.power:0),baseDef=(a.target==='soul'?SOUL_WARD[op.rank]:target.power),blocked=a.guardPower>=power,def=blocked?a.guardPower:baseDef,hit=!blocked&&power>baseDef;
 events.push({...a,power,targetPower:baseDef,kind:hit?'hit':'guard',amount:Math.max(0,power-def)});
 if(hit){if(a.target==='soul'){if(!op.cards.some(c=>c.zone==='soul'))s.winner=p.id;else fracture(op,Math.min(2,Math.max(1,src.critical)))}else if(target.form==='warlord'){moveCard(s,op,target,'commander');target.newly=false;fracture(op,1);events.push({kind:'defeat',owner:op.id,iid:target.iid,slot:a.targetSlot})}else moveCard(s,op,target,'grave')}
 finishGuards();
 finishSupport();
 s.log.push(p.name+': attack '+power+' vs '+def+' — '+(blocked?'Guard met attack Power.':hit?'hit.':'defended by target Power.')+(a.guardPower&&!blocked?' Insufficient Guard '+a.guardPower+' did not reduce damage.':''));
}
function instantPlacement(s,p,a,events){spendMana(p,a.cost||0);resolveQueued(s,{...a,owner:p.id},events)}
function announce(s,p,a,events){
 // Reserve paid mana before priority, and apply the action after the last response.
 let cost=a.cost||0;spendMana(p,cost);
 s.response={priority:opponentOf(s,p).id,stack:[],base:{...a,owner:p.id},passes:0};
 progressResponse(s,events)
}
function resolveQueued(s,item,events,reactive=false){
 let p=s.players.find(x=>x.id===item.owner),c=findCard(p,item.iid);
 if(!c)return;
 try{
 if(item.type==='summon'){if(c.zone!=='hand'||!vacant(s,item.slot)||!(field(p).length?field(p).some(x=>adjacent(x.slot,item.slot)):['BL','BR'].includes(item.slot.split('-')[1])))throw Error('Summon destination unavailable');moveCard(s,p,c,'field',item.slot);c.rotation=0;c.newly=true;if(scriptChoices(s,p,'AUTO',c.iid).length)s.optionalAuto={owner:p.id,iid:c.iid}}
 else if(item.type==='incarnation'){if(c.zone!=='commander'||p.incarnated||!vacant(s,item.slot)||!linkedPairs([p],p.catalog).some(pair=>[pair.a,pair.b].every(i=>affinityOf(p,findCard(p,i))==='Demonic')))throw Error('Incarnation condition no longer valid');let d=definition(p,c);moveCard(s,p,c,'field',item.slot);c.form='warlord';c.power=d.warlord.power;c.guard=d.warlord.guard;c.critical=d.warlord.critical;c.rotation=0;c.newly=true;p.incarnated=true;if(scriptChoices(s,p,'AUTO',c.iid).length)s.optionalAuto={owner:p.id,iid:c.iid}}
 else if(item.type==='ability'){let d=definition(p,c),f=scriptFace(p,c),ability=d.family==='Sealed Unit'&&c.zone==='sealed'?{trigger:'ACT',text:'Interdimensional Breach',commands:[{v:2,op:'sealedSummon',target:'none'}]}:f.abilities[item.index];if(c.form!==item.form||c.zone!==item.zone)throw Error('Ability source no longer valid');if(item.cancelled){s.log.push('Effect was negated by a paid counter.');return}let msg=resolveStarter(s,p,c,d,f,ability,item,{prepaid:true,reactive,pending:item.counterTarget});if(item.zone==='sealed'&&['Sealed Ritual','Sealed Unit'].includes(d.family)){events.push({kind:'breach',owner:p.id,iid:c.iid,slot:c.slot,art:f.art,name:f.name});if(c.zone==='field'&&scriptChoices(s,p,'AUTO',c.iid).length)s.optionalAuto={owner:p.id,iid:c.iid}}s.log.push(msg)}
 }catch(e){if(item.type==='ability'&&['Spell','Sealed Ritual','Sealed Unit'].includes(definition(p,c).family)&&['hand','sealed'].includes(c.zone))moveCard(s,p,c,'grave');s.log.push('Effect failed: '+e.message+' (cost remains paid).')}
}
function resolveResponse(s,events){
 let r=s.response;if(!r)return;
 // A response chain resolves in reverse order. No new activations occur mid-resolution.
 s.response=null;
 for(const item of [...r.stack].reverse())resolveQueued(s,item,events,true);
 if(r.base)resolveQueued(s,r.base,events);else if(s.pendingAttack)settleAttack(s,events);
}
function progressResponse(s,events){
 let r=s.response;if(!r)return;
 // Players without any legal BLITZ effects automatically pass. Both passes resolve the chain.
 for(let i=0;i<2;i++){
  let p=s.players.find(x=>x.id===r.priority);
  if(r.stack.length<8&&scriptChoices(s,p,'BLITZ').length)return;
  r.passes++;
  if(r.passes>=2){resolveResponse(s,events);return}
  r.priority=opponentOf(s,p).id;
 }
}
function automaticAction(s,p,a){
 let events=[],msg=p.name+': ',l=automaticLegal(s,p),c=findCard(p,a.iid),need=(ok,why='Action is not legal now')=>{if(!ok)throw Error(why)};
 if(a.type==='concede'){s.winner=opponentOf(s,p).id;return {events,message:msg+'conceded.'}}
 if(a.type==='mulligan'){need(l.mulligan,'Opening hand already confirmed or mulligan is unavailable');let ids=a.ids;need(Array.isArray(ids)&&ids.length<=6&&new Set(ids).size===ids.length&&ids.every(id=>hand(p).some(c=>c.iid===id)),'Choose opening hand cards');let setaside=ids.map(id=>findCard(p,id));for(let c of setaside)c.zone='setaside';requiredDraw(s,p,ids.length);for(let c of setaside){c.zone='deck';c.faceDown=true}shuffle(p.cards.filter(c=>c.zone==='deck')).forEach((c,i)=>c.order=i);p.mulligan=true;if(s.players.every(x=>x.mulligan))autoStart(s,s.players.find(x=>x.id===s.first),events);return {events,message:msg+'completed mulligan.'}}
 need(decisionOwner(s)===p.id);
 if(a.type==='passAuto'){need(l.actions.includes('passAuto'));s.optionalAuto=null;return {events,message:msg+'passed optional AUTO.'}}
 if(a.type==='guard'){need(l.actions.includes('guard'));let ids=a.ids;need(Array.isArray(ids)&&ids.length<=l.guard.length&&new Set(ids).size===ids.length&&ids.every(id=>l.guard.includes(id)),'Choose unique eligible Guard cards');let ap=s.pendingAttack;ap.guardPower=0;ap.guardIds=[...ids];let blocks=[];for(let id of ids){let c=findCard(p,id);let fieldGuard=c.zone==='field';let amount=fieldGuard?c.guard:definition(p,c).front.guard;ap.guardPower+=amount;blocks.push({iid:c.iid,art:definition(p,c).front.art,guard:amount,slot:fieldGuard?c.slot:null});if(fieldGuard)c.rotation=90;else moveCard(s,p,c,'guarding')}if(blocks.length)events.push({kind:'blockCards',owner:p.id,cards:blocks,guardPower:ap.guardPower,targetSlot:ap.targetSlot,handOnly:l.handOnly});ap.stage='response';s.response={priority:p.id,stack:[],base:null,passes:0};progressResponse(s,events);return {events,message:msg+'committed '+ids.length+' Guard card(s).'}}
 if(a.type==='pass'){need(s.response&&l.actions.includes('pass'));let r=s.response;r.passes++;if(r.passes>=2){resolveResponse(s,events)}else{r.priority=opponentOf(s,p).id;progressResponse(s,events)}return {events,message:msg+'passed response.'}}
 if(a.type==='ability'){let choice=l.abilities.find(x=>x.iid===a.iid&&x.index===a.index&&x.target===(a.target||null));need(choice,'Ability, target or cost is not legal');let item={...choice,form:c.form,zone:c.zone};if(s.optionalAuto){let d=definition(p,c),f=scriptFace(p,c);s.optionalAuto=null;let message=resolveStarter(s,p,c,d,f,f.abilities[a.index],a,{triggered:true});events.push({kind:'effect',owner:p.id,iid:c.iid,name:f.name,art:f.art,text:f.abilities[a.index]?.text?.slice(0,140)});return {events,message}}if(s.response){spendMana(p,choice.cost);if(definition(p,c).family==='Soul')p.soulUsed=true;else if(!['Spell','Sealed Ritual','Sealed Unit'].includes(definition(p,c).family))c.effectTurns={...c.effectTurns,[c.form]:s.turn};s.response.stack.push({...item,owner:p.id,counterTarget:scriptFace(p,c)?.abilities[a.index]?.commands?.[0]?.op==='negate'?responseTop(s.response):null});s.response.passes=0;s.response.priority=opponentOf(s,p).id;progressResponse(s,events)}else {if(definition(p,c).family==='Sealed Unit'&&c.zone==='sealed'){instantPlacement(s,p,item,events);return {events,message:msg+'summoned '+choice.label+'.'}}announce(s,p,item,events);if(definition(p,c).family==='Soul')p.soulUsed=true;else if(!['Spell','Sealed Ritual','Sealed Unit'].includes(definition(p,c).family))c.effectTurns={...c.effectTurns,[c.form]:s.turn}}events.push({kind:'effect',owner:p.id,iid:c.iid,name:scriptFace(p,c)?.name,art:scriptFace(p,c)?.art,text:scriptFace(p,c)?.abilities[a.index]?.text?.slice(0,140)||choice.label});return {events,message:msg+'activated '+choice.label+'.'}}
 if(a.type==='attack'){let attack=l.attacks[a.iid];need(attack?.targets.includes(a.target)&&(!a.support||attack.supports.includes(a.support)),'Illegal attack or supporter');let op=opponentOf(s,p),target=findCard(op,a.target),sup=findCard(p,a.support);c.rotation=90;if(sup)sup.rotation=90;let event={kind:'attack',owner:p.id,iid:c.iid,slot:c.slot,target:a.target,targetSlot:target?.slot||null,targetOwner:op.id,support:sup?.iid||null,supportSlot:sup?.slot||null,power:c.power+(sup?.power||0),targetPower:target?.power??SOUL_WARD[op.rank]};events.push(event);s.pendingAttack={...event,stage:'guard',guardPower:0};if(!guardOptions(s,op).guard.length||guardOptions(s,op).guardCapacity===0){s.pendingAttack.stage='response';s.response={priority:op.id,stack:[],base:null,passes:0};progressResponse(s,events)}return {events,message:msg+'declared '+(sup?'Link Attack':'attack')+'.'}}
 if(['summon','maneuver','incarnation'].includes(a.type)){let legal=l.slots[a.iid];need(legal?.type===a.type&&legal.slots.includes(a.slot),'Illegal placement');if(a.type==='maneuver'){moveCard(s,p,c,'field',a.slot);c.rotation=90;p.maneuverTurn=s.turn}else instantPlacement(s,p,{type:a.type,iid:c.iid,slot:a.slot,cost:legal.cost},events);return {events,message:msg+a.type+'.'}}
 need(l.actions.includes(a.type));
 switch(a.type){
 case 'draw':requiredDraw(s,p);events.push({kind:'draw',owner:p.id});enterRecharge(s,p,events);break;
 case 'promote':spendMana(p,1);p.rank++;p.rankedTurn=s.turn;events.push({kind:'rank',owner:p.id,rank:p.rank},{kind:'mana',owner:p.id,amount:p.mana});break;
 case 'charge':need(c?.zone==='hand','Choose a hand card');moveCard(s,p,c,'mana');c.rotation=0;p.mana++;p.chargeCount++;requiredDraw(s,p);events.push({kind:'mana',owner:p.id,amount:p.mana});if(maxCores(p)){s.phase='Main';events.push({kind:'phase',title:'MAIN',owner:p.id})}break;
 case 'phase':if(s.phase==='Recharge'){s.phase='Main'}else if(s.phase==='Main'&&!(p.id===s.first&&p.ownTurns===1)){s.phase='Battle'}else{events.push({kind:'phase',title:'END',owner:p.id});for(let pl of s.players)for(let x of pl.cards)clearBonus(x);s.turn++;autoStart(s,opponentOf(s,p),events);return {events,message:msg+'ended turn.'}}events.push({kind:'phase',title:s.phase.toUpperCase(),owner:p.id});break;
 default:throw Error('Unknown automatic action');
 }return {events,message:msg+a.type+'.'}
}
