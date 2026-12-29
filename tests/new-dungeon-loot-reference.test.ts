import test from 'node:test';
import assert from 'node:assert/strict';
import {supplementRaidLoot,newDungeonLootReference,raidLootItemDetail} from '../src/lib/raid-loot-reference';
import {buildDungeons,dungeonSearchMatches} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const empty=():GrowthCatalog=>({version:1,checkedAt:'2026-12-01',build:'1.60.1.71309',items:[],sources:{},dungeons:[],reputations:[],stats:{}});
test('four new local browsing instances contain all 105 supplied associations, 89 IDs and all 28 bosses',()=>{
 const ref=newDungeonLootReference;
 assert.equal(ref.items.length,105);assert.equal(new Set(ref.items.map(row=>row.id)).size,89);
 assert.deepEqual(ref.dungeons.map(d=>d.idNamespace),Array(4).fill('wowauction-local-instance'));
 const data=buildDungeons(supplementRaidLoot(empty()),[],'zh-TW');
 for(const [index,count,bosses] of [[0,25,6],[1,21,6],[2,19,5],[3,40,11]]){
  const dungeon=data.dungeons.find(d=>d.id===ref.dungeons[index].id)!;
  assert.equal(dungeon.name,ref.dungeons[index].nameZhTW);
  assert.equal(dungeon.bosses.length,bosses);assert.equal(dungeon.bosses.flatMap(b=>b.items).length,count);
  for(const boss of dungeon.bosses){assert(boss.items.length);if(boss.english==='King Op')assert.equal(boss.portrait,undefined);else assert(boss.portrait,boss.english);for(const item of boss.items){assert.equal(item.rate,null);assert.equal(item.confirmed,false);assert.equal(item.nameTranslated,true);}}
 }
 assert.equal(dungeonSearchMatches(data.dungeons,'血斬斧').get(ref.dungeons[0].id)?.count,1);
});
test('overlay preserves unrelated data, confirmed drops, newer values and every shared-boss association',()=>{
 const c=empty(),row=newDungeonLootReference.items[0];
 c.build='1.60.1.99999';c.items=[{id:row.id,n:row.english,il:99,st:[[1,123]],custom:'keep'}];
 c.sources[String(row.id)]=[{t:'drop',inst:row.instanceId,npc:row.npcId,boss:true,n:row.boss,fv:true,pct:5}];
 const before=JSON.stringify(c),first=supplementRaidLoot(c);assert.equal(JSON.stringify(c),before);assert.deepEqual(supplementRaidLoot(first),first);
 assert.equal(first.items.find(i=>i.id===row.id)?.il,99);assert.deepEqual(first.items.find(i=>i.id===row.id)?.st,[[1,123]]);
 assert.deepEqual(first.sources[row.id],c.sources[row.id]);
 assert.equal(first.sources[271718].filter(s=>s.inst===900000001).length,6);
 assert.equal(first.sources[226404].filter(s=>s.inst===900000004).length,4);
});
test('future official IDs replace only the local browsing key via canonical name',()=>{
 const c=empty(),d=newDungeonLootReference.dungeons[0];c.dungeons=[{...d,id:7777,idNamespace:'official'}];
 const merged=supplementRaidLoot(c);assert.equal(merged.dungeons.filter(row=>row.n===d.n).length,1);
 assert(!merged.sources[274598].some(row=>row.inst===d.id));assert(merged.sources[274598].some(row=>row.inst===7777));
});
test('missing tooltips remain explicitly partial; translated names and conflict notes remain labelled',()=>{
 const missing=newDungeonLootReference.items.find(row=>!row.tooltipComplete)!;
 const detail=raidLootItemDetail(missing.id,'zh-TW')!;
 assert.equal(detail.source,'community');assert.equal(detail.reference?.partial,true);assert.equal(detail.reference?.translated,true);assert(detail.reference?.notes);assert.equal(detail.sellPrice,null);
 const linked=raidLootItemDetail(271718,'zh-TW')!;assert(linked.reference?.notes?.includes('歸屬來源不一致'));
 assert.equal(raidLootItemDetail(274598,'en')?.name,'Bloodslash Axe');
});
