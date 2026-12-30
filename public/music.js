// One persistent player per duel (not per render or solo seat), with autoplay recovery.
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
export const volumePreference=(key,fallback)=>localStorage.getItem(key)===null?fallback:clamp(localStorage.getItem(key));
let master=volumePreference('hx-master',volumePreference('hx-volume',.75)),music=volumePreference('hx-music',.18),muted=localStorage.getItem('hx-sound')==='off';
let player=null,code=null,generation=0,tracks=[],index=0,mode='loop',waiting=false,defaultVolume=.18;
function updateStatus(){let el=document.getElementById('musicStatus');if(el)el.textContent=!code?'Music plays in duels':waiting?'Click anywhere to enable music':tracks.length?tracks[index]?.name||'Battle music':'No enabled tracks'}
function sync(){if(player){player.volume=muted?0:clamp(master*music);player.loop=mode==='loop'}updateStatus()}
async function attempt(){if(!player||!code||!tracks.length||!player.src)return;try{await player.play();waiting=false}catch{waiting=true}updateStatus()}
function choose(i){if(!tracks.length||!player)return;index=i;player.src=tracks[index].url;sync();attempt()}
export function setMusicMix(values){if(values.master!==undefined)master=clamp(values.master);if(values.music!==undefined)music=clamp(values.music);if(values.muted!==undefined)muted=!!values.muted;sync()}
export function musicLevel(){return music}
export function startDuelMusic(nextCode){if(code===nextCode)return;stopDuelMusic();code=nextCode;let token=++generation;fetch('/api/music',{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject(Error('Music unavailable'))).then(list=>{
 if(token!==generation||!code)return;tracks=(list.tracks||[]).filter(t=>t.enabled&&typeof t.url==='string'&&t.url.startsWith('/'));mode=list.mode||'loop';defaultVolume=clamp(list.volume??.18);music=volumePreference('hx-music',defaultVolume);
 const slider=document.getElementById('fxMusic');if(slider)slider.value=music;
 if(!tracks.length){updateStatus();return}
 player=new Audio();player.preload='auto';player.addEventListener('ended',()=>{if(!code||!tracks.length)return;let next=mode==='shuffle'&&tracks.length>1?(index+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length:(index+1)%tracks.length;choose(next)});
 player.addEventListener('error',()=>{waiting=false;let info=document.getElementById('musicStatus');if(info)info.textContent='Track unavailable';});
 choose(mode==='shuffle'?Math.floor(Math.random()*tracks.length):0);
 }).catch(()=>{if(token===generation)updateStatus()})}
export function stopDuelMusic(){generation++;code=null;waiting=false;if(player){player.pause();player.removeAttribute('src');player.load();player=null}tracks=[];index=0}
export function resumeDuelMusic(){if(code&&player?.paused)attempt()}
export function refreshMusicStatus(){updateStatus()}
document.addEventListener('pointerdown',resumeDuelMusic,{passive:true});document.addEventListener('keydown',resumeDuelMusic);
