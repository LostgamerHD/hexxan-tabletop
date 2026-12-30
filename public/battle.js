// Shared formation geometry. Coordinates are physical from player A's point of view.
export const LOCATIONS={'A-FL':[-1,1],'A-FC':[0,1],'A-FR':[1,1],'A-BL':[-.5,2],'A-BR':[.5,2],'X-L':[-1,0],'X-C':[0,0],'X-R':[1,0],'B-FL':[1,-1],'B-FC':[0,-1],'B-FR':[-1,-1],'B-BL':[.5,-2],'B-BR':[-.5,-2]};
const ports={'-1,-1':'↖','0,-1':'↑','1,-1':'↗','-1,0':'←','1,0':'→','-1,1':'↙','0,1':'↓','1,1':'↘'};
export function adjacent(a,b){if(a===b||!LOCATIONS[a]||!LOCATIONS[b])return false;let [x,y]=LOCATIONS[a],[u,v]=LOCATIONS[b];if(y===v)return Math.abs(x-u)===1;if(Math.abs(y-v)!==1)return false;if(y===0||v===0)return x===u;return Math.sign(y)===Math.sign(v)&&Math.abs(x-u)===.5}
export function direction(from,to,side){if(!adjacent(from,to))return null;let [x,y]=LOCATIONS[from],[u,v]=LOCATIONS[to],sign=side==='B'?-1:1;return ports[[Math.sign((u-x)*sign),Math.sign((v-y)*sign)].join(',')]||null}
export function isCombat(card,def){return !!card&&!!def&&(['Unit','Sealed Unit'].includes(def.family)||(def.family==='Commander'&&card.form==='warlord'))}
export function linkedPairs(players,catalog){let defs=new Map(catalog.map(c=>[c.id,c])),pairs=[];for(let p of players){let field=p.cards.filter(c=>c.zone==='field'&&!c.faceDown&&isCombat(c,defs.get(c.cid)));for(let i=0;i<field.length;i++)for(let j=i+1;j<field.length;j++){let a=field[i],b=field[j],defA=defs.get(a.cid),defB=defs.get(b.cid),af=a.form==='warlord'?defA.warlord:defA.front,bf=b.form==='warlord'?defB.warlord:defB.front;let ab=direction(a.slot,b.slot,p.side),ba=direction(b.slot,a.slot,p.side);if(ab&&(af?.ports?.includes(ab)||bf?.ports?.includes(ba)))pairs.push({a:a.iid,b:b.iid,owner:p.id,key:[a.iid,b.iid].sort().join(':')})}}return pairs}
// A single formation-wide defensive screen, identical for both seats. Rank and
// rotation never restrict which enemy unit may be targeted. Back-row attackers
// may fight; placement still matters for summoning, movement, links and Breach.
export function suggestedTargets(attacker,own,other){
 if(!attacker||!other||!LOCATIONS[attacker.slot])return [];
 const enemy=other.cards.filter(c=>c.zone==='field'&&!c.faceDown&&LOCATIONS[c.slot]);
 const screen=enemy.filter(c=>Math.abs(LOCATIONS[c.slot][1])<=1);
 const exposed=screen.length?screen:enemy;
 return [...exposed.map(c=>c.iid),...(!screen.length||attacker.slot.startsWith('X-')?['soul']:[])];
}
export const SOUL_WARD={1:0,2:0,3:0,4:0};

export const LINK_PORTS=['↖','↑','↗','←','→','↙','↓','↘'];
export function portDestinations(card,ownerSide,printedPorts){
 if(!card?.slot||!LOCATIONS[card.slot])return [];
 return LINK_PORTS.filter(port=>printedPorts?.includes(port)).map(port=>({
  port,slot:Object.keys(LOCATIONS).find(to=>direction(card.slot,to,ownerSide)===port)||null
 }));
}
