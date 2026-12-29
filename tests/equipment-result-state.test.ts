import {test} from 'node:test';
import assert from 'node:assert/strict';
import {equipmentResultChoice,equipmentResultMatchesDraft} from '../src/lib/equipment-result-state';
import {restoreEquipmentEncounter} from '../src/lib/equipment-encounters';
import {recommendEquipment,type EquipmentResult} from '../src/lib/equipment-recommender';
const result:EquipmentResult={...recommendEquipment([],{}, {classId:7,level:60,minLevel:1,spec:'enhancement',purpose:'dungeon',faction:'alliance',onlyBuyable:false,budget:null,locks:{},hit:{targetDifference:3}}),prices:{},catalogAt:'2026-12-18',updatedAt:null};
const market='tw-house-110';
test('completed results are compared with the next query without changing their data',()=>{
 const original=JSON.stringify(result),choice=equipmentResultChoice(result);
 assert.equal(equipmentResultMatchesDraft(result,choice,market,market),true);
 for(const patch of [{level:'59'},{classId:8,spec:'fire'},{spec:null},{purpose:'battleground' as const,encounter:null},{encounter:'normal' as const}])assert.equal(equipmentResultMatchesDraft(result,{...choice,...patch},market,market),false);
 assert.equal(equipmentResultMatchesDraft(result,choice,'tw-house-113',market),false);
 assert.equal(equipmentResultMatchesDraft(null,choice,market,market),false);
 assert.equal(JSON.stringify(result),original);
});
test('editing the encounter badge remains incomplete after navigation instead of copying the old result target',()=>{
 const draft={...equipmentResultChoice(result),encounter:null};
 assert.equal(restoreEquipmentEncounter(draft,result).encounter,null);
 assert.equal(equipmentResultMatchesDraft(result,draft,market,market),false);
 const legacy={...draft,encounter:undefined};assert.equal(restoreEquipmentEncounter(legacy,result).encounter,'raid');
});
