import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeDungeonSupplements,type DungeonSupplement} from '../src/lib/dungeon-supplements';
import {buildDungeons} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const original:GrowthCatalog={version:1,checkedAt:'2026-12-07T00:00:00Z',build:'old',dungeons:[],items:[],reputations:[],stats:{},sources:{}};
const supplement:DungeonSupplement={version:1,checkedAt:'2026-12-10T00:00:00Z',dungeons:[{id:2981,n:'Hyjal Summit',kind:'raid',status:'forever',players:20,range:[60,60],bosses:['Bandalar'],bossEntries:[{id:249790,name:'Bandalar'}],sourceUrl:'https://foreverdb.net/raids/hyjal-summit',checkedAt:'2026-12-10T00:00:00Z'}]};
test('new raid basics appear even with no local instance row, without inventing any loot',()=>{
 const catalog=mergeDungeonSupplements(original,supplement),result=buildDungeons(catalog,[],'zh-TW').dungeons[0];
 assert.equal(original.dungeons.length,0);assert.equal(result.name,'海加爾山之巔');assert.equal(result.players,20);assert.deepEqual(result.range,[60,60]);assert.equal(result.bosses[0].key,'npc:249790');assert.equal(result.bosses[0].items.length,0);
});
test('supplements fill unknown player counts but retain newer populated target rosters and loot',()=>{
 const old={...original,dungeons:[{id:2981,n:'Hyjal Summit',kind:'raid',status:'forever',players:0,bosses:[]}]};assert.equal(mergeDungeonSupplements(old,supplement).dungeons[0].players,20);
 const newer={...original,checkedAt:'2026-12-11T00:00:00Z',dungeons:[{id:2981,n:'Hyjal Summit',kind:'raid',status:'forever',players:20,range:[60,60],bosses:['Newer verified name'],loot:{seen:42}}]};
 const row=mergeDungeonSupplements(newer,supplement).dungeons[0];assert.deepEqual(row.bosses,['Newer verified name']);assert.equal(row.bossEntries,undefined);assert.equal(row.loot.seen,42);
});
