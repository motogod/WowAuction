import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReputations} from '../src/lib/reputation';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-07',build:'test',items:[{id:1,n:'Sword',c:2,q:3,il:60,ic:1},{id:2,n:'Recipe: Test',c:9,q:2,ic:2},{id:3,n:'Food',c:0,q:1,ic:3},{id:4,n:'Sword variant',c:2,q:3,ic:4},{id:5,n:'Seasonal',c:4,spec:['sod'],rep:[529,6]},{id:6,n:'Gate only',c:4,q:4,rep:[529,7]},{id:7,n:'Missing rank',c:4,rep:[529,99]}],reputations:[{id:529,n:'Argent Dawn',ranks:{Friendly:[{id:3,n:'Food'}],Honored:[{id:1,n:'Sword',ids:[1,4]},{id:2,n:'Recipe: Test'}],Revered:[{id:1,n:'Sword'}]},vendors:[]},{id:87,n:'Bloodsail Buccaneers',side:'Alliance',ranks:{},vendors:[]}],dungeons:[],stats:{},sources:{1:[{t:'vendor',fv:true}]}};
test('reputation lists all factions and reward types with explicit rank gates, preserving item variants',()=>{
 const result=buildReputations(catalog,[],'zh-TW');assert.equal(result.factions.length,2);const f=result.factions[0];assert.equal(f.name,'銀色黎明');assert.deepEqual(f.rewards.map(i=>i.id),[3,1,2,4,6]);assert.equal(f.rewards.find(i=>i.id===1)?.rank,5);assert.equal(f.rewards.find(i=>i.id===1)?.confirmed,true);assert.equal(f.rewards.find(i=>i.id===2)?.category,'recipe');assert.equal(f.rewards.find(i=>i.id===3)?.category,'other');assert.equal(f.rewards.find(i=>i.id===6)?.origin,'requirement');assert.equal(result.factions[1].rewards.length,0);
});
test('reputation uses available localized names but falls back to original names instead of missing-name placeholders',()=>{
 const metadata=[{id:1,name:'測試劍',english:'Sword',localized:{ko:{name:'검'}},category:'劍',icon:'local.png',checkedAt:''},{id:2,name:'中文名稱待補齊',english:'Recipe: Test',category:'',icon:null,checkedAt:''}];
 assert.equal(buildReputations(catalog,metadata,'zh-TW').factions[0].rewards.find(i=>i.id===1)?.name,'測試劍');assert.equal(buildReputations(catalog,metadata,'ko').factions[0].rewards.find(i=>i.id===1)?.name,'검');assert.equal(buildReputations(catalog,metadata,'zh-TW').factions[0].rewards.find(i=>i.id===2)?.name,'Recipe: Test');assert.equal(buildReputations(catalog,metadata,'en').factions[0].name,'Argent Dawn');
});

test('classic vendor gates fill missing relations without overriding recorded gates; official purchase price wins over reference prices',()=>{
 const ref={version:1 as const,source:{name:'Classic',url:'https://example.com',revision:'abc'},rewards:[{factionId:87,itemId:3,rank:5,vendorIds:[10],price:500,priceQuantity:20,conditionIds:[5]},{factionId:529,itemId:1,rank:7,vendorIds:[10],price:999,priceQuantity:1,conditionIds:[]}],vendors:[{id:10,name:'Vendor',localized:{'zh-TW':'商人'},zone:'Zone',coordinates:'1, 2',confirmed:false}],official:{'1':{source:'forever' as const,checkedAt:1,purchasePrice:1000,purchaseQuantity:2,localized:{zh_TW:'官方名稱'}}}};
 const result=buildReputations(catalog,[],'zh-TW',ref);const reward=result.factions[1].rewards[0];assert.equal(reward.id,3);assert.equal(reward.rank,5);assert.equal(reward.rankReference,true);assert.equal(reward.confirmed,false);assert.equal(reward.purchasePrice,500);assert.equal(reward.purchaseQuantity,20);assert.equal(reward.priceReference,true);assert.equal(result.factions[1].vendors[0].name,'商人');
 const original=result.factions[0].rewards.find(i=>i.id===1)!;assert.equal(original.rank,5);assert.equal(original.rankReference,false);assert.equal(original.purchasePrice,1000);assert.equal(original.purchaseQuantity,2);assert.equal(original.priceReference,false);assert.equal(original.name,'官方名稱');
});
test('client-only modified variants are labeled for review without removing the underlying source records',()=>{
 const variantCatalog={...catalog,items:catalog.items.map(i=>i.id===4?{...i,hf:1}:i)};const variant=buildReputations(variantCatalog,[],'en').factions[0].rewards.find(i=>i.id===4);assert.equal(variant?.needsReview,true);
 const confirmed={...variantCatalog,sources:{...variantCatalog.sources,4:[{t:'vendor',fv:true}]}};assert.equal(buildReputations(confirmed,[],'en').factions[0].rewards.find(i=>i.id===4)?.needsReview,false);
});
test('reputation quest cards use explicit positive quest relations and preserve the full upstream count',()=>{
 const value={...catalog,reputations:catalog.reputations.map(f=>({...f,quests:{count:15,top:[{id:8371,t:'Concerted Efforts',v:150,lv:60,side:'a',fv:1},{id:8371,t:'Duplicate',v:150,lv:60},{id:8114,t:'Control Four Bases',v:1000,lv:60,side:'a'},{id:99,t:'Not a reward',v:0}]}}))};
 const faction=buildReputations(value,[],'en').factions[0];
 assert.equal(faction.questCount,15);assert.equal(faction.quests?.length,2);
 assert.equal(faction.quests?.find(q=>q.id===8371)?.confirmed,true);
 assert.equal(faction.quests?.find(q=>q.id===8114)?.confirmed,false);
 assert.equal(faction.quests?.find(q=>q.id===8371)?.points,150);
});

