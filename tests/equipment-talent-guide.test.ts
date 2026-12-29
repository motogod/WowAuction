import {test} from 'node:test';
import assert from 'node:assert/strict';
import {equipmentClasses} from '../src/lib/equipment-classes';
import {equipmentTalentGuide} from '../src/lib/equipment-talent-guide';
test('all nine classes have three individually described talent cards using their existing icons',()=>{
 let total=0;for(const cls of equipmentClasses){const cards=equipmentTalentGuide(cls.id);assert.equal(cards.length,3);assert.deepEqual(cards.map(c=>c.id),cls.specs.map(s=>s.id));for(const card of cards){assert.ok(card.description.length>12);assert.notEqual(card.description,'依所選天賦職能推薦裝備。');assert.ok(card.focus);assert.ok(card.icon);}total+=cards.length;}assert.equal(total,27);assert.deepEqual(equipmentTalentGuide(null),[]);
});
test('talent guidance reflects the actual recommendation roles and warrior weapon restrictions',()=>{
 assert.match(equipmentTalentGuide(1).find(c=>c.id==='arms')!.focus,/雙手武器/);
 assert.match(equipmentTalentGuide(1).find(c=>c.id==='protection')!.focus,/耐力/);
 assert.match(equipmentTalentGuide(5).find(c=>c.id==='priest-holy')!.focus,/治療/);
 assert.match(equipmentTalentGuide(3).find(c=>c.id==='beast-mastery')!.focus,/遠程/);
 assert.match(equipmentTalentGuide(11).find(c=>c.id==='feral')!.description,/近戰輸出/);
});
