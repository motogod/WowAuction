import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDungeons,dungeonSearchBoss,dungeonSearchMatches} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-10',build:'test',stats:{},reputations:[],dungeons:[{id:36,n:'Deadmines',kind:'dungeon',status:'classic',players:5,range:[17,26],bosses:['Edwin VanCleef','Unrecorded Boss']},{id:33,n:'Shadowfang Keep',kind:'dungeon',status:'classic',players:5,bosses:[]}],items:[{id:1,n:'Shared Sword',q:3,il:20,ic:1},{id:2,n:'Trash Cloth',q:1,il:5,ic:2}],sources:{1:[{t:'drop',inst:36,npc:639,n:'Edwin VanCleef',boss:true,pct:4,src:'classic',fv:true},{t:'drop',inst:36,npc:639,n:'Edwin VanCleef',boss:true,pct:4,src:'classic',fv:true},{t:'drop',inst:33,npc:123,n:'Other Boss',boss:true},{t:'drop',npc:999,n:'Not in an instance',boss:true}],2:[{t:'drop',inst:36,npc:111,n:'Miner',pct:0,src:'classic'}]}};
test('dungeon drops require explicit instance relationships and preserve rate provenance independently of confirmation',()=>{
 const result=buildDungeons(catalog,[],'zh-TW',new Map([[639,'艾德溫·范克里夫']]));const d=result.dungeons[0];assert.equal(d.name,'死亡礦坑');assert.deepEqual(d.range,[17,26]);assert.equal(d.players,5);
 const boss=d.bosses.find(b=>b.key==='npc:639')!;assert.equal(boss.name,'艾德溫·范克里夫');assert.equal(boss.items.length,1);assert.equal(boss.items[0].confirmed,true);assert.equal(boss.items[0].rateReference,true);assert.equal(boss.items[0].rate,4);
 assert.equal(d.bosses.find(b=>b.trash)?.items[0].rate,0);assert.equal(d.bosses.find(b=>b.english==='Unrecorded Boss')?.items.length,0);assert.equal(result.dungeons[1].bosses[0].items[0].rate,null);assert.ok(!d.bosses.some(b=>b.key==='npc:999'));
});
test('global item search highlights every matching instance and its matching bosses without duplicating item counts',()=>{
 const data=buildDungeons(catalog,[],'en');const hits=dungeonSearchMatches(data.dungeons,'shared sword');assert.equal(hits.get(36)?.count,1);assert.deepEqual(hits.get(36)?.bosses,['npc:639']);assert.equal(hits.get(33)?.count,1);assert.equal(dungeonSearchMatches(data.dungeons,'absent').get(36)?.count,0);
});

test('Forever browsing excludes other-version and test maps, preserves roster numbering, and attaches only exact portrait associations',()=>{
 const value={...catalog,dungeons:[...catalog.dungeons,{id:169,n:'Unused map',status:'other',bosses:[]}]};
 const d=buildDungeons(value,[],'en',new Map(),{'36':{background:'/dungeons/instance-36.webp',portraits:{'Edwin VanCleef':'/dungeons/portrait-1.webp'},source:'https://foreverdb.net/dungeon/36'}}).dungeons;
 assert.equal(d.length,2);assert.equal(d[0].background,'/dungeons/instance-36.webp');assert.equal(d[0].bosses[0].order,1);assert.equal(d[0].bosses[0].portrait,'/dungeons/portrait-1.webp');assert.equal(d[0].bosses[1].order,2);assert.equal(d[0].bosses[1].portrait,undefined);assert.equal(d[0].bosses.find(b=>b.trash)?.order,null);
});

