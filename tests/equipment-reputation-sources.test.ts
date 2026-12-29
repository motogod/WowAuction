import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildGrowthItems,type GrowthCatalog} from '../src/lib/growth-catalog';
import {supplementEquipmentReputationSources} from '../src/lib/equipment-reputation-sources';
import {hasConfirmedEquipmentSource,recommendEquipment} from '../src/lib/equipment-recommender';
import type {ReputationReference} from '../src/lib/reputation';
const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-18',build:'test',items:[{id:19325,n:"Don Julio's Band",q:4,il:60,rl:55,c:4,sc:0,inv:11,st:[[7,10],[32,14],[31,10],[38,14]],lim:['Band of Don',1,1]}],reputations:[{id:730,n:'Stormpike Guard',side:'Alliance',ranks:{}},{id:729,n:'Frostwolf Clan',side:'Horde',ranks:{}}],dungeons:[],stats:{},sources:{19325:[{t:'vendor',npc:13216,n:'Vendor',src:'classic'}]}};
const reference:ReputationReference={version:1,source:{name:'Classic DB',url:'test',revision:'1'},rewards:[{factionId:730,itemId:19325,rank:7,vendorIds:[13216],price:1,priceQuantity:1,conditionIds:[0]}],vendors:[],official:{19325:{source:'forever',checkedAt:1,localized:{zh_TW:'胡力歐指環'}}}};
const items=(ref:ReputationReference|undefined=reference)=>supplementEquipmentReputationSources(buildGrowthItems(catalog,[],[],'zh-TW'),catalog,[],'zh-TW',ref);
test('explicit vendor references join equipment sources without claiming Forever confirmation',()=>{
 const [ring]=items();assert.equal(ring.name,'胡力歐指環');assert.equal(ring.unique,true);
 const route=ring.routes[0];assert.equal(route.kind,'reputation');assert.equal(route.rep?.rank,7);assert.equal(route.confirmed,false);assert.equal(route.reference,true);assert.equal(route.documented,true);
 assert.equal(hasConfirmedEquipmentSource(ring,'alliance'),true);assert.equal(hasConfirmedEquipmentSource(ring,'horde'),false);
});
test('missing vendor evidence, unverified items and review flags cannot make unknown sources eligible',()=>{
 for(const ref of [{...reference,rewards:[]},{...reference,official:{}},{...reference,reviewIds:[19325]},{...reference,rewards:reference.rewards.map(r=>({...r,vendorIds:[]}))}])assert.equal(hasConfirmedEquipmentSource(items(ref)[0],'alliance'),false);
 assert.equal(hasConfirmedEquipmentSource(items(undefined)[0],'horde'),false);
});
test('documented reputation ring is recommended once and does not bypass level or auction filters',()=>{
 const options={classId:7,level:60,minLevel:1,spec:'enhancement',purpose:'dungeon' as const,faction:'alliance',onlyBuyable:false,budget:null,locks:{},hit:{targetDifference:3}};
 const pool=items(),result=recommendEquipment(pool,{},options);
 assert.equal(Object.values(result.selected).filter(i=>i.id===19325).length,1);
 for(const change of [{faction:'horde'},{level:54},{onlyBuyable:true}])assert.equal(Object.values(recommendEquipment(pool,{}, {...options,...change}).selected).some(i=>i.id===19325),false);
});
