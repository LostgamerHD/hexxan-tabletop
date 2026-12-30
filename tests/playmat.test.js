import test from 'node:test';
import assert from 'node:assert/strict';
import {MAT_WIDTH,MAT_HEIGHT,MAT_ZONES,fieldPlacements,rectStyle} from '../public/playmat.js';
test('all printed playmat positions fit within the image and use a shared coordinate space',()=>{
 for(const z of [MAT_ZONES.top,MAT_ZONES.bottom])for(const value of Object.values(z))for(const r of Array.isArray(value[0])?value:[value]){
 const [x,y,w,h]=r;assert.ok(x>=0&&y>=0&&x+w<=MAT_WIDTH&&y+h<=MAT_HEIGHT);
 }
 for(const side of ['A','B']){
 const positions=fieldPlacements(side);assert.equal(positions.length,13);assert.equal(new Set(positions.map(p=>p.slot)).size,13);
 assert.deepEqual(positions.find(p=>p.slot===side+'-FL').rect,MAT_ZONES.bottom.front[0]);
 assert.deepEqual(positions.find(p=>p.slot===(side==='A'?'B':'A')+'-FL').rect,MAT_ZONES.top.front[2]);
 assert.deepEqual(positions.find(p=>p.slot==='X-L').rect,MAT_ZONES.breach[side==='A'?0:2]);
 }
 assert.equal(rectStyle([0,0,MAT_WIDTH,MAT_HEIGHT]),'left:0%;top:0%;width:100%;height:100%');
});