test('instance groups use the minimum recommended level with non-overlapping decade boundaries and unknown last',async()=>{
 const {groupDungeonsByLevel}=await import('../src/lib/dungeons');
 const base=buildDungeons(catalog,[],'en').dungeons[0];
 const values=[null,10,19,20,29,30,40,49,50,60];
 const rows=values.map((level,index)=>({...base,id:index,range:level===null?null:[level,60]}));
 const groups=groupDungeonsByLevel(rows);
 assert.deepEqual(groups.map(g=>g.level),[50,40,30,20,10,null]);
 assert.deepEqual(groups[0].dungeons.map(d=>d.range?.[0]),[60,50]);
 assert.deepEqual(groups.find(g=>g.level===20)?.dungeons.map(d=>d.range?.[0]),[29,20]);
 assert.equal(groups.at(-1)?.dungeons[0].id,0);
 assert.equal(groups.flatMap(g=>g.dungeons).length,rows.length);
});

test('search matches move into a single heading above level groups, clearing restores original membership',async()=>{
 const {dungeonOverviewGroups}=await import('../src/lib/dungeons');
 const data=buildDungeons(catalog,[],'en').dungeons;
 const hits=dungeonSearchMatches(data,'Shared Sword');
 const grouped=dungeonOverviewGroups(data,' Shared Sword ',hits);
 assert.equal(grouped[0].key,'search');assert.equal(grouped[0].label,'Shared Sword');assert.equal(grouped[0].dungeons.length,2);
 const ids=grouped.flatMap(g=>g.dungeons.map(d=>d.id));assert.equal(new Set(ids).size,ids.length);
 const cleared=dungeonOverviewGroups(data,'',hits);assert.ok(cleared.every(g=>g.key!=='search'));assert.equal(cleared.flatMap(g=>g.dungeons).length,2);
 const noHits=dungeonOverviewGroups(data,'not found',dungeonSearchMatches(data,'not found'));assert.equal(noHits[0].dungeons.length,0);assert.equal(noHits.slice(1).flatMap(g=>g.dungeons).length,2);
});

test('selecting a boss promotes its card while preserving other bosses and their original order numbers',async()=>{
 const {promoteDungeonBoss}=await import('../src/lib/dungeons');
 const bosses=buildDungeons(catalog,[],'en').dungeons[0].bosses;
 const second=bosses[1];const promoted=promoteDungeonBoss(bosses,second.key);
 assert.equal(promoted[0],second);assert.equal(promoted[0].order,2);assert.equal(promoted.length,bosses.length);
 assert.deepEqual(promoted.slice(1),bosses.filter(b=>b.key!==second.key));assert.notEqual(bosses[0],second);
 assert.deepEqual(promoteDungeonBoss(bosses,'all'),bosses);
});

test('drop subtype options come from actual class IDs and deduplicate identical items across bosses',async()=>{
 const {dungeonTypeOptions}=await import('../src/lib/dungeons');
 const items=[{id:1,n:'Plate',c:4,sc:4,q:3,inv:5},{id:2,n:'Mail',c:4,sc:3,q:3,inv:5},{id:3,n:'Axe',c:2,sc:1,q:3,inv:17},{id:4,n:'Recipe',c:9,sc:4,q:2}];
 const value={...catalog,items,sources:Object.fromEntries(items.map(i=>[i.id,[{t:'drop',inst:36,n:'Edwin VanCleef',npc:639,boss:true}]]))};
 const drops=buildDungeons(value,[],'zh-TW').dungeons[0].bosses.flatMap(b=>b.items);
 const options=dungeonTypeOptions([...drops,drops[0]]);
 assert.deepEqual(new Set(options.map(o=>o.label)),new Set(['鎧甲','鎖甲','雙手斧','配方']));
 assert.equal(options.find(o=>o.label==='鎧甲')?.count,1);assert.ok(!options.some(o=>o.label==='布甲'));
});

