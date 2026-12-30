// Named cues, calibrated for a hierarchy of quiet interaction sounds and louder duel events.
// Files are original local sound effects. No music is synthesized or changed here.
export const SOUND_CUES=Object.freeze({
 hover:{files:['ui-hover'],gain:.16,interval:90,priority:0},
 cardHover:{files:['ui-card-hover-1','ui-card-hover-2','ui-card-hover-3'],gain:.30,interval:72,priority:0},
 click:{files:['ui-click'],gain:.34,interval:65,priority:1},
 select:{files:['ui-select'],gain:.40,interval:65,priority:1},
 confirm:{files:['ui-confirm'],gain:.55,interval:90,priority:2},
 cancel:{files:['ui-cancel'],gain:.38,interval:90,priority:1},
 nav:{files:['ui-nav'],gain:.42,interval:150,priority:1},
 toggle:{files:['ui-toggle'],gain:.32,interval:100,priority:1},
 pickup:{files:['ui-pickup'],gain:.43,interval:90,priority:1},
 place:{files:['ui-place'],gain:.47,interval:90,priority:1},
 shuffle:{files:['ui-shuffle'],gain:.53,interval:180,priority:2},
 ready:{files:['ui-ready'],gain:.43,interval:180,priority:2},
 charge:{files:['ui-charge'],gain:.54,interval:130,priority:2},
 spend:{files:['ui-spend'],gain:.40,interval:130,priority:2},
 priority:{files:['ui-priority'],gain:.52,interval:280,priority:2},
 guardRequest:{files:['ui-guard-request'],gain:.52,interval:280,priority:2},
 error:{files:['ui-error'],gain:.52,interval:500,priority:2},
 success:{files:['ui-success'],gain:.40,interval:320,priority:2},
 sacrifice:{files:['ui-sacrifice'],gain:.63,interval:140,priority:3},
 win:{files:['ui-victory'],gain:.82,interval:1000,priority:3},
 loss:{files:['ui-loss'],gain:.72,interval:1000,priority:3},
 summon:{files:['summon'],gain:.70,interval:80,priority:3},
 link:{files:['link'],gain:.56,interval:100,priority:2},
 attack:{files:['attack'],gain:.74,interval:120,priority:3},
 hit:{files:['impact'],gain:.82,interval:120,priority:3},
 guard:{files:['link'],gain:.60,interval:120,priority:2},
 fracture:{files:['fracture'],gain:.78,interval:150,priority:3},
 incarnate:{files:['incarnation-rise'],gain:.95,interval:300,priority:3},
 phase:{files:['phase-slide'],gain:.85,interval:170,priority:3},
 breach:{files:['breach-alarm'],gain:.90,interval:300,priority:3},
 sealed:{files:['sealed-roar'],gain:.95,interval:300,priority:3},
 card:{files:['ui-place'],gain:.46,interval:95,priority:1},
 draw:{files:['ui-draw'],gain:.64,interval:110,priority:2},
 effect:{files:['summon'],gain:.61,interval:110,priority:2},
 buff:{files:['ui-buff'],gain:.64,interval:110,priority:2},
 debuff:{files:['ui-debuff'],gain:.64,interval:110,priority:2},
 rank:{files:['incarnate'],gain:.71,interval:200,priority:3},
 maneuver:{files:['ui-place'],gain:.51,interval:100,priority:2},
 departure:{files:['ui-sacrifice'],gain:.50,interval:120,priority:2},
 defeat:{files:['fracture'],gain:.70,interval:150,priority:3},
 counter:{files:['ui-guard-request'],gain:.68,interval:160,priority:3},
});
export const CONFIRM_IDS=new Set(['commitMulligan','commitGuard','drawNow','promote','chargeNow','nextPhase','passResponse','passAuto','skipSupport','manualHit','manualGuard','manualMoveOK','ms','mrSet','mmSet','mReady','mShuffle','mFracture','mFracture2','createRoom','joinRoom','soloRoom','saveDeck','saveProfile','musicSave','musicUpload','concede','loadStarter','starter','publish','host','join','soloA','soloB','parseDeck','confirmAssist','confirmInc','sendAttack']);
export const CANCEL_IDS=new Set(['cancelIntent','blitzBack','closeInspector']);
/** Classify one actionable element (not its child), never firing for disabled or native editing controls. */
export function interactionCue(meta={}){
 const {id='',kind='',disabled=false,ritual=false,primary=false,cancel=false,nav=false,action=false,mark=false,card=false,pile=false,dest=false,toggle=false}=meta;
 if(disabled||id==='fxSound'||kind==='range'||kind==='text'||kind==='file'||kind==='select'||kind==='native-audio')return null;
 if(cancel||CANCEL_IDS.has(id))return 'cancel';
 if(nav)return 'nav';
 if(ritual||CONFIRM_IDS.has(id)||primary||kind==='submit')return 'confirm';
 if(toggle)return 'toggle';
 if(action||mark||card)return 'select';
 if(dest)return 'place';
 if(pile)return 'pickup';
 return 'click';
}
/** A decision alert belongs only to the seat that is actually asked to respond. */
export function decisionCue(room,prior){
 if(!room||!prior||room.code!==prior.code||room.version<=prior.version||room.winner)return null;
 const me=room.players?.find(p=>p.side===room.controlledSeat);
 if(!me||room.decisionSeat!==room.controlledSeat)return null;
 const actions=room.legal?.actions||[];
 const guard=actions.includes('guard'),blitz=actions.includes('pass')&&(room.legal?.abilities||[]).length>0,auto=actions.includes('passAuto');
 const type=guard?'guardRequest':blitz||auto?'priority':null;
 const key=type?room.controlledSeat+':'+type+':'+(room.pendingAttack?.iid||'')+':'+(room.response?.count??'')+':'+room.turn:null;
 return key&&key!==prior.decisionKey?{type,key}:null;
}
export function decisionKey(room){
 const a=room.legal?.actions||[],type=a.includes('guard')?'guardRequest':(a.includes('pass')&&(room.legal?.abilities||[]).length>0)||a.includes('passAuto')?'priority':null;
 return type?room.controlledSeat+':'+type+':'+(room.pendingAttack?.iid||'')+':'+(room.response?.count??'')+':'+room.turn:null;
}
export function manaCue(event,priorMana){
 if(event?.kind!=='mana')return null;
 if(!Number.isFinite(priorMana))return 'charge';
 return event.amount>=priorMana?'charge':'spend';
}
