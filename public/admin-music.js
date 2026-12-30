import {playSound} from './audio-engine.js?v=111';
export async function mountMusicManager(host,api,esc,toast){
 if(!host)return;
 async function render(data){
 if(!host.isConnected)return;
 host.innerHTML='<h3>Battle music</h3><div class="music-settings"><label>Playback<select id="musicMode"><option value="loop">Loop a track</option><option value="sequential">Sequential playlist</option><option value="shuffle">Shuffle</option></select></label><label>Default music volume <input id="musicDefault" type="range" min="0" max="1" step=".01" value="'+data.volume+'"><span id="musicDefaultLabel">'+Math.round(data.volume*100)+'%</span></label><button id="musicSave">Save settings</button></div><div class="music-upload"><label>Track name<input id="musicName" maxlength="100" placeholder="Battle theme"></label><label>MP3 file (max 16 MB)<input type="file" id="musicFile" accept=".mp3,audio/mpeg"></label><button id="musicUpload" class="primary">Add track</button></div><div id="musicList">'+(data.tracks.map((t,i)=>'<div class="music-track" data-track="'+esc(t.id)+'"><div><label>Name<input class="track-name" maxlength="100" value="'+esc(t.name)+'"></label><label class="track-enabled"><input type="checkbox" class="track-enable" '+(t.enabled?'checked':'')+'> Enabled</label></div><audio controls preload="none" src="'+esc(t.url)+'"></audio><div class="row"><button data-music-action="edit">Save</button><button data-music-action="up" '+(i===0?'disabled':'')+' aria-label="Move earlier">↑</button><button data-music-action="down" '+(i===data.tracks.length-1?'disabled':'')+' aria-label="Move later">↓</button><label class="replace-music">Replace MP3<input type="file" class="track-replacement" accept=".mp3,audio/mpeg"></label><button data-music-action="delete">Delete</button></div></div>').join('')||'<p class="muted">No tracks uploaded.</p>')+'</div><p class="muted" id="musicAdminStatus" role="status">Music plays only during duels. Individual player volume settings override the default.</p>';
 const $=s=>host.querySelector(s),status=m=>{$('#musicAdminStatus').textContent=m};
 const busy=async fn=>{try{host.querySelectorAll('button,input,select').forEach(e=>e.disabled=true);status('Saving…');let next=await fn();await render(next);playSound('success');toast('Battle music updated')}catch(e){playSound('error');status(e.message);host.querySelectorAll('button,input,select').forEach(e=>e.disabled=false)}};
 async function upload(file,name,replace){if(!file||!file.name.toLowerCase().endsWith('.mp3')||file.size>16*1024*1024)throw Error('Choose an MP3 file smaller than 16 MB');
  let url='/api/admin/music/upload?name='+encodeURIComponent(name||file.name.replace(/\.mp3$/i,''))+(replace?'&replace='+encodeURIComponent(replace):'');
  let r=await fetch(url,{method:'POST',headers:{'Content-Type':'audio/mpeg'},body:file,credentials:'same-origin'}),d=await r.json();if(!r.ok)throw Error(d.error||'Upload failed');return d;
 }
 $('#musicMode').value=data.mode;$('#musicDefault').oninput=e=>$('#musicDefaultLabel').textContent=Math.round(+e.target.value*100)+'%';
 $('#musicSave').onclick=()=>busy(()=>api('admin/music','POST',{action:'settings',mode:$('#musicMode').value,volume:+$('#musicDefault').value}));
 $('#musicUpload').onclick=()=>busy(()=>upload($('#musicFile').files[0],$('#musicName').value));
 for(let row of host.querySelectorAll('[data-track]')){
  let id=row.dataset.track;
  row.querySelector('.track-replacement').onchange=e=>busy(()=>upload(e.target.files[0],row.querySelector('.track-name').value,id));
  for(let button of row.querySelectorAll('[data-music-action]'))button.onclick=()=>{let action=button.dataset.musicAction;if(action==='delete'&&!confirm('Delete this track from the battle playlist?'))return;
   busy(()=>api('admin/music','POST',action==='edit'?{action,id,name:row.querySelector('.track-name').value,enabled:row.querySelector('.track-enable').checked}:action==='delete'?{action,id}:{action:'move',id,direction:action}));};
 }
 }
 try{await render(await api('admin/music'))}catch(e){host.textContent='Music manager unavailable: '+e.message}
}
