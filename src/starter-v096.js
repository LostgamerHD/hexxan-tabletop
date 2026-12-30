// HEXXAN 0.9.6 — two compatible starter strategies. Existing catalog remains archived-in-place, not deleted.
const art=n=>'/assets/hx096-'+n+'.webp';
const sig=n=>'/assets/hx096-sigil-'+String(n).padStart(2,'0')+'.webp';
const ab=(text,op,options={},mana=0)=>({trigger:'ACT',text,cost:mana?'Pay mana':'None',costAmount:mana,commands:[{v:2,op,...options}]});
const blitz=(text,op,options={},mana=0)=>({...ab(text,op,options,mana),trigger:'BLITZ'});
const f=(name,species,rank,power,guard,image,ports=[],abilities=[],affinity='Demonic')=>({name,species,affinity,rank,mana:rank,power,guard,critical:1,art:image,background:'',ports,abilities,monochrome:true});
const c=(id,family,front,extra={})=>({id:'hx096-'+id,family,front,revision:1,...extra});
const unit=(id,name,r,p,g,image,ports,ability)=>c(id,'Unit',f(name,'Demon',r,p,g,art(image),ports,[ability]));
const spell=(id,name,r,sign,ability)=>c(id,'Spell',f(name,'Invocation',r,0,500,sig(sign),[],[ability]));
const soul=(id,name,m,sign,ability)=>{const face=f(name,'Soul Fragment',1,0,0,sig(sign),[],[ability]);face.mana=m;return c(id,'Soul',face)};
const buff=(text,amount,target='self',opts={},mana=0)=>ab(text,'power',{amount,target,...opts},mana);
export const HEXXAN_096_CARDS=[
 c('serph','Commander',f('Serph, Silent Vessel','Human',1,0,0,art(4461),[],[buff('Once per turn · Pay 1: a friendly unit gains 500 Power.',500,'own-field',{},1)]),{warlord:f('Varuna, Incarnated Warlord','Demon',3,3500,0,art(4462),['←','→','↙','↘'],[buff('Pay 1: a linked ally gains 1000 Power.',1000,'own-field',{linked:true},1)]),incarnation:{minRank:3,mana:3,condition:'Two linked Demonic units. Once per duel.'}}),
 unit('imp','Ashen Imp',1,1000,1000,4455,['←','→'],buff('Gain 500 Power this turn.',500)),
 unit('watcher','One-Eyed Watcher',1,1000,1000,4460,['↖','↗'],buff('Pay 1: a linked ally gains 1000 Power.',1000,'own-field',{linked:true},1)),
 unit('runner','Gutter Runner',1,1500,500,4459,['→'],ab('Pay 1: return this unit to hand.','move',{target:'self',zone:'hand'},1)),
 unit('familiar','Horned Familiar',1,1000,500,4455,['←','↗'],buff('If linked, gain 500 Power.',500,'self',{sourceLinked:true})),
 unit('hexer','Veiled Hexbinder',2,2000,500,4458,['↖','↗'],ab('Pay 1: draw 2 cards.','draw',{amount:2},1)),
 unit('serpent','Ivory Winged Serpent',2,2000,1000,4454,['←','→'],buff('If linked, gain 500 Power.',500,'self',{sourceLinked:true})),
 unit('stalker','Crescent Stalker',2,2500,500,4459,['←','→'],ab('Pay 1: enemy Rank I unit loses 500 Power.','weaken',{target:'enemy-field',maxRank:1,amount:500},1)),
 unit('wing','Nightwing Ravager',2,2000,500,4460,['↖','↗'],buff('A linked ally gains 500 Power.',500,'own-field',{linked:true})),
 unit('sentinel','Ossuary Sentinel',2,2500,1000,4457,['←','→'],buff('Gain 500 Power.',500)),
 unit('revenant','Cinder Revenant',3,3000,500,4453,['←','→'],ab('Pay 2: destroy an enemy Rank I unit in a breach.','destroy',{target:'enemy-field',maxRank:1,breach:true},2)),
 unit('knight','Gravebound Cavalier',3,3500,500,4457,['←','→','↙'],buff('Pay 1: linked ally gains 1000 Power.',1000,'own-field',{linked:true},1)),
 unit('herald','Sable Blade Herald',3,3000,500,4462,['←','→','↙'],buff('If linked, gain 1000 Power.',1000,'self',{sourceLinked:true})),
 unit('warden','Chain Warden',3,3000,1000,4462,['←','→'],buff('Chain 3+: gain 1500 Power.',1500,'self',{minChain:3})),
 unit('behemoth','Pact Behemoth',4,4500,500,4453,['←','→'],ab('Pay 2: destroy an enemy Rank II or lower unit.','destroy',{target:'enemy-field',maxRank:2},2)),
 spell('rekindle','Rekindle the Pact',1,1,ab('Pay 1 Mana: draw 2 cards.','draw',{amount:2})),
 spell('sever','Sever the Thread',2,2,ab('Return an enemy Rank II or lower unit to hand.','move',{target:'enemy-field',maxRank:2,zone:'hand'})),
 spell('convergence','Convergence Rite',2,3,buff('Chain 3+ in a line: a linked ally gains 1500 Power.',1500,'own-field',{targetLinked:true,minChain:3,chainShape:'line'})),
 spell('interference','Interference Sigil',2,4,ab('Enemy Rank II or lower unit loses 1000 Power.','weaken',{target:'enemy-field',maxRank:2,amount:1000})),
 spell('pactdraw','Pact of Witnesses',1,5,ab('Pay 1 Mana: draw 2 cards.','draw',{amount:2})),
 spell('unravel','Unravel Formation',3,6,ab('Chain 3+ with a fork: return enemy Rank II or lower unit to hand.','move',{target:'enemy-field',maxRank:2,zone:'hand',minChain:3,chainShape:'fork'})),
 spell('silence','Sigil of Silence',2,15,blitz('BLITZ · Chain 3+ required: pay 3 additional mana to negate an unresolved effect. Once per duel.', 'negate',{target:'none',minChain:3,onceDuel:true},3)),
 spell('reflex','Reflexive Ward',1,16,blitz('BLITZ · If you control a linked pair, protect a linked ally with 1500 Power.','power',{target:'own-field',amount:1500,targetLinked:true})),
 soul('denial','Soul of Denial',1,17,blitz('BLITZ · Chain 3+ · once per duel: pay 3 additional mana and fracture this Soul to negate a pending effect.','negate',{target:'none',minChain:3,onceDuel:true,fractureSelf:true},3)),
 soul('aegis','Soul of Aegis',1,18,blitz('BLITZ · Chain 3+: a linked ally gains 1500 Power during the response window.','power',{target:'own-field',amount:1500,minChain:3,targetLinked:true})),
 soul('vigor','Soul of Vigor',1,7,buff('Chain 3+: linked ally gains 1500 Power.',1500,'own-field',{minChain:3,targetLinked:true})),
 soul('sight','Soul of Foresight',1,8,ab('Chain 3+ · Pay 1 Mana: draw 2 cards.','draw',{amount:2,minChain:3})),
 soul('retreat','Soul of Escape',0,9,ab('Return a friendly linked unit to hand; disrupt a chain to save it.','move',{target:'own-field',zone:'hand',targetLinked:true})),
 soul('curse','Soul of Ruin',1,10,ab('Chain 3+: enemy unit loses 1500 Power.','weaken',{target:'enemy-field',amount:1500,minChain:3})),
 soul('kinship','Soul of Kinship',0,11,buff('Chain 3+: a friendly linked unit gains 1000 Power.',1000,'own-field',{targetLinked:true,minChain:3})),
 soul('triad','Soul of the Triad',1,12,buff('Chain 3+ with a fork (one unit linked to two allies): linked unit gains 2000 Power.',2000,'own-field',{targetLinked:true,minChain:3,chainShape:'fork'})),
 soul('rupture','Soul of Severance',1,13,ab('Chain 3+: enemy Rank II or lower loses 1500 Power.','weaken',{target:'enemy-field',maxRank:2,amount:1500,minChain:3})),
 soul('ember','Soul of Embers',2,14,ab('Chain 3+: destroy enemy Rank I unit in a breach.','destroy',{target:'enemy-field',maxRank:1,breach:true,minChain:3})),
 c('revenge','Sealed Unit',f('Abyssal Covenant, the Unbound','Sealed Demon',3,4000,1500,art(4453),['←','→','↙'],[ab('Chain 3+: destroy an enemy Rank II or lower unit occupying a breach.','destroy',{target:'enemy-field',maxRank:2,breach:true,minChain:3},2)]),{pattern:{FL:'Witness',FC:'Vessel',FR:'Witness'},vesselAffinity:'Demonic',vesselRank:2,witnessAffinity:'Demonic'})
];
// Distinct activated choices, rather than a single mandatory buff per unit.
for(const [id,ability] of [
 ['watcher',ab('Chain 3+ · Pay 1 Mana: draw 2 cards.','draw',{amount:2,minChain:3},1)],
 ['hexer',ab('Chain 3+ with a fork: weaken an enemy by 1000.','weaken',{target:'enemy-field',amount:1000,minChain:3,chainShape:'fork'},1)],
 ['runner',buff('When linked, gain 1000 Power instead of retreating.',1000,'self',{sourceLinked:true})],
 ['warden',ab('Chain 3+ with a fork: return a Rank II or lower enemy to hand.','move',{target:'enemy-field',zone:'hand',maxRank:2,minChain:3,chainShape:'fork'},2)],
 ['knight',ab('Chain 3+: pull a Rank II or lower enemy from the field back to hand.','move',{target:'enemy-field',zone:'hand',maxRank:2,minChain:3},2)]
])HEXXAN_096_CARDS.find(x=>x.id==='hx096-'+id).front.abilities.push(ability);
const main=(entries)=>entries.map(([id,count])=>({id:'hx096-'+id,count}));
HEXXAN_096_CARDS.find(x=>x.id==='hx096-revenge').front.keywordIds=['haste'];
HEXXAN_096_CARDS.find(x=>x.id==='hx096-revenge').keywords=[{id:'haste',name:'HASTE',description:'May attack on the turn it is summoned.',weight:0}];
const common=[['imp',4],['watcher',4],['runner',3],['familiar',3],['hexer',3],['serpent',3],['stalker',3],['wing',3],['sentinel',4],['revenant',2],['knight',2],['herald',2],['warden',2],['behemoth',2],['rekindle',2],['sever',2]]; // 44 cards
const plans={
 weave:{name:'Covenant — Weave & Convergence',description:'Build connected groups of three units, then cash in Chain-powered Soul Spells.',changes:[['convergence',2],['pactdraw',1],['unravel',1],['reflex',2]],souls:['vigor','sight','retreat','aegis','kinship','triad']},
 rupture:{name:'Covenant — Rupture & Control',description:'Disrupt opposing formations, bounce threats, and fight with independent units.',changes:[['interference',2],['pactdraw',1],['sever',1],['silence',2]],souls:['denial','sight','retreat','curse','rupture','ember']}
};
export const HEXXAN_096_PLANS=Object.entries(plans).map(([id,p])=>({id,name:p.name,description:p.description}));
export function hexxanStarter(variant='weave'){
 const p=plans[variant]||plans.weave, counts=new Map(common);for(const [id,n] of p.changes)counts.set(id,(counts.get(id)||0)+n);
 return {name:p.name,starterVariant:variant,sections:{commander:[{id:'hx096-serph',count:1}],main:main([...counts]),soul:main(p.souls.map(id=>[id,1])),sealed:[{id:'hx096-revenge',count:1}]}};
}
