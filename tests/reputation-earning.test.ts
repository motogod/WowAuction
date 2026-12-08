import test from 'node:test';
import assert from 'node:assert/strict';
import {reputationEarning} from '../src/lib/reputation-earning';
test('battlefield guidance requires an explicit positive reputation effect and keeps quest provenance',()=>{
 const faction={events:[{bg:'Alterac Valley'}],spells:[{n:'Alliance Alterac Valley',pts:350}],quests:{count:23,fv:17}};
 const lines=reputationEarning(faction,[],'zh-TW');
 assert(lines[0].includes('奧特蘭克山谷'));assert(lines[1].includes('23'));assert(lines[1].includes('17'));assert(lines[1].includes('經典版參考'));
 assert(!reputationEarning({...faction,spells:[]},[],'zh-TW').some(line=>line.includes('戰場')));
 assert(reputationEarning(faction,[],'en')[0].includes('Alterac Valley'));
});
test('item effects use recorded gains once and do not invent delivery or kill requirements',()=>{
 const lines=reputationEarning({spells:[{n:'Increase Reputation',pts:25,items:[{id:1,n:'Token'},{id:1,n:'Token'}]}]},[],'zh-TW');
 assert.equal(lines.length,1);assert(lines[0].includes('+25'));assert(!lines[0].includes('繳交'));assert(!lines[0].includes('擊殺'));
});
test('unknown methods remain unknown even when descriptive text mentions a place',()=>{
 assert.equal(reputationEarning({d:'Defeat enemies in the forest'},[],'zh-TW')[0],'目前尚未收錄可確認的聲望提升方式。');
 assert(reputationEarning({spells:[{n:'Increase Reputation',pts:100}]},[],'zh-TW')[0].includes('觸發方式尚未確認'));
});
