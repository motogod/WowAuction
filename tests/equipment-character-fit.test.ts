import test from 'node:test';
import assert from 'node:assert/strict';
import bounds from '../src/data/equipment-character-bounds.json';
import assets from '../src/data/equipment-character-assets.json';
import actions from '../src/data/equipment-warrior-actions.json';
import {characterFit} from '../src/lib/equipment-character-fit';

test('every walk and action sheet has measured figure bounds for both genders', () => {
 const sheets=[...Object.values(assets),...Object.values(actions).map(a=>a.sheet)];
 for(const sheet of sheets){
  const entry=(bounds as Record<string,Record<string,{top:number;bottom:number}>>)[sheet];
  assert.ok(entry?.male&&entry?.female,`${sheet} is missing bounds; run node scripts/measure-equipment-characters.mjs`);
 }
});

test('padded sheets scale up about the feet, capped, and tight sheets are left alone', () => {
 const padded=characterFit('/equipment/actions/night-elf-protection.png','male');
 assert.ok(Number(padded['--eq-fit-scale'])>1&&Number(padded['--eq-fit-scale'])<=1.25);
 const tight=characterFit('/equipment/characters/night-elf-1.png','female');
 assert.equal(tight['--eq-fit-scale'],1);
 for(const fit of [padded,tight]){const head=Number(fit['--eq-head-y']);assert.ok(head>0&&head<.35,`head ${head}`);}
});

test('unknown sheets render unchanged', () => {
 assert.deepEqual(characterFit('/equipment/unknown.png','male'),{});
});
