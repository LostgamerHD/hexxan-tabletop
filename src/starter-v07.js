const asset=n=>'/assets/hx07-'+n+'.webp';
const bg=n=>asset(n);
const ability=(text,op,options={},mana=0)=>({trigger:'ACT',text,cost:mana?'Pay mana':'None',costAmount:mana,commands:[{v:2,op,...options}]});
const face=(name,species,rank,mana,power,guard,art,background,ports,abilities)=>({name,species,affinity:'Demonic',rank,mana,power,guard,critical:1,art:asset(art),background:background?bg(background):'',ports,abilities,monochrome:true});
const card=(id,family,front,extra={})=>({id:'covenant-'+id,family,front,revision:1,...extra});
const unit=(id,name,species,r,p,g,art,bg,ports,a)=>card(id,'Unit',face(name,species,r,r,p,g,art,bg,ports,[a]));
const buff=(text,amount,target='self',options={},mana=0)=>ability(text,'power',{amount,target,...options},mana);
const spell=(id,name,rank,mana,art,a)=>card(id,'Spell',face(name,'Invocation',rank,mana,0,500,art,0,[],[a]));
const soul=(id,name,mana,art,a)=>card(id,'Soul',face(name,'Soul Fragment',1,mana,0,0,art,0,[],[a]));
export const STARTER_CARDS=[
 card('serph','Commander',face('Serph, Silent Vessel','Human',1,0,0,0,4461,4467,[],[buff('Once/turn · Pay 1: a friendly Demonic unit gains 500 POW this turn.',500,'own-field',{affinity:'Demonic'},1)]),{warlord:face('Varuna, Incarnated Warlord','Demon',3,0,3500,0,4462,4468,['←','→','↙','↘'],[buff('Once/turn · Pay 1: a linked ally gains 1000 POW this turn.',1000,'own-field',{linked:true},1)]),incarnation:{minRank:3,mana:3,condition:'Control two linked Demonic units. Once per duel.'}}),
 unit('imp','Ashen Imp','Demon',1,1000,1000,4455,4469,['←','→'],buff('Once/turn: this gains 500 POW this turn.',500)),
 unit('watcher','One-Eyed Watcher','Demon',1,1000,1000,4463,4467,['↖','↗'],buff('Once/turn · Pay 1: a linked ally gains 1000 POW this turn.',1000,'own-field',{linked:true},1)),
 unit('shade','Gutter Shade','Spirit',1,1500,500,4450,0,['→'],ability('Once/turn · Pay 1: return this unit to hand.','move',{target:'self',zone:'hand'},1)),
 unit('witch','Veiled Hexbinder','Witch',2,2000,500,4458,4467,['↖','↗'],ability('Once/turn · Pay 1: draw 2 cards.','draw',{amount:2},1)),
 unit('serpent','Ivory Winged Serpent','Wyrm',2,2000,1000,4454,4468,['←','→'],buff('Once/turn: if linked, this gains 500 POW this turn.',500,'self',{sourceLinked:true})),
 unit('stalker','Crescent Stalker','Demon',2,2500,500,4459,4469,['←','→'],ability('Once/turn · Pay 1: an opposing Rank I unit loses 500 POW this turn.','weaken',{amount:500,target:'enemy-field',maxRank:1},1)),
 unit('wing','Nightwing Ravager','Demon',2,2000,500,4460,4468,['↖','↗'],buff('Once/turn: a linked ally gains 500 POW this turn.',500,'own-field',{linked:true})),
 unit('fire','Cinder Revenant','Spirit',3,3000,500,4453,0,['←','→'],ability('Once/turn · Pay 2: destroy an opposing Rank I unit in a breach.','destroy',{target:'enemy-field',maxRank:1,breach:true},2)),
 unit('knight','Gravebound Cavalier','Knight',3,3500,500,4464,4469,['←','→'],buff('Once/turn · Pay 1: a linked ally gains 1000 POW this turn.',1000,'own-field',{linked:true},1)),
 unit('blade','Sable Blade Herald','Demon',3,3000,500,4457,4468,['←','→','↙'],buff('Once/turn: if linked, this gains 1000 POW this turn.',1000,'self',{sourceLinked:true})),
 unit('manticore','Manticore of the Pit','Beast',4,4500,500,4449,0,['←','→'],ability('Once/turn · Pay 2: destroy an opposing Rank II or lower unit.','destroy',{target:'enemy-field',maxRank:2},2)),
 spell('rekindle','Rekindle the Pact',1,1,4448,ability('Pay 1 Mana: draw 2 cards.','draw',{amount:2})),
 spell('unmake','Unmake the Flesh',2,2,4447,ability('Return an opposing Rank II or lower unit to its hand.','move',{target:'enemy-field',maxRank:2,zone:'hand'})),
 soul('vigor','Soul of Vigor',1,4448,buff('Pay 1: a friendly unit gains 1000 POW this turn.',1000,'own-field')),
 soul('sight','Soul of Foresight',1,4446,ability('Pay 1: draw 2 cards.','draw',{amount:2})),
 soul('retreat','Soul of Escape',0,4450,ability('Return a friendly unit to your hand.','move',{target:'own-field',zone:'hand'})),
 soul('curse','Soul of Ruin',1,4447,ability('Pay 1: an opposing unit loses 1000 POW this turn.','weaken',{target:'enemy-field',amount:1000})),
 soul('bond','Soul of Kinship',0,4446,buff('A friendly linked unit gains 500 POW this turn.',500,'own-field',{targetLinked:true})),
 soul('flame','Soul of Embers',2,4453,ability('Pay 2: destroy an opposing Rank I unit in a breach.','destroy',{target:'enemy-field',maxRank:1,breach:true})),
 card('revenge','Sealed Ritual',face('Demonic Revenge: Covenant','Ritual',2,0,0,0,4449,0,[],[ability('Sacrifice the Rank II+ Vessel. Destroy an opposing Rank III or lower unit.','ritual',{target:'enemy-field',maxRank:3})]),{pattern:{FL:'Witness',FC:'Vessel',FR:'Witness'},vesselAffinity:'Demonic',vesselRank:2,witnessAffinity:'Demonic'})
];
export function covenantStarter(){return {name:'Covenant of the Hollow',sections:{commander:[{id:'covenant-serph',count:1}],main:STARTER_CARDS.filter(c=>['Unit','Spell'].includes(c.family)).map((c,i)=>({id:c.id,count:i===12?2:4})),soul:STARTER_CARDS.filter(c=>c.family==='Soul').map(c=>({id:c.id,count:1})),sealed:[{id:'covenant-revenge',count:1}]}}}
