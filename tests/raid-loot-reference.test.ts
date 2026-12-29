import test from 'node:test';
import assert from 'node:assert/strict';
import {supplementRaidLoot,raidLootItemDetail,raidLootReference} from '../src/lib/raid-loot-reference';
import {buildDungeons} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const empty=():GrowthCatalog=>({version:1,checkedAt:'2026-12-07T00:00:00Z',build:'1.60.1.71309',items:[],reputations:[],dungeons:[],stats:{},sources:{}});
test('identified raid records have unique IDs and explicit roster associations',()=>{
 assert.equal(raidLootReference.items.length,311);
 assert.equal(new Set(raidLootReference.items.map(row=>row.id)).size,311);
 for(const row of raidLootReference.items){assert(row.id>0);const roster=raidLootReference.dungeons.find(d=>d.id===row.instanceId);assert(roster?.bosses.includes(row.boss));assert(row.idSource);}
 const result=buildDungeons(supplementRaidLoot(empty()),[],'zh-TW');
 assert.equal(result.dungeons.find(d=>d.id===2981)?.bosses.flatMap(b=>b.items).length,229);
 const barrow=result.dungeons.find(d=>d.id===3052)!;
 assert.equal(barrow.bosses.length,9);assert.equal(barrow.bosses.flatMap(b=>b.items).length,82);
 assert.equal(barrow.bosses.filter(b=>!b.items.length).length,1);
 for(const item of result.dungeons.flatMap(d=>d.bosses.flatMap(b=>b.items))){assert.equal(item.rate,null);assert.equal(item.confirmed,false);assert.equal(item.rateReference,false);}
});
test('supplement is immutable and idempotent, retaining unrelated and confirmed evidence',()=>{
 const catalog=empty();catalog.items=[{id:42,n:'Unrelated',il:99}];catalog.sources={'42':[{t:'world',fv:true}],'278209':[{t:'drop',inst:2981,npc:249790,n:'Bandalar',pct:11,fv:true}]};
 const before=JSON.stringify(catalog),first=supplementRaidLoot(catalog),second=supplementRaidLoot(first);
 assert.equal(JSON.stringify(catalog),before);assert.deepEqual(second,first);
 assert.deepEqual(first.sources[278209],catalog.sources[278209]);assert.deepEqual(first.items.find(i=>i.id===42),catalog.items[0]);
});
test('older listed item levels update in memory while newer catalogue values remain authoritative',()=>{
 const catalog=empty();catalog.items=[{id:279030,n:'Corrupted Pauldrons of the Harbinger',q:4,il:65,st:[[7,99]],custom:'keep'}];
 const row=supplementRaidLoot(catalog).items.find(i=>i.id===279030);
 assert.equal(row.il,70);assert.deepEqual(row.st,[[7,99]]);assert.equal(row.custom,'keep');assert.equal(catalog.items[0].il,65);
 catalog.build='1.60.1.71543';catalog.items[0].il=80;
 assert.equal(supplementRaidLoot(catalog).items.find(i=>i.id===279030).il,80);
});
test('reference tooltips retain exact supplied values, label translations, and parse NPC sell money',()=>{
 const detail=raidLootItemDetail(278209,'zh-TW')!;
 assert.equal(detail.source,'community');assert.equal(detail.name,'邦達拉爾之握');assert.equal(detail.level,70);assert.equal(detail.sellPrice,113207);
 assert(detail.lines.some(line=>line.text.includes('1.1%')));assert(detail.reference?.translated);assert(detail.reference?.url.startsWith('https://'));
 assert.equal(raidLootItemDetail(278209,'en')?.name,"Bandalar's Grasp");assert.equal(raidLootItemDetail(999999,'zh-TW'),undefined);
});
test('Chinese source names survive untranslated NPC cache entries and missing quality stays unknown',()=>{
 const catalog=supplementRaidLoot(empty()),result=buildDungeons(catalog,[],'zh-TW',new Map([[249790,'Bandalar']]));
 assert.equal(result.dungeons.find(d=>d.id===2981)?.bosses[0].name,'邦達拉爾');
 const unknown=raidLootReference.items.find(item=>item.quality===null)!;
 assert.equal(result.dungeons.flatMap(d=>d.bosses.flatMap(b=>b.items)).find(item=>item.id===unknown.id)?.quality,null);
});

test('community set tooltip separates set effects from base attributes without duplicating effects',()=>{
 const detail=raidLootItemDetail(18202,'en')!;
 assert.equal(detail.itemSet?.name,'Spirit of Eskhandar');
 assert.deepEqual(detail.itemSet?.effects.map(effect=>effect.requiredCount),[2,3,4]);
 assert(!detail.lines.some(line=>line.text.startsWith('(2) Set:')));
 assert(!detail.lines.some(line=>line.text.startsWith('Spirit of Eskhandar (')));
});
