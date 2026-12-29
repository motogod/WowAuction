import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultHitSettings,hitEncounter,selectHitEncounter,clearHitAdvanced} from '../src/lib/equipment-hit-presets';
import {equipmentHitTarget} from '../src/lib/equipment-hit';
test('beginner presets preserve existing and restored enemy-level selections',()=>{
 assert.equal(hitEncounter(defaultHitSettings,'dungeon').name,'一般副本');
 assert.equal(hitEncounter({...defaultHitSettings,targetDifference:'3'},'dungeon').name,'團本首領');
 assert.equal(hitEncounter({...defaultHitSettings,targetDifference:'1'},'dungeon').custom,true);
 assert.equal(hitEncounter({...defaultHitSettings,targetDifference:'0'},'dungeon').difference,0);
 assert.equal(hitEncounter({...defaultHitSettings,targetDifference:'3'},'battleground').difference,0);
});
test('choosing a preset removes a manual target override but keeps actual character bonuses',()=>{
 const current={targetDifference:'0',weaponSkill:'305',externalHit:'2',targetPercent:'17'};
 const raid=selectHitEncounter(current,3);assert.equal(raid.targetPercent,'');assert.equal(raid.weaponSkill,'305');assert.equal(raid.externalHit,'2');assert.equal(current.targetPercent,'17');
 const context={classId:7,spec:'enhancement',level:60,purpose:'dungeon' as const};
 assert.equal(equipmentHitTarget({}, {...context,hit:{targetDifference:Number(selectHitEncounter(current,2).targetDifference)}}).targetLevel,62);
 assert.equal(equipmentHitTarget({}, {...context,hit:{targetDifference:Number(raid.targetDifference)}}).targetLevel,63);
});
test('clearing advanced fields retains the chosen raid preset and returns custom enemies to the beginner default',()=>{
 const raid={targetDifference:'3',weaponSkill:'290',externalHit:'2',targetPercent:'9'};
 assert.deepEqual(clearHitAdvanced(raid,'dungeon'),{...defaultHitSettings,targetDifference:'3'});
 assert.deepEqual(clearHitAdvanced({...raid,targetDifference:'1'},'dungeon'),defaultHitSettings);
 assert.deepEqual(clearHitAdvanced(raid,'battleground'),defaultHitSettings);
});
