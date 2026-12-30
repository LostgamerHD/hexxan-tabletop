// Reliable, versioned synchronization for a turn-based duel. One in-flight read
// per tab; no polling request is ever allowed to mutate the match.
export const SYNC_INTERVAL_MS=950;
const blockedError=e=>e?.data?.code==='ACCOUNT_CHANGED'||[401,403,404].includes(e?.status)||e?.code==='WRONG_SEAT';
const error=(message,code)=>Object.assign(new Error(message),{code});
export function syncProblem(e){
 if(e?.data?.code==='ACCOUNT_CHANGED'||e?.code==='WRONG_SEAT')return 'This browser session is signed into a different account. Use another browser profile or a private window for the second player.';
 if(e?.status===401)return 'Your session expired or was signed out. Reload the page and sign in again, then reconnect to this room.';
 if(e?.status===403)return 'This account does not belong to this room. Use the same account that joined.';
 if(e?.status===404)return 'Room not found. Return to the lobby and check the room code.';
 return e?.message||'Connection interrupted';
}
export function checkRoomSnapshot(incoming,context){
 if(!incoming||!Array.isArray(incoming.players)||incoming.code!==context.code||!Number.isSafeInteger(incoming.version))throw error('Invalid room snapshot','BAD_SNAPSHOT');
 let mine=incoming.players.find(p=>p.side===incoming.controlledSeat);
 if(!mine||(!incoming.solo&&context.accountId&&mine.id!==context.accountId)||(!incoming.solo&&context.seat&&incoming.controlledSeat!==context.seat))throw error('Account or seat changed','WRONG_SEAT');
 return incoming.version>=(context.currentVersion??0);
}
export function createRoomSync({getContext,request,apply,onStatus=()=>{},intervalMs=SYNC_INTERVAL_MS,backgroundIntervalMs=3000,retryBaseMs=850,maxRetryMs=8000,timeoutMs=10500,isHidden=()=>false,isOffline=()=>false}){
 let generation=0,active=false,paused=false,blocked=false,timer=null,flight=null,failures=0,wakePending=false;
 function status(kind,detail='',extra={}){onStatus({kind,detail,...extra})}
 function clear(){if(timer!==null)clearTimeout(timer);timer=null}
 function stop(){generation++;active=false;paused=false;blocked=false;wakePending=false;clear();flight?.abort();flight=null}
 function schedule(delay){clear();if(active&&!paused&&!blocked)timer=setTimeout(tick,delay)}
 function wake(force=false){
  if(!active)return;
  if(blocked){if(!force)return;blocked=false;failures=0;status('connecting','Reconnecting…')}
  if(paused)return;
  if(flight){wakePending=true;return}
  schedule(0)
 }
 async function tick(){
  timer=null;if(!active||paused||blocked||flight)return;
  let c=getContext();if(!c?.code||!c.accountId){stop();return}
  if(c.busy){schedule(200);return}
  if(isOffline()){status('offline','Offline · waiting for your network');schedule(Math.max(intervalMs,1500));return}
  let token=generation,controller=new AbortController();flight=controller;
  let abortTimer,abortHandler,delay=isHidden()?backgroundIntervalMs:intervalMs;
  try{
   const cancelled=new Promise((_,reject)=>{abortHandler=()=>reject(error('Connection interrupted','ABORTED'));controller.signal.addEventListener('abort',abortHandler,{once:true});abortTimer=setTimeout(()=>controller.abort(),timeoutMs)});
   let result=await Promise.race([request(c,controller.signal),cancelled]);
   let current=getContext();
   if(token!==generation||!active||paused||current?.code!==c.code||current?.accountId!==c.accountId||current?.seat!==c.seat||current?.busy)return;
   if(result?.unchanged===true){
    if(result.code!==c.code||result.controlledSeat!==c.seat||result.version!==c.version)throw error('Invalid unchanged room state','BAD_SNAPSHOT');
   }else if(checkRoomSnapshot(result?.room,current)){
    if(current.version==null||result.room.version>current.version)await Promise.race([apply(result.room,current,controller.signal),cancelled]);
   }
   if(token!==generation||!active||paused)return;
   failures=0;status('connected','Connected',{version:result.room?.version??result.version,players:result.room?.players?.length??result.players});
  }catch(e){
   if(token!==generation||!active||paused||controller.signal.aborted&&wakePending)return;
   if(blockedError(e)){blocked=true;status('blocked',syncProblem(e));return}
   failures++;delay=Math.min(maxRetryMs,retryBaseMs*2**Math.min(5,failures-1));
   status(isOffline()?'offline':'retrying',isOffline()?'Offline · waiting for your network':'Connection interrupted · retrying automatically',{attempt:failures,retryIn:delay,error:syncProblem(e)});
  }finally{
   clearTimeout(abortTimer);controller.signal.removeEventListener('abort',abortHandler);
   if(token===generation&&flight===controller){flight=null;if(active&&!paused&&!blocked){let d=wakePending?0:delay;wakePending=false;schedule(d)}}
  }
 }
 return {
  start(){stop();active=true;failures=0;status('connecting','Connecting…');schedule(0)},
  stop,wake,
  pause(){if(!active)return;paused=true;clear();flight?.abort()},
  resume(){if(!active)return;paused=false;if(blocked)return;if(flight){wakePending=true;return}schedule(0)},
  get active(){return active},
  get blocked(){return blocked}
 };
}