test('other-creature drops display one item while preserving each NPC rate without summing',async()=>{
 const {mergeDungeonDrops,dungeonDropRate}=await import('../src/lib/dungeons');
 const sample=buildDungeons(catalog,[],'en').dungeons[0].bosses.find(b=>b.trash)!.items[0];
 const source=(id:number,rate:number|null)=>({...sample,rate,sources:[{id,name:`Creature ${id}`,rate,rateReference:true,confirmed:false}]});
 const merged=mergeDungeonDrops([source(1,2.24),source(2,2.14),source(2,2.14),source(3,null)]);
 assert.equal(merged.length,1);assert.equal(merged[0].sources?.length,3);assert.equal(merged[0].rate,null);
 assert.deepEqual(dungeonDropRate(merged[0]),{min:2.14,max:2.24,reference:'classic',missing:true});
 assert.equal(dungeonDropRate(mergeDungeonDrops([source(1,0),source(2,0)])[0]).min,0);
});
test('known relics and utility items have correct categories and unknown category IDs share one option',async()=>{
 const {dungeonTypeOptions}=await import('../src/lib/dungeons');
 const items=[{id:1,n:'Libram',c:4,sc:7,q:3,inv:28},{id:2,n:'Idol',c:4,sc:8,q:3,inv:28},{id:3,n:'Totem',c:4,sc:9,q:3,inv:28},{id:4,n:'Bullet',c:6,sc:3,q:1},{id:5,n:'Key',c:13,sc:0,q:1},{id:6,n:'Unknown weapon',c:2,sc:99,q:1},{id:7,n:'Unknown armor',c:4,sc:99,q:1}];
 const value={...catalog,items,sources:Object.fromEntries(items.map(i=>[i.id,[{t:'drop',inst:36,n:'Creature',npc:1}]]))};
 const drops=buildDungeons(value,[],'zh-TW').dungeons[0].bosses.flatMap(b=>b.items),options=dungeonTypeOptions(drops);
 for(const label of ['聖契','雕像','圖騰','子彈','鑰匙'])assert.ok(options.some(option=>option.label===label));
 assert.equal(options.filter(o=>o.label==='未分類').length,1);assert.equal(options.find(o=>o.label==='未分類')?.count,2);
});

test('Dire Maul tribute objects have a separate searchable loot group, retaining classic rates and existing boss drops',()=>{
 const value:GrowthCatalog={...catalog,dungeons:[{id:429,n:'Dire Maul',status:'classic',kind:'dungeon',bosses:['King Gordok']}],items:[{id:18538,n:"Treant's Bane",q:4,il:63,ic:132401}],sources:{18538:[{t:'object',n:'Gordok Tribute',pct:1,src:'classic'},{t:'object',n:'Gordok Tribute',pct:1,src:'classic'},{t:'drop',n:'King Gordok',inst:429,npc:11501,boss:true,src:'classic'}]}};
 const result=buildDungeons(value,[],'zh-TW'),d=result.dungeons[0];
 const tribute=d.bosses.find(b=>b.key==='object:gordok-tribute')!;
 assert.equal(tribute.name,'戈多克貢品');assert.equal(tribute.sourceType,'object');assert.equal(tribute.trash,false);assert.equal(tribute.order,null);
 assert.equal(tribute.items.length,1);assert.equal(tribute.items[0].id,18538);assert.equal(tribute.items[0].rate,1);assert.equal(tribute.items[0].rateReference,true);assert.equal(tribute.items[0].confirmed,false);
 assert.equal(d.bosses.find(b=>b.key==='npc:11501')?.items.length,1);
 assert(dungeonSearchMatches(result.dungeons,"Treant's Bane").get(429)?.bosses.includes(tribute.key));
});
test('tribute mapping rejects unrelated objects and conflicting instances and does not invent missing rates',()=>{
 const value:GrowthCatalog={...catalog,dungeons:[{id:429,n:'Dire Maul',status:'classic',bosses:[]}],items:catalog.items,sources:{1:[{t:'object',n:'Gordok Tribute',src:'classic'}],2:[{t:'object',n:'Unrelated Chest'},{t:'object',n:'Gordok Tribute',inst:36}]}};
 const d=buildDungeons(value,[],'en').dungeons[0];assert.equal(d.bosses.length,1);assert.equal(d.bosses[0].name,'Gordok Tribute');assert.deepEqual(d.bosses[0].items.map(i=>i.id),[1]);assert.equal(d.bosses[0].items[0].rate,null);
});

