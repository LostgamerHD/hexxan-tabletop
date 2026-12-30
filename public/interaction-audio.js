import {installAudioUnlock,playSound} from './audio-engine.js?v=113';
import {interactionCue} from './sound-cues.js?v=113';

const BUTTON='button,a[href],summary,[role="button"],input[type="submit"],input[type="button"]';
const CARD='[data-piece],.card-art[data-preview],.arena-pile-dialog [data-id]';
const NO_SOUND='[data-sound="off"],audio,video,.arena-inspector .card-art,.fx-controls input[type="range"]';
const element=t=>t?.nodeType===1?t:t?.parentElement;
const disabled=e=>e?.matches(':disabled,[aria-disabled="true"],[inert]')||!!e?.closest('[inert]');
function target(t){let el=element(t);if(!el||el.closest(NO_SOUND))return null;const control=el.closest(BUTTON);return control||el.closest('[data-piece]')||el.closest(CARD)||el.closest('.slot.legal-slot,.arena-soul.soul-target')}
function stableKey(el){
 const d=el.dataset;return el.id?'id:'+el.id:d.piece?'piece:'+d.piece:d.blitzIid?'blitz:'+d.blitzIid+':'+d.blitzIndex:d.actPopup?'act:'+d.actPopup:d.ability!==undefined?'ability:'+d.ability:d.preview?'preview:'+d.preview+':'+d.form:d.pile?'pile:'+d.side+':'+d.pile:d.slot?'slot:'+d.slot:d.soul?'soul:'+d.soul:el.getAttribute('href')||el.tagName+':'+el.textContent.trim().slice(0,100);
}
function pick(el){
 if(!el)return null;
 if(el.matches('input:not([type="submit"]):not([type="button"]),select,textarea'))return null;
 return interactionCue({id:el.id,kind:el.matches('button[type="submit"],input[type="submit"]')?'submit':'',disabled:disabled(el),
 ritual:el.classList.contains('ritual-action'),primary:el.classList.contains('primary'),cancel:el.hasAttribute('data-close')||el.matches('[data-sound="cancel"]'),nav:el.matches('a[href]'),action:el.matches('[data-ability],[data-act-popup],[data-blitz-iid]'),mark:el.classList.contains('marked'),card:el.matches(CARD),pile:el.matches('[data-pile]'),dest:el.matches('.legal-slot,.soul-target'),toggle:el.matches('summary,[aria-pressed],#fxMotion')});
}
export function installInteractionAudio(){
 if(typeof document==='undefined'||document.documentElement.dataset.hxInteractionAudio)return;
 document.documentElement.dataset.hxInteractionAudio='true';installAudioUnlock();
 let hoverKey='',hoverAt=-Infinity,keyboard=false,drag=false,dragDrop=false,dragAt=-Infinity;
 const pan=e=>typeof e.clientX==='number'?(e.clientX/Math.max(1,window.innerWidth)-.5)*.8:0;
 const hover=(el,e)=>{if(!el||disabled(el)||drag||el.id==='fxSound')return;let key=stableKey(el),now=performance.now();if(key===hoverKey&&now-hoverAt<450)return;hoverKey=key;hoverAt=now;playSound(el.matches(CARD)?'cardHover':'hover',{pan:pan(e)})};
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||e.buttons)return;keyboard=false;let el=target(e.target);if(!el||el===target(e.relatedTarget))return;hover(el,e)},{capture:true,passive:true});
 document.addEventListener('keydown',()=>{keyboard=true},{capture:true});
 document.addEventListener('focusin',e=>{if(keyboard)hover(target(e.target),e)},{capture:true});
 // Capture handles controls even if a game handler stops propagation or immediately rebuilds the board.
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||performance.now()-dragAt<120)return;let el=target(e.target);if(!el)return;let cue=pick(el);if(cue)playSound(cue,{pan:pan(e)})},{capture:true});
 document.addEventListener('contextmenu',e=>{let el=element(e.target)?.closest('[data-piece]');if(el&&!disabled(el))playSound('select',{pan:pan(e)})},{capture:true});
 document.addEventListener('change',e=>{let el=element(e.target);if(!el||disabled(el)||el.closest('audio,video'))return;
  if(el.matches('select,input[type="checkbox"],input[type="radio"],input[type="range"]'))playSound('toggle');
  else if(el.matches('input[type="file"]')&&el.files?.length)playSound('select');
 },{capture:true});
 document.addEventListener('dragstart',e=>{if(element(e.target)?.closest('[data-piece]')){drag=true;dragDrop=false;playSound('pickup',{pan:pan(e)})}},{capture:true});
 document.addEventListener('drop',e=>{if(!drag)return;if(element(e.target)?.closest('[data-slot],[data-mana],.zone')){dragDrop=true;playSound('place',{pan:pan(e)})}},{capture:true});
 document.addEventListener('dragend',e=>{if(drag){if(!dragDrop)playSound('cancel');drag=false;dragAt=performance.now()}},{capture:true});
 // Keyboard-submitted forms do not always dispatch a click. Only cue if the submitter is absent.
 document.addEventListener('submit',e=>{if(!e.submitter)playSound('confirm')},{capture:true});
}
installInteractionAudio();
