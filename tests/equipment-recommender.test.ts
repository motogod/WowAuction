import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recommendEquipment,type EquipmentOptions} from '../src/lib/equipment-recommender';
import type {GrowthItem} from '../src/lib/growth';
const options:EquipmentOptions={level:60,minLevel:1,spec:'fury',purpose:'dungeon',faction:'alliance',onlyBuyable:false,budget:null,locks:{}};
const item=(id:number,inventory:number,extra:Partial<GrowthItem>={}):GrowthItem=>({id,name:`Item ${id}`,english:`Item ${id}`,icon:'',quality:3,level:60,requiredLevel:40,classId:4,subclass:4,inventory,stats:[[4,10]],armor:100,dps:0,effects:[],routes:[{key:'vendor:1',kind:'vendor',name:'Known vendor',confirmed:true}],...extra});
test('level, faction, class restrictions and pre-40 armor are enforced',()=>{
 const pool=[item(1,1),item(2,1,{requiredLevel:61}),item(3,1,{side:'h'}),item(4,1,{classMask:2}),item(5,1,{requiredLevel:30,subclass:3}),item(6,1,{requiredLevel:20})];
 const r=recommendEquipment(pool,{}, {...options,level:35});assert.equal(r.selected.head?.id,5);
});
test('two-handed Arms blocks offhand and Protection requires a shield',()=>{
 const pool=[item(1,17,{classId:2,subclass:8,dps:50}),item(2,13,{classId:2,subclass:7,dps:40}),item(3,14,{subclass:6})];
 const arms=recommendEquipment(pool,{}, {...options,spec:'arms'});assert.equal(arms.selected.mainhand?.id,1);assert.equal(arms.selected.offhand,undefined);
 const tank=recommendEquipment(pool,{}, {...options,spec:'protection'});assert.equal(tank.selected.mainhand?.id,2);assert.equal(tank.selected.offhand?.id,3);
});
test('locked unique rings reserve their item before other slots are filled',()=>{
 const a=item(1,11,{subclass:0,unique:true,stats:[[4,30]]}),b=item(2,11,{subclass:0});
 const r=recommendEquipment([a,b],{}, {...options,locks:{ring2:1}});assert.equal(r.selected.ring2?.id,1);assert.equal(r.selected.ring1?.id,2);
});
test('prices filter candidates, count repeated purchases and preserve locks',()=>{
 const a=item(1,11,{subclass:0}),b=item(2,1);
 const r=recommendEquipment([a,b],{1:200,2:900},{...options,onlyBuyable:true,budget:300,locks:{ring1:1}});
 assert.equal(r.selected.head,undefined);assert.equal(r.buyableCount,2);assert.equal(r.totalPrice,400);assert.equal(r.selected.ring1?.id,1);
});
test('ranged weapon DPS cannot dominate melee stat recommendations; invalid locks are reported',()=>{
 const a=item(1,15,{classId:2,subclass:2,dps:999,stats:[[4,1]]}),b=item(2,15,{classId:2,subclass:2,dps:1,stats:[[4,20]]});
 const r=recommendEquipment([a,b],{}, {...options,locks:{head:999}});assert.equal(r.selected.ranged?.id,2);assert.equal(r.warnings.length,1);
});
test('Fury before level 20 uses a one-handed weapon and shield, then unlocks dual wield',()=>{
 const pool=[item(1,17,{classId:2,subclass:8,dps:100,requiredLevel:1}),item(2,13,{classId:2,subclass:7,dps:20,requiredLevel:1}),item(3,14,{subclass:6,requiredLevel:1})];
 const low=recommendEquipment(pool,{}, {...options,level:19});assert.equal(low.selected.mainhand?.id,2);assert.equal(low.selected.offhand?.id,3);
 const high=recommendEquipment(pool,{}, {...options,level:20});assert.equal(high.selected.mainhand?.id,2);assert.equal(high.selected.offhand?.id,2);
});
test('mage cloth and caster stats replace warrior armor and weapon-DPS assumptions',()=>{
 const pool=[item(1,1,{subclass:4,stats:[[4,999]]}),item(2,1,{subclass:1,stats:[[5,20],[45,30]]}),item(3,17,{classId:2,subclass:10,dps:999,stats:[[4,50]]}),item(4,17,{classId:2,subclass:10,dps:1,stats:[[5,20],[45,30]]})];
 const r=recommendEquipment(pool,{}, {...options,classId:8,spec:'frost'});assert.equal(r.selected.head?.id,2);assert.equal(r.selected.mainhand?.id,4);
});
test('hunter ranged damage contributes to recommendations while melee weapon damage does not',()=>{
 const pool=[item(1,15,{classId:2,subclass:2,dps:50,stats:[]}),item(2,15,{classId:2,subclass:2,dps:1,stats:[[3,1]]}),item(3,17,{classId:2,subclass:6,dps:999,stats:[[4,1]]}),item(4,17,{classId:2,subclass:6,dps:1,stats:[[3,40]]})];
 const r=recommendEquipment(pool,{}, {...options,classId:3,spec:'marksmanship'});assert.equal(r.selected.ranged?.id,1);assert.equal(r.selected.mainhand?.id,4);
});
test('rogues do not gain an offhand before level ten',()=>{
 const blade=item(1,13,{classId:2,subclass:15,dps:10,requiredLevel:1});
 assert.equal(recommendEquipment([blade],{}, {...options,classId:4,spec:'combat',level:9}).selected.offhand,undefined);
 assert.equal(recommendEquipment([blade],{}, {...options,classId:4,spec:'combat',level:10}).selected.offhand?.id,1);
});