test('search selects its only matching source, including tribute, and keeps multiple or empty searches unscoped',()=>{
 const bosses=buildDungeons(catalog,[],'en').dungeons[0].bosses;
 assert.equal(dungeonSearchBoss(bosses,'Shared Sword'),'npc:639');
 const tribute={...bosses[0],key:'object:gordok-tribute',sourceType:'object' as const,items:[{...bosses[0].items[0],name:'古樹天敵'}]};
 assert.equal(dungeonSearchBoss([...bosses,tribute],'古樹'),tribute.key);
 assert.equal(dungeonSearchBoss([...bosses,{...bosses[0],key:'other'}],'Shared Sword'),'all');
 for(const query of ['', '  ', 'no matching item'])assert.equal(dungeonSearchBoss(bosses,query),'all');
});

test('arena NPC references recover existing drops without importing plugin rates or inventing evidence',()=>{
 const value:GrowthCatalog={...catalog,dungeons:[{id:230,n:'Blackrock Depths',status:'classic',bosses:['Ring of Law']}],items:[{id:11726,n:'Savage Gladiator Chain',q:4,c:4,sc:3,inv:5}],sources:{11726:[{t:'drop',npc:9027,n:'Gorosh the Dervish',pct:15,src:'classic'}]}};
 const before=JSON.stringify(value),d=buildDungeons(value,[],'zh-TW').dungeons[0],boss=d.bosses.find(b=>b.key==='npc:9027')!;
 assert.ok(boss.name.includes('高羅什'));assert.equal(boss.trash,false);
 assert.equal(boss.items[0].rate,15);assert.equal(boss.items[0].confirmed,false);assert.equal(boss.items[0].rateReference,true);
 assert.equal(boss.items[0].type?.label,'鎖甲');assert.ok(boss.items[0].sources?.[0].associationReference);
 assert.equal(dungeonSearchBoss(d.bosses,'11726'),boss.key);assert.equal(JSON.stringify(value),before);
 // Reject a matching name with the wrong NPC, an unlisted item pair, and a conflicting explicit instance.
 for(const row of [{t:'drop',npc:999,n:'Gorosh the Dervish'},{t:'drop',npc:9027,n:'Gorosh the Dervish',inst:36}]){
  const result=buildDungeons({...value,sources:{11726:[row]}},[],'en');assert.ok(!result.dungeons[0].bosses.some(b=>b.items.length));
 }
 assert.ok(!buildDungeons({...value,items:[{id:999,n:'Unknown'}],sources:{999:[{t:'drop',npc:9027,n:'Gorosh the Dervish'}]}},[],'en').dungeons[0].bosses.some(b=>b.items.length));
});
test('verified item/object pairs get separate chest and event groups without attaching generic chests',()=>{
 const value:GrowthCatalog={...catalog,dungeons:[{id:230,n:'Blackrock Depths',status:'classic',bosses:[]},{id:429,n:'Dire Maul',status:'classic',bosses:[]}],items:[{id:11925,n:'Ghostshroud',q:3},{id:22305,n:'Ironweave Mantle',q:3},{id:18517,n:'Pattern: Chromatic Cloak',q:3},{id:1,n:'Unrelated'}],sources:{11925:[{t:'object',obj:169243,n:'Chest of The Seven',fv:true,src:'forever'},{t:'object',n:'Chest of The Seven',pct:25,src:'classic'}],22305:[{t:'object',n:'Arena Spoils',pct:34.5,src:'classic'}],18517:[{t:'object',n:"Knot Thimblejack's Cache",pct:2,src:'classic'}],1:[{t:'object',n:'Chest of The Seven'},{t:'object',n:'Large Solid Chest'}]}};
 const result=buildDungeons(value,[],'zh-TW');
 assert.equal(result.dungeons[0].bosses.length,2);assert.equal(result.dungeons[1].bosses.length,1);
 const chest=result.dungeons[0].bosses.find(b=>b.english==='Chest of The Seven')!;
 assert.equal(chest.sourceType,'object');assert.equal(chest.order,null);assert.equal(chest.items.length,1);assert.equal(chest.items[0].confirmed,true);assert.equal(chest.items[0].sources?.length,2);
 assert.ok(chest.items[0].sources?.some(s=>s.rate===25&&s.rateReference));
 assert.ok(!result.dungeons.flatMap(d=>d.bosses).some(b=>b.items.some(i=>i.id===1)));
 assert.ok(!buildDungeons({...value,sources:{11925:[{t:'object',n:'Chest of The Seven',inst:429}]}},[],'en').dungeons.some(d=>d.bosses.some(b=>b.items.length)));
});
test('real catalog retains tribute and restores arena, seven chest and other dungeon sources',async(t)=>{
 const {readFile}=await import('node:fs/promises');
 let value:GrowthCatalog;
 try{value=JSON.parse(await readFile(new URL('../.data/growth/catalog.json',import.meta.url),'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT'){t.skip('Local catalog is not installed');return;}throw error;}
 const result=buildDungeons(value,[],'en');const brd=result.dungeons.find(d=>d.id===230)!;
 assert.ok(brd.bosses.find(b=>b.key==='npc:9027')?.items.some(i=>i.id===11726));
 assert.equal(brd.bosses.find(b=>b.english==='Chest of The Seven')?.items.length,8);
 for(const npc of [9027,9028,9029,9030,9031,9032])assert.ok(brd.bosses.find(b=>b.key===`npc:${npc}`)?.items.length,`arena NPC ${npc}`);
 const dm=result.dungeons.find(d=>d.id===429)!;
 assert.equal(dm.bosses.find(b=>b.key==='object:gordok-tribute')?.items.length,23);
 assert.ok(dm.bosses.find(b=>b.english==="Knot Thimblejack's Cache")?.items.some(i=>i.id===18517));
 assert.ok(dm.bosses.find(b=>b.english==='Isalien')?.items.length);
 assert.ok(result.dungeons.find(d=>d.id===289)?.bosses.find(b=>b.english==='Kirtonos the Herald')?.items.length);
});
test('canonical NPC identity does not confuse a plugin display hint with a creature ID',async()=>{
 const {resolveDungeonCreatureSource}=await import('../src/lib/dungeon-source-reference');
 assert.equal(resolveDungeonCreatureSource({t:'drop',npc:9032,n:'Hedrum the Creeper'},11633)?.instanceId,230);
 assert.equal(resolveDungeonCreatureSource({t:'drop',npc:8271,n:'Hedrum the Creeper'},11633),null);
});

test('global and detail drop searches share punctuation and spacing tolerant matching',async()=>{
 const {matchesDungeonDrop}=await import('../src/lib/dungeons');
 const data=buildDungeons(catalog,[],'en');
 for(const dungeon of data.dungeons)for(const boss of dungeon.bosses)for(const item of boss.items)if(item.id===1){item.name='配方：強效火焰防護藥水';item.english='Recipe: Greater Fire Protection Potion';}
 const drop=data.dungeons[0].bosses.find(b=>b.key==='npc:639')!.items[0];
 for(const query of ['配方強效','配方 強效','配方:強效','Ｒｅｃｉｐｅ Ｇｒｅａｔｅｒ']){
  assert(matchesDungeonDrop(drop,query),query);
  const hits=dungeonSearchMatches(data.dungeons,query);assert.equal(hits.get(36)?.count,1);assert.equal(hits.get(33)?.count,1);
  assert.equal(dungeonSearchBoss(data.dungeons[0].bosses,query),'npc:639');
 }
 assert(!matchesDungeonDrop(drop,'配方強效冰霜'));
});
