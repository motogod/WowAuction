import {test} from 'node:test';
import assert from 'node:assert/strict';
import {equipmentEncounters,automaticHitSettings,restoreEquipmentEncounter,isAutomaticEquipmentResult} from '../src/lib/equipment-encounters';
import {recommendEquipment,type EquipmentResult} from '../src/lib/equipment-recommender';
import type {EquipmentChoice} from '../src/lib/equipment-choice';
const choice:EquipmentChoice={level:'60',classId:1,spec:'arms',purpose:'dungeon'};
function result(hit={targetDifference:3}):EquipmentResult{return {...recommendEquipment([],{}, {classId:1,level:60,minLevel:1,spec:'arms',purpose:'dungeon',faction:'horde',onlyBuyable:false,budget:null,locks:{},hit}),prices:{},updatedAt:null,catalogAt:'2026-12-18'};}
test('raid comes before normal and only automatic target settings are produced',()=>{
 assert.deepEqual(equipmentEncounters.map(e=>e.id),['raid','normal']);
 for(const [encounter,diff] of [['raid','3'],['normal','2']] as const)assert.deepEqual(automaticHitSettings({...choice,encounter}),{targetDifference:diff,weaponSkill:'',externalHit:'',targetPercent:''});
 assert.equal(automaticHitSettings({...choice,purpose:'battleground',encounter:'raid'}).targetDifference,'');
});
test('old completed dungeon results retain their target, drafts require a choice',()=>{
 assert.equal(restoreEquipmentEncounter(choice,result()).encounter,'raid');
 assert.equal(restoreEquipmentEncounter(choice,result({targetDifference:2})).encounter,'normal');
 assert.equal(restoreEquipmentEncounter(choice,null).encounter,null);
 assert.equal(isAutomaticEquipmentResult(result(),{...choice,encounter:'raid'}),true);
});
test('hidden advanced values cannot be restored as an active recommendation',()=>{
 const base=result();
 for(const extra of [{externalHitPercent:2},{weaponSkill:305},{targetPercent:9}])assert.equal(isAutomaticEquipmentResult({...base,options:{...base.options,hit:{targetDifference:3,...extra}}},{...choice,encounter:'raid'}),false);
 assert.equal(isAutomaticEquipmentResult(base,{...choice,encounter:'normal'}),false);
});
