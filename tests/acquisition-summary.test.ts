import test from 'node:test';
import assert from 'node:assert/strict';
import {acquisitionSummary,type Acquisition} from '../src/lib/acquisition';
const base:Acquisition={kind:'creature_drop',sourceCount:1,levelMin:0,levelMax:0,locations:[],creatures:[{id:10363,name:'General Drakkisath',names:{'zh-TW':'達基薩斯將軍',en:'General Drakkisath'},nameLocale:'en_US',levelMin:62,levelMax:62,rank:3,locations:[]}]};
test('classic summary localizes named creatures and preserves the reference boundary',()=>{
 assert.deepEqual(acquisitionSummary(base,'zh-TW'),[{label:'怪物掉落',name:'達基薩斯將軍',reference:true,referenceLabel:'經典版參考'}]);
 assert.equal(acquisitionSummary(base,'ko')[0].name,'General Drakkisath');
 assert.deepEqual(acquisitionSummary({...base,kind:'world_drop'},'en'),[{label:'世界掉落',reference:true,referenceLabel:'經典版參考'}]);
 assert.deepEqual(acquisitionSummary({...base,kind:'vendor',vendors:[{id:1,name:'Vendor',locations:[],stock:-1,restockSeconds:0,conditionId:0}]},'en'),[{label:'商人販售',name:'Vendor',reference:true,referenceLabel:'經典版參考'}]);
});
