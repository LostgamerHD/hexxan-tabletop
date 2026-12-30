// Rebalance one-card draws without replacing unrelated player-authored card data.
export function rebalanceDraw(card){
 let changed=false;
 for(const f of [card.front,card.warlord].filter(Boolean)){
  for(const a of f.abilities||[]){
   if(!a.commands?.some(c=>c.op==='draw'&&c.amount===1)||!(/\bdraw\s+(?:one|1|a)\s+card\b/i.test(a.text||'')))continue;
   for(const cmd of a.commands)if(cmd.op==='draw'&&cmd.amount===1)cmd.amount=2;
   // For built-in draw spells and Souls, the printed card's own mana is the cost.
   if(['Spell','Soul'].includes(card.family)){f.mana=1;a.cost=a.commands.some(c=>c.v===2)?'None':'Pay mana';a.costAmount=a.cost==='None'?0:1}
   else{a.cost='Pay mana';a.costAmount=1}
   a.text=a.text.replace(/\bpay\s+1(?:\s+mana)?\s*:\s*/ig,'').replace(/\bdraw\s+(?:one|1|a)\s+card\b/i,'Pay 1 Mana: draw 2 cards');
   if(a.effect==='Draw cards'||a.effect==='Draw card')a.amount=2;
   changed=true;
  }
 }
 if(changed&&card.front?.render&&card.front.art)card.front.render='';
 return changed;
}
export {hasHaste} from '../public/keywords.js';
export function grantSealedHaste(card){
 if(card.family!=='Sealed Unit')return false;
 card.front.keywordIds??=[];card.keywords??=[];
 if(card.front.keywordIds.some(id=>id==='haste'||card.keywords.some(k=>k.id===id&&k.name?.toLowerCase()==='haste')))return false;
 card.front.keywordIds.push('haste');
 if(!card.keywords.some(k=>k.id==='haste'))card.keywords.push({id:'haste',name:'HASTE',description:'May attack during the turn this Unit is summoned.',weight:0});
 return true;
}
