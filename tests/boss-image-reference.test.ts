import test from 'node:test';
import assert from 'node:assert/strict';
import {supplementalBossImage} from '../src/lib/boss-image-reference';
import {buildDungeons} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';

test('supplemental portraits match exact instance and NPC identity, with explicit encounter aliases',()=>{
 const url=supplementalBossImage('The Hall of Thanes','Magmatus','npc:261316');
 assert.ok(url?.includes('261316'));assert.equal(supplementalBossImage('The Hall of Thanes','Infurnus','name:1'),url);
 assert.equal(supplementalBossImage('Ruins of Lordaeron','Magmatus','npc:261316'),undefined);
 assert.equal(supplementalBossImage('The Hall of Thanes','Infurnus','npc:999'),undefined);
 assert.ok(supplementalBossImage('Ruins of Lordaeron','The Baron','npc:250660'));
 assert.ok(supplementalBossImage('City of Dalaran','Mana Wraith','encounter:3312'));
 assert.equal(supplementalBossImage("Shaper's Terrace",'King Op','name:0'),undefined);
});
test('images fill missing portraits without adding instances, loot, or replacing existing art and names',()=>{
 const value:GrowthCatalog={version:1,checkedAt:'test',build:'test',stats:{},reputations:[],items:[],sources:{},dungeons:[{id:3065,n:'The Hall of Thanes',status:'forever',bosses:['Faldrim Anvilmar','Infurnus','Plunder','Durgen Dirgehammer']}]};
 const before=JSON.stringify(value),d=buildDungeons(value,[],'en',new Map(),{'3065':{portraits:{'Faldrim Anvilmar':'/dungeons/existing.png'},source:'existing'}}).dungeons;
 assert.equal(d.length,1);assert.equal(d[0].bosses.length,4);assert.equal(d[0].bosses[0].portrait,'/dungeons/existing.png');
 assert.ok(d[0].bosses[1].portrait?.startsWith('https://wow.gg/'));
 assert.ok(d[0].bosses.every(b=>b.items.length===0));assert.equal(d[0].bosses[1].name,'Infurnus');assert.equal(JSON.stringify(value),before);
});

test('numeric catalog drop cards join their existing encounter names rather than duplicating the same boss',()=>{
 const value:GrowthCatalog={version:1,checkedAt:'test',build:'test',stats:{},reputations:[],items:[{id:270230,n:'Existing loot',q:3}],sources:{270230:[{t:'drop',npc:261316,n:'NPC 261316',src:'forever'}]},dungeons:[{id:3065,n:'The Hall of Thanes',status:'forever',bosses:['Infurnus']}]};
 const d=buildDungeons(value,[],'en').dungeons[0];
 assert.equal(d.bosses.length,1);assert.equal(d.bosses[0].key,'npc:261316');assert.equal(d.bosses[0].english,'Infurnus');assert.equal(d.bosses[0].items[0].id,270230);assert.ok(d.bosses[0].portrait?.includes('261316'));
});

test('Classic split wings resolve to the existing combined instance without crossing instance boundaries',()=>{
 assert.ok(supplementalBossImage('Blackrock Depths','High Interrogator Gerstahn','npc:9018'));
 assert.ok(supplementalBossImage('Blackrock Depths','Lord Roccor','npc:9025'));
 assert.ok(supplementalBossImage('Deadmines','Edwin VanCleef','npc:639'));
 assert.ok(supplementalBossImage('Scarlet Monastery','Arcanist Doan','npc:6487'));
 assert.ok(supplementalBossImage('Dire Maul','King Gordok','npc:11501'));
 assert.ok(supplementalBossImage('Blackrock Spire','General Drakkisath','npc:10363'));
 assert.ok(supplementalBossImage('Sunken Temple',"Jammal'an the Prophet",'npc:5710'));
 assert.equal(supplementalBossImage('Blackrock Depths','The Vault','name:15'),undefined);
 assert.equal(supplementalBossImage('Deadmines','Lord Roccor','npc:9025'),undefined);
});
test('Classic portrait updates preserve local artwork and do not create or regroup encounter loot',()=>{
 const value:GrowthCatalog={version:1,checkedAt:'test',build:'test',stats:{},reputations:[],items:[],sources:{},dungeons:[{id:230,n:'Blackrock Depths',status:'classic',bosses:['Lord Roccor','The Vault']}]};
 const d=buildDungeons(value,[],'en',new Map(),{'230':{portraits:{'Lord Roccor':'/existing.png'},source:'existing'}}).dungeons[0];
 assert.equal(d.bosses.length,2);assert.equal(d.bosses[0].portrait,'/existing.png');assert.equal(d.bosses[1].portrait,undefined);assert.ok(d.bosses.every(b=>!b.items.length));
});

test('raid references match their own instances and canonical names without filling missing new-raid artwork',()=>{
 assert.ok(supplementalBossImage('Molten Core','Lucifron','npc:12118')?.includes('mmg-raids-'));
 assert.ok(supplementalBossImage("Ahn'Qiraj Temple","C'thun",'name:8'));
 assert.ok(supplementalBossImage('Naxxramas','The Four Horsemen','name:8'));
 assert.ok(supplementalBossImage("Zul'Gurub",'Edge of Madness','encounter:788'));
 assert.equal(supplementalBossImage('Blackwing Lair','Lucifron','npc:12118'),undefined);
 assert.equal(supplementalBossImage('The Barrow Deeps','Chillhowl','npc:259867'),undefined);
 assert.equal(supplementalBossImage('Hyjal Summit','Bandalar','npc:249790'),undefined);
});
