import {test} from 'node:test';
import assert from 'node:assert/strict';
import {warriorActions,warriorActionFrame,resolveCharacterAction} from '../src/lib/equipment-character-actions';
import {availableEquipmentCharacters} from '../src/lib/equipment-characters';
test('warrior actions terminate at the eighth pose and do not wrap after finishing',()=>{
 for(const spec of ['arms','fury','protection'] as const){const duration=warriorActions[spec].duration;assert.equal(warriorActionFrame(spec,0),0);assert.equal(warriorActionFrame(spec,-100),0);assert.equal(warriorActionFrame(spec,duration),7);assert.equal(warriorActionFrame(spec,duration*100),7);assert.ok(warriorActionFrame(spec,duration*.5)>0);}
});
test('each talent has its own action and final weapon posture',()=>{
 assert.equal(warriorActions.arms.finalPose,'雙手持斧待機');assert.equal(warriorActions.fury.finalPose,'雙劍待機');assert.equal(warriorActions.protection.finalPose,'盾牌舉至面前');assert.ok(warriorActions.fury.duration>warriorActions.protection.duration);
 const mage=availableEquipmentCharacters(8)[0];assert.equal(resolveCharacterAction(mage,'arms'),null);assert.equal(resolveCharacterAction(null,'arms'),null);assert.equal(resolveCharacterAction(availableEquipmentCharacters(1)[0],'unknown'),null);
});
test('every race and gender has all three warrior actions, including the original female human',async()=>{
 const {existsSync}=await import('node:fs');const {default:assets}=await import('../src/data/equipment-warrior-actions.json');
 assert.equal(Object.keys(assets).length,30);assert.equal(new Set(Object.values(assets).map(item=>item.sheet)).size,30);
 const warriors=availableEquipmentCharacters(1);assert.equal(warriors.length,20);
 for(const character of warriors)for(const spec of ['arms','fury','protection'] as const){const action=resolveCharacterAction(character,spec);assert.ok(action,`${character.id}/${spec}`);assert.equal(action.spec,spec);assert.ok(existsSync(`public${action.sheet}`));assert.ok(Number.isFinite(action.aspect)&&action.aspect>0);assert.notEqual(action.sheet,character.sheet);}
});
