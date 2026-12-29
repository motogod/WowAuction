import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseEquipmentClass,chooseEquipmentSpec,chooseEquipmentPurpose,chooseEquipmentEncounter,editEquipmentChoice,equipmentChoiceStage,equipmentChoiceReady,initialEquipmentChoice} from '../src/lib/equipment-choice';
import {equipmentClasses,normalizeEquipmentLevel,validEquipmentLevel} from '../src/lib/equipment-classes';
test('choices progress class → talent → adventure → generation without silently choosing defaults',()=>{
 let v=initialEquipmentChoice;assert.equal(equipmentChoiceStage(v),'class');assert.equal(equipmentChoiceReady(v),false);
 v=chooseEquipmentClass(v,8);assert.equal(equipmentChoiceStage(v),'spec');
 assert.deepEqual(chooseEquipmentSpec(v,'arms'),v);
 v=chooseEquipmentSpec(v,'frost');assert.equal(equipmentChoiceStage(v),'purpose');
 v=chooseEquipmentPurpose(v,'dungeon');assert.equal(equipmentChoiceStage(v),'encounter');assert.equal(equipmentChoiceReady(v),false);
 v=chooseEquipmentEncounter(v,'raid');assert.equal(equipmentChoiceStage(v),'ready');assert.equal(equipmentChoiceReady(v),true);
 assert.equal(equipmentChoiceReady({...v,level:''}),false);
});
test('changing class clears its old talent but preserves the selected adventure',()=>{
 const chosen={...initialEquipmentChoice,classId:1,spec:'fury',purpose:'battleground' as const};
 assert.deepEqual(chooseEquipmentClass(chosen,2),{...chosen,classId:2,spec:null});
 assert.deepEqual(editEquipmentChoice(chosen,'spec'),{...chosen,spec:null});
 assert.deepEqual(editEquipmentChoice(chosen,'class'),{...chosen,classId:null,spec:null});
 assert.deepEqual(editEquipmentChoice(chosen,'purpose'),{...chosen,purpose:null,encounter:null});
});
test('level entry only retains digits in the 1–60 range and allows clearing while editing',()=>{
 for(const [raw,value]of [['',''],['0',''],['99','60'],['61','60'],['60','60'],['05','5'],['a4b0','40'],['-8','8']])assert.equal(normalizeEquipmentLevel(raw),value);
 for(let i=1;i<=60;i++)assert.equal(validEquipmentLevel(String(i)),true);
 for(const v of ['','0','61','1e1','1.2','-1','01','a'])assert.equal(validEquipmentLevel(v),false);
});
test('nine classes expose three distinct talent choices each',()=>{
 assert.equal(equipmentClasses.length,9);
 for(const cls of equipmentClasses){assert.equal(cls.specs.length,3);assert.equal(new Set(cls.specs.map(s=>s.id)).size,3);}
});

test('editing class or talent skips adventure reselection after a replacement talent is chosen',()=>{
 const chosen={...initialEquipmentChoice,classId:1,spec:'fury',purpose:'battleground' as const};
 const mage=chooseEquipmentClass(editEquipmentChoice(chosen,'class'),8);
 assert.equal(mage.purpose,'battleground');assert.equal(equipmentChoiceStage(mage),'spec');
 const frost=chooseEquipmentSpec(mage,'frost');assert.equal(frost.purpose,'battleground');assert.equal(equipmentChoiceStage(frost),'ready');
 const fire=chooseEquipmentSpec(editEquipmentChoice(frost,'spec'),'fire');assert.equal(fire.purpose,'battleground');assert.equal(equipmentChoiceReady(fire),true);
});

test('dungeon target survives talent edits and has its own editable badge step',()=>{
 const chosen=chooseEquipmentEncounter({...initialEquipmentChoice,classId:1,spec:'fury',purpose:'dungeon'},'raid');
 assert.equal(equipmentChoiceReady(chosen),true);
 assert.equal(chooseEquipmentSpec(editEquipmentChoice(chosen,'spec'),'arms').encounter,'raid');
 assert.equal(chooseEquipmentClass(chosen,8).encounter,'raid');
 assert.equal(equipmentChoiceStage(editEquipmentChoice(chosen,'encounter')),'encounter');
 const battle=chooseEquipmentPurpose(chosen,'battleground');
 assert.equal(battle.encounter,null);assert.equal(equipmentChoiceStage(battle),'ready');
 assert.equal(equipmentChoiceStage(chooseEquipmentPurpose(battle,'dungeon')),'encounter');
});
