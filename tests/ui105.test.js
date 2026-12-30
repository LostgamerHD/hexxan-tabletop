import test from 'node:test';
import assert from 'node:assert/strict';
import {fitTitle} from '../public/card-type.js';
import {renderRitualControls} from '../public/arena.js';
const measure=(text,size)=>text.length*size*.58;
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
test('short, long, and unbroken titles fit width and height without exceeding chosen size',()=>{
 for(const title of ['ASHEN IMP','ABYSSAL COVENANT, THE UNBOUND','A'.repeat(80),'THE ANCIENT WARLORD WHO DEFENDS THE VERY LAST CHAIN']){
  const result=fitTitle(title,12,100,14,measure);
  assert.equal(result.lines.join(' '),title);
  assert.ok(result.lines.length<=2&&result.lines.length*result.size<=14&&result.size<=12);
  for(const line of result.lines)assert.ok(measure(line,result.size)<=100);
 }
 const small=fitTitle('ASHEN IMP',5,100,14,measure);assert.ok(small.size<=5);
 assert.equal(fitTitle('ASHEN IMP',12,100,14,measure,1).lines.length,1);
});
test('ritual controls are real actionable circles; ids and ability payloads survive',()=>{
 const html=renderRitualControls('CHARGE · select cards <button id="chargeNow" class="primary">Charge selected</button><button id="nextPhase" class="primary">Enter Main</button>',esc);
 assert.match(html,/<button type="button" id="chargeNow" class="ritual-action ritual-primary"/);
 assert.match(html,/<button type="button" id="nextPhase" class="ritual-action ritual-satellite"/);
 assert.doesNotMatch(html,/ritual-runes|class="primary"/);
 const single=renderRitualControls('<button id="commitMulligan" class="primary">Keep hand</button>',esc);
 assert.match(single,/ritual-orbit single/);
 assert.match(single,/<span class="ritual-label">Keep hand<\/span>/);
 const ability=renderRitualControls('<button class="ability-button" data-ability="2">BLITZ · 1 mana</button><button id="passResponse" class="primary">Pass</button>',esc);
 assert.match(ability,/ritual-satellite ability-button[^>]*data-ability="2"/);
 assert.match(ability,/id="passResponse" class="ritual-action ritual-primary"/);
});
test('more than five secondary actions have unique non-overlapping grid cells',()=>{
 const html=renderRitualControls('<button id="main" class="primary">Main</button>'+Array.from({length:10},(_,i)=>'<button class="" id="act'+i+'">Action '+i+'</button>').join(''),esc);
 const slots=[...html.matchAll(/ritual-satellite" style="grid-column:(\d+);grid-row:(\d+)"/g)].map(m=>m[1]+':'+m[2]);
 assert.equal(slots.length,10);assert.equal(new Set(slots).size,10);
 assert.match(html,/grid-column:2 \/ span 2;grid-row:4 \/ span 2/);
});
