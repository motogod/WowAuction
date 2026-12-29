import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {availableEquipmentCharacters,equipmentCharacterRaces,pickEquipmentCharacter} from '../src/lib/equipment-characters';
import assets from '../src/data/equipment-character-assets.json';
test('race/class matrix follows supplied Forever pairs and never invents human shamans',()=>{
 assert.equal(equipmentCharacterRaces.length,10);
 assert.equal(equipmentCharacterRaces.reduce((n,race)=>n+race.classes.length,0),57);
 assert.equal(equipmentCharacterRaces.find(race=>race.id==='human')?.classes.includes(7),false);
 assert.ok(equipmentCharacterRaces.find(race=>race.id==='dwarf')?.classes.includes(7));
 assert.ok(equipmentCharacterRaces.find(race=>race.id==='undead')?.classes.includes(2));
});
test('random choice is restricted to completed legal race/class and selected faction',()=>{
 for(const classId of [1,2,3,4,5,7,8,9,11])for(const faction of ['alliance','horde','neutral']){
  const pool=availableEquipmentCharacters(classId,faction);
  for(const character of pool){const race=equipmentCharacterRaces.find(r=>r.id===character.raceId)!;assert.ok(race.classes.includes(classId));if(faction!=='neutral')assert.equal(race.faction,faction);assert.ok(existsSync(`public${character.sheet}`));assert.ok(existsSync(`public${character.inkSheet}`));}
  for(const sample of [0,.5,.999,1]){const chosen=pickEquipmentCharacter(classId,faction,()=>sample);if(pool.length)assert.ok(pool.some(item=>item.id===chosen?.id));else assert.equal(chosen,null);}
 }
 assert.equal(pickEquipmentCharacter(999),null);
});
test('each completed paired sheet has both genders with bound color/ink identity; original female warrior remains',()=>{
 for(const key of Object.keys(assets)){const classId=Number(key.split('-').at(-1)),raceId=key.slice(0,key.lastIndexOf('-'));const pool=availableEquipmentCharacters(classId).filter(item=>item.raceId===raceId);assert.deepEqual(pool.map(item=>item.gender).sort(),['female','male']);for(const item of pool)if(item.layout==='paired4')assert.equal(item.sheet,item.inkSheet);}
 assert.equal(availableEquipmentCharacters(1).find(item=>item.id==='human-1-female')?.layout,'legacy8');
});
test('all 57 requested race/class combinations and 114 gendered characters are available',()=>{
 assert.equal(Object.keys(assets).length,57);
 const all=[1,2,3,4,5,7,8,9,11].flatMap(classId=>availableEquipmentCharacters(classId));
 assert.equal(all.length,114);assert.equal(new Set(all.map(item=>item.id)).size,114);
 for(const race of equipmentCharacterRaces)for(const classId of race.classes)for(const gender of ['male','female'])assert.ok(all.some(item=>item.raceId===race.id&&item.classId===classId&&item.gender===gender),`${race.id}/${classId}/${gender}`);
});