test('unknown, unconfirmed and incomplete crafting sources are excluded even with auction prices',()=>{
 const unknown=item(1,1,{routes:[],stats:[[4,999]]});
 const reference=item(2,1,{routes:[{key:'drop:1',kind:'dungeon',name:'Reference only',confirmed:false}],stats:[[4,900]]});
 const clue=item(3,1,{routes:[{key:'craft-clue:1',kind:'craft',name:'Craft clue',confirmed:true}],stats:[[4,800]]});
 const known=item(4,1);
 const r=recommendEquipment([unknown,reference,clue,known],{1:10,2:20,3:30},{...options,locks:{head:1}});
 assert.equal(r.selected.head?.id,4);assert.deepEqual(r.candidates.head?.map(i=>i.id),[4]);assert.equal(r.warnings.length,1);
});
test('set scoring reduces excess hit and keeps an explicit locked piece',()=>{
 const hit=item(1,1,{stats:[[31,60],[4,5]]}),damage=item(2,1,{stats:[[4,40]]}),ring=item(3,11,{subclass:0,stats:[[31,60]]});
 const r=recommendEquipment([hit,damage,ring],{}, {...options,locks:{ring1:3},hit:{targetPercent:6}});
 assert.equal(r.selected.head?.id,2);assert.equal(r.selected.ring1?.id,3);assert.equal(r.hit.gear,12);
});
test('weapon pairs compare a staff against both caster hands',()=>{
 const staff=item(1,17,{classId:2,subclass:10,stats:[[45,50]]});
 const blade=item(2,13,{classId:2,subclass:15,stats:[[45,30]]});
 const off=item(3,23,{subclass:0,stats:[[45,30]]});
 const r=recommendEquipment([staff,blade,off],{}, {...options,classId:8,spec:'frost'});
 assert.equal(r.selected.mainhand?.id,2);assert.equal(r.selected.offhand?.id,3);
});

test('a single quest cannot supply two rings, including different choice rewards',()=>{
 const route={key:'quest:1144',kind:'quest' as const,name:'Willix the Importer',confirmed:true,choice:true};
 const ring=item(6750,11,{subclass:0,requiredLevel:27,stats:[[5,5]],routes:[route]});
 const alternative={...ring,id:6748};
 const fallback=item(100,11,{subclass:0,requiredLevel:20,stats:[[5,1]]});
 const result=recommendEquipment([ring,alternative,fallback],{},{...options,classId:8,level:30,spec:'frost',locks:{ring2:ring.id}});
 assert.equal(result.selected.ring2?.id,6750);
 assert.equal(result.selected.ring1?.id,100);
 assert.deepEqual(result.candidates.ring1?.map(i=>i.id),[100]);
});
