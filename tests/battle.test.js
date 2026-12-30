import test from 'node:test';import assert from 'node:assert/strict';
import {adjacent,direction,linkedPairs,suggestedTargets,SOUL_WARD} from '../public/battle.js';
test('formation geometry is mirrored by controller, with only legal neighboring slots',()=>{
 assert.equal(direction('A-FL','A-BL','A'),'↘');assert.equal(direction('B-FL','B-BL','B'),'↘');assert.equal(direction('A-FL','X-L','A'),'↑');assert.equal(direction('B-FL','X-R','B'),'↑');
 assert.equal(adjacent('A-FL','A-FR'),false);assert.equal(adjacent('A-FL','X-C'),false);assert.equal(adjacent('A-FC','B-FC'),false);assert.equal(adjacent('A-BL','A-BR'),true);assert.equal(adjacent('X-L','X-C'),true);
 const catalog=[{id:'p',family:'Unit',front:{ports:['→']}},{id:'n',family:'Unit',front:{ports:[]}}];let players=[{id:'a',side:'A',cards:[{iid:'1',cid:'p',zone:'field',slot:'A-FL'},{iid:'2',cid:'n',zone:'field',slot:'A-FC'}]},{id:'b',side:'B',cards:[{iid:'3',cid:'p',zone:'field',slot:'B-FL'},{iid:'4',cid:'n',zone:'field',slot:'B-FC',faceDown:true}]}];
 assert.deepEqual(linkedPairs(players,catalog).map(p=>p.key),['1:2']);players[1].cards[1].faceDown=false;assert.deepEqual(linkedPairs(players,catalog).map(p=>p.key),['1:2','3:4']);
});
test('formation screening is consistent for both seats and ignores target rank and tap status',()=>{
 const a={side:'A'},b={side:'B',cards:[{iid:'front',slot:'B-FL',zone:'field',rotation:90},{iid:'back',slot:'B-BR',zone:'field'},{iid:'breach',slot:'X-R',zone:'field'}]};
 for(const slot of ['A-FL','A-FC','A-FR','A-BL','A-BR'])assert.deepEqual(suggestedTargets({slot},a,b),['front','breach']);
 assert.deepEqual(suggestedTargets({slot:'X-L'},a,b),['front','breach','soul']);
 b.cards.pop();assert.deepEqual(suggestedTargets({slot:'A-BL'},a,b),['front']);
 b.cards.shift();assert.deepEqual(suggestedTargets({slot:'A-BL'},a,b),['back','soul']);
 b.cards=[];assert.deepEqual(suggestedTargets({slot:'A-BR'},a,b),['soul']);
 a.cards=[{iid:'tapped',zone:'field',slot:'A-FR',rotation:90,rank:3}];
 assert.deepEqual(suggestedTargets({slot:'B-BL',rank:1},b,a),['tapped']);
 assert.equal(SOUL_WARD[4],0)
});
