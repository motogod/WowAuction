import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeEquipment,equipmentBenefits} from '../src/lib/equipment-stats';
import {physicalHitTarget,spellHitTarget,equipmentHitReport} from '../src/lib/equipment-hit';
import type {GrowthItem} from '../src/lib/growth';
const item=(extra:Partial<GrowthItem>={}):GrowthItem=>({id:1,name:'Test',english:'Test',icon:'',quality:3,level:60,requiredLevel:60,classId:4,subclass:4,inventory:1,stats:[],armor:0,dps:0,effects:[],routes:[],...extra});
test('rating converts to percent and tooltip does not double the structured bonus',()=>{
 assert.equal(normalizeEquipment(item({stats:[[31,20],[16,20]]})).percent.hit,2);
 const n=normalizeEquipment(item({stats:[[31,20],[38,30]],effects:['Equip: Improves your chance to hit by 2%.','Equip: Increases attack power by 30.']}));
 assert.equal(n.percent.hit,2);assert.equal(n.flat[38],30);assert.equal(n.flat[31],undefined);
});
test('conditional effects are excluded and combined healing retains distinct damage',()=>{
 const n=normalizeEquipment(item({effects:['Chance on hit: Increases attack power by 999.','Increases healing done by up to 30 and damage done by up to 10 for all magical spells and effects.']}));
 assert.equal(n.flat[38],undefined);assert.equal(n.flat[41],30);assert.equal(n.flat[42],10);
});
test('benefits retain item provenance and avoid unverified low-level health conversion',()=>{
 const gear={head:item({stats:[[4,10],[7,20]]})};
 const at60=equipmentBenefits(gear,1,60).metrics;
 assert.equal(at60.find(m=>m.id==='attackPower')?.value,20);
 assert.equal(at60.find(m=>m.id==='health')?.from[0].itemId,1);
 assert.equal(equipmentBenefits(gear,1,40).metrics.find(m=>m.id==='health'),undefined);
});
test('reference hit targets distinguish skill, spell and dual-wield attacks',()=>{
 assert.equal(physicalHitTarget(63,300),8);assert.equal(physicalHitTarget(63,305),6);assert.equal(physicalHitTarget(63,315),5);assert.equal(spellHitTarget(3),17);
 const sword=item({classId:2,subclass:7,inventory:13,stats:[[31,20]]});
 const report=equipmentHitReport({mainhand:sword,offhand:sword},{classId:1,spec:'fury',level:60,purpose:'dungeon',hit:{targetDifference:3,externalHitPercent:1}});
 assert.equal(report.whiteTarget,27);assert.equal(report.requiredFromGear,7);assert.equal(report.remaining,3);
});
