import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {HEXXAN_096_CARDS,hexxanStarter} from '../src/starter-v096.js';
import {validateDeck} from '../public/rules.js';
for(const variant of ['weave','rupture'])test(variant+' rebuild is legal and contains sealed units only',()=>{
 const deck=hexxanStarter(variant);
 assert.equal(validateDeck(deck,HEXXAN_096_CARDS).ok,true);
 assert.ok(deck.sections.sealed.every(e=>HEXXAN_096_CARDS.find(c=>c.id===e.id).family==='Sealed Unit'));
});
test('all starter art files exist, including defensive sigils',()=>{
 for(const c of HEXXAN_096_CARDS){for(const f of [c.front,c.warlord].filter(Boolean))if(f.art?.startsWith('/assets/'))assert.ok(existsSync(new URL('../public'+f.art,import.meta.url)),f.name+' missing '+f.art)}
});
test('starter cards have chain conditions and selectable multi-abilities',()=>{
 assert.ok(HEXXAN_096_CARDS.filter(c=>c.front.abilities?.length>1).length>=5);
 assert.ok(HEXXAN_096_CARDS.filter(c=>c.family==='Soul'&&c.front.abilities.some(a=>a.commands.some(cmd=>cmd.minChain>=3))).length>=5);
});
