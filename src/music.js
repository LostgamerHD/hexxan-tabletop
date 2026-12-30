// Persistent battle soundtrack metadata + chunked MP3 bytes. No new Worker binding.
const KEY='music:playlist',CHUNK=96000,MAX=16*1024*1024,MAX_TRACKS=12;
const DEFAULT={mode:'loop',volume:.18,tracks:[{id:'builtin-normal-battle',name:'Normal Battle',enabled:true,source:'builtin',size:0}]};
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(msg,status=400)=>response({error:msg},status);
const validId=id=>/^[a-f0-9]{32}$/.test(id||'')||id==='builtin-normal-battle';
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const clipName=v=>String(v||'').trim().slice(0,100)||'Untitled track';
const get=async s=>await s.get(KEY)||structuredClone(DEFAULT);
const asPublic=(playlist,admin=false)=>({...playlist,tracks:playlist.tracks.filter(t=>admin||t.enabled).map(({id,name,enabled,source,size,version})=>({id,name,enabled,size,url:source==='builtin'?'/assets/music/normal-battle.mp3':'/api/music/stream?id='+id+'&v='+version}))});
function isMP3(data){return data.length>=4&&((data[0]===73&&data[1]===68&&data[2]===51)||data[0]===255&&(data[1]&224)===224&&(data[1]&6)!==0)}
const chunkKey=(t,i)=>'music:bytes:'+t.id+':'+t.version+':'+i;
async function removeBytes(s,t){if(t?.source==='upload')for(let i=0;i<Math.ceil(t.size/CHUNK);i++)await s.delete(chunkKey(t,i))}
async function stream(req,s,t){
 if(t.source==='builtin')return new Response(null,{status:302,headers:{Location:'/assets/music/normal-battle.mp3'}});
 let start=0,end=t.size-1,partial=false;
 const range=req.headers.get('Range');
 if(range){
  let match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+t.size}});
  if(match[1]){start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}else start=Math.max(0,t.size-Number(match[2]));
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=t.size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+t.size}});
  partial=true;
 }
 let headers={'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff',...(partial?{'Content-Range':'bytes '+start+'-'+end+'/'+t.size}:{})};
 if(req.method==='HEAD')return new Response(null,{status:partial?206:200,headers});
 let data=new Uint8Array(end-start+1),offset=0;
 for(let i=Math.floor(start/CHUNK);i<=Math.floor(end/CHUNK);i++){
  let raw=await s.get(chunkKey(t,i));if(!raw)return error('Track data unavailable',404);
  let bytes=new Uint8Array(raw),part=bytes.subarray(Math.max(0,start-i*CHUNK),Math.min(bytes.length,end-i*CHUNK+1));data.set(part,offset);offset+=part.length;
 }
 return new Response(data,{status:partial?206:200,headers});
}
export async function musicRequest(req,s,user){
 const u=new URL(req.url),p=u.pathname,m=req.method,admin=user?.role==='admin';
 if(!user)return error('Login required',401);
 if(p==='/api/music'&&m==='GET')return response(asPublic(await get(s)));
 if(p==='/api/music/stream'&&['GET','HEAD'].includes(m)){let id=u.searchParams.get('id');if(!validId(id))return error('Track not found',404);let t=(await get(s)).tracks.find(t=>t.id===id);if(!t||(!t.enabled&&!admin))return error('Track not found',404);return stream(req,s,t)}
 if(!p.startsWith('/api/admin/music'))return error('Unknown music action',404);
 if(!admin)return error('Administrator only',403);
 if(p==='/api/admin/music'&&m==='GET')return response(asPublic(await get(s),true));
 if(p==='/api/admin/music/upload'&&m==='POST'){
  if(Number(req.headers.get('Content-Length')||0)>MAX)return error('MP3 must be 16 MB or smaller');
  if(!['audio/mpeg','audio/mp3','application/octet-stream'].includes((req.headers.get('Content-Type')||'').split(';')[0]))return error('Upload an MP3 file');
  const bytes=new Uint8Array(await req.arrayBuffer());if(bytes.length>MAX||!isMP3(bytes))return error('Invalid MP3 or file exceeds 16 MB');
  const replace=u.searchParams.get('replace'),name=u.searchParams.get('name');
  return s.transaction(async tx=>{let list=await get(tx),old=replace?list.tracks.find(t=>t.id===replace):null;if(replace&&!old)return error('Track not found',404);if(!old&&list.tracks.length>=MAX_TRACKS)return error('Maximum 12 tracks');
   let track={id:old?.id||fresh(),version:fresh(),name:clipName(name||old?.name),source:'upload',enabled:old?.enabled??true,size:bytes.length};
   for(let i=0;i<Math.ceil(bytes.length/CHUNK);i++)await tx.put(chunkKey(track,i),bytes.slice(i*CHUNK,(i+1)*CHUNK).buffer);
   if(old){list.tracks[list.tracks.indexOf(old)]=track;await removeBytes(tx,old)}else list.tracks.push(track);
   await tx.put(KEY,list);return response(asPublic(list,true));
  });
 }
 if(p==='/api/admin/music'&&m==='POST'){
  let data=await req.text();if(data.length>8000)return error('Request too large');let d=JSON.parse(data);
  return s.transaction(async tx=>{let list=await get(tx);
   if(d.action==='settings'){
    if(!['loop','sequential','shuffle'].includes(d.mode)||typeof d.volume!=='number'||!Number.isFinite(d.volume)||d.volume<0||d.volume>1)return error('Invalid music settings');
    list.mode=d.mode;list.volume=d.volume;
   }else{
    let t=list.tracks.find(t=>t.id===d.id);if(!t)return error('Track not found',404);
    if(d.action==='delete'){list.tracks=list.tracks.filter(x=>x!==t);await removeBytes(tx,t)}
    else if(d.action==='edit'){t.name=clipName(d.name);t.enabled=!!d.enabled}
    else if(d.action==='move'){let i=list.tracks.indexOf(t),j=i+(d.direction==='up'?-1:1);if(j>=0&&j<list.tracks.length)[list.tracks[i],list.tracks[j]]=[list.tracks[j],list.tracks[i]]}
    else return error('Unknown music action');
   }
   await tx.put(KEY,list);return response(asPublic(list,true));
  });
 }
 return error('Unknown music action',404);
}
