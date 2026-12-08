import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeReputationQuests} from '../src/lib/reputation-quest-rows';
import {buildReputations} from '../src/lib/reputation';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
test('full explicit reputation rewards supplement the top preview without promoting Classic rows',()=>{
 const top=[{id:1,t:'One',v:350,lv:60,fv:1}];
 const extra=[{id:1,t:'One',v:200,lv:60},{id:2,t:'Two',v:250,lv:55},{id:3,t:'No gain',v:0,lv:1}];
 const rows=mergeReputationQuests(top,extra);
 assert.equal(rows.length,2);assert.equal(rows[0].v,350);assert.equal(rows[0].fv,1);assert.equal(rows[1].fv,undefined);
 const catalog:GrowthCatalog={version:1,checkedAt:'',build:'test',items:[],sources:{},dungeons:[],stats:{},reputations:[{id:577,n:'Everlook',quests:{count:27,fv:25,top}}]};
 const f=buildReputations(catalog,[],'zh-TW',undefined,{577:extra}).factions[0];
 assert.equal(f.quests?.length,2);assert.equal(f.questCount,2);
 assert(f.earning?.some(line=>line.includes('2 個任務')&&line.includes('1 個已於永恆確認')));
});
test('quests sort by descending known level and retain repeatable turn-ins only for matching identities',()=>{
 const rows=mergeReputationQuests([{id:1,t:'Repeat delivery',v:350,lv:40,fv:1},{id:4,t:'Different quest',v:500,lv:30}], [{id:1,t:'Repeat delivery',v:200,lv:40,repeatableTurnIn:true},{id:2,t:'High level',v:10,lv:60},{id:3,t:'Unknown',v:1000,lv:-1},{id:4,t:'Unrelated classic quest',v:500,lv:30,repeatableTurnIn:true}]);
 assert.deepEqual(rows.map(row=>row.id),[2,1,4,3]);
 assert.equal(rows.find(row=>row.id===1)?.repeatableTurnIn,true);
 assert.equal(rows.find(row=>row.id===1)?.fv,1);
 assert.equal(rows.find(row=>row.id===4)?.repeatableTurnIn,undefined);
});