test('recorded barter rewards keep unknown reputation gates separate from neutral and retain currency quantities',()=>{
 const ref={version:1 as const,source:{name:'ForeverDB',url:'https://foreverdb.net/data/vendors.json',revision:'2026-12-10'},rewards:[],vendors:[],official:{},relatedRewards:[{factionId:529,itemId:3,vendorId:256629,currencyId:1,quantity:15,source:'https://foreverdb.net/data/vendors.json',checkedAt:'2026-12-10'}]};
 const faction=buildReputations(catalog,[],'en',ref).factions[0];
 const item=faction.rewards.find(row=>row.id===3)!;
 assert.equal(item.rank,4); // An existing explicit gate remains authoritative.
 assert.equal(item.exchange?.quantity,15);
 const noGate={...catalog,reputations:[{id:2747,n:'Barkskin Burrow',ranks:{}}]};
 const unknown=buildReputations(noGate,[],'zh-TW',{...ref,relatedRewards:ref.relatedRewards.map(row=>({...row,factionId:2747}))}).factions[0];
 assert.equal(unknown.name,'樹皮地穴');assert.equal(unknown.rewards[0].rank,-1);assert.equal(unknown.rewards.length,1);
});

test('commerce profession offers fill both factions with the recipe, Favor price and exact vendors',()=>{
 const value:GrowthCatalog={...catalog,items:[{id:250387,n:'Recipe: Elixir of the Grizzly',c:9,q:1,ic:134939}],reputations:[{id:2586,n:'Azeroth Commerce Authority',side:'Alliance',ranks:{},vendors:[]},{id:2587,n:'Durotar Supply and Logistics',side:'Horde',ranks:{},vendors:[]}],sources:{}};
 const before=JSON.stringify(value),data=buildReputations(value,[],'zh-TW');
 for(const f of data.factions){
  const recipe=f.rewards.find(i=>i.id===250387)!;assert.ok(recipe);assert.equal(recipe.name,'配方：灰熊藥劑');assert.equal(recipe.category,'recipe');assert.equal(recipe.rank,5);assert.equal(recipe.rankReference,false);assert.equal(recipe.standingReference,true);assert.equal(recipe.confirmed,false);
  assert.deepEqual(recipe.exchange,{name:'商人貢獻點',quantity:240});assert.equal(recipe.purchasePrice,null);
  const vendorId=f.id===2586?256729:248196;assert.deepEqual(recipe.vendorIds,[vendorId]);assert.ok(f.vendors.some(v=>v.id===vendorId));assert.ok(!f.vendors.some(v=>v.id===(f.id===2586?248196:256729)));
 }
 assert.equal(JSON.stringify(value),before);
});
test('vendor standing stays unknown unless stated and does not replace an existing gate or official localization',()=>{
 const value:GrowthCatalog={...catalog,items:[{id:250376,n:'Recipe: Lesser Mageblood Elixir',c:9,q:1},{id:250387,n:'Recipe: Elixir of the Grizzly',c:9,q:1}],reputations:[{id:2586,n:'Azeroth Commerce Authority',ranks:{Exalted:[{id:250387,n:'Recipe: Elixir of the Grizzly'}]}}],sources:{}};
 const d=buildReputations(value,[],'en').factions[0];assert.equal(d.rewards.find(i=>i.id===250376)?.rank,-1);assert.equal(d.rewards.find(i=>i.id===250387)?.rank,7);
 // An arbitrary shop item with no explicit faction gate or known Favor offer is not swept in.
 const unrelated={...value,items:[...value.items,{id:159,n:'Refreshing Spring Water',c:0,q:1}]};assert.ok(!buildReputations(unrelated,[],'en').factions[0].rewards.some(i=>i.id===159));
});
