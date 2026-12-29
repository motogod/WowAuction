import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyEquipmentSwap,carrySearchedCandidates,orderEquipmentCandidates} from '../src/lib/equipment-local-swap';
import {recommendEquipment,equipmentSetScore,type EquipmentOptions,type EquipmentResult} from '../src/lib/equipment-recommender';
import type {GrowthItem} from '../src/lib/growth';
const item=(id:number,inventory:number,patch:Partial<GrowthItem>={}):GrowthItem=>({id,name:`Item ${id}`,english:`Item ${id}`,icon:'',quality:3,level:60,requiredLevel:1,classId:4,subclass:1,inventory,stats:[[5,10]],armor:20,dps:0,effects:[],routes:[{key:'vendor:1',name:'Known vendor',kind:'vendor',confirmed:true}],...patch});
const options:EquipmentOptions={classId:8,level:60,minLevel:1,spec:'frost',purpose:'dungeon',faction:'alliance',onlyBuyable:false,budget:null,locks:{},hit:{targetDifference:3}};
const result=(items:GrowthItem[],patch:Partial<EquipmentOptions>={},prices:Record<number,number>={}):EquipmentResult=>({...recommendEquipment(items,prices,{...options,...patch}),prices,updatedAt:'2026-12-18T00:00:00Z',catalogAt:'2026-12-18'});
test('manual swap preserves other equipped items and updates only derived totals, hit, benefits and scores',()=>{
 const head=item(1,1,{stats:[[5,40]]}),a=item(2,6,{stats:[[5,30],[31,20]]}),b=item(3,6,{stats:[[5,10],[31,10]]});
 const before=result([head,a,b],{}, {1:10,2:20,3:30}),original=JSON.stringify(before),next=applyEquipmentSwap(before,'waist',3,{head:1});assert.ok(next);
 assert.equal(next.result.selected.head,before.selected.head);assert.equal(next.result.selected.waist?.id,3);assert.equal(next.result.totals[5],50);assert.equal(next.result.hit.gear,1);assert.equal(next.result.totalPrice,40);assert.deepEqual(next.locks,{head:1});
 assert.equal(next.result.score,equipmentSetScore(next.result.selected,next.result.weights,next.result.options));
 assert.equal(next.result.candidateScores.waist?.[2],equipmentSetScore({...next.result.selected,waist:a},next.result.weights,next.result.options));
 assert.equal(next.result.benefits.metrics.find(m=>m.id==='mana')?.from.some(source=>source.itemId===2),false);
 assert.equal(next.result.updatedAt,before.updatedAt);assert.equal(JSON.stringify(before),original);
});
test('searched candidates remain visible after a swap, and swapping never locks the new item',()=>{
 const heads=Array.from({length:14},(_,index)=>item(index+1,1,{stats:[[5,30-index]]}));
 const before=result(heads);
 const searched=heads[13];
 const withSearch={...before,manualCandidates:{head:[searched]},candidates:{...before.candidates,head:[searched,...before.candidates.head!]}};
 const next=applyEquipmentSwap(withSearch,'head',2,{});
 assert.ok(next);
 assert.deepEqual(next.locks,{});
 assert(next.result.candidates.head?.some(candidate=>candidate.id===searched.id));
 assert.equal(next.result.manualCandidates?.head?.[0].id,searched.id);
 const lockedSwap=applyEquipmentSwap(withSearch,'head',2,{head:1});
 assert.ok(lockedSwap);
 assert.deepEqual(lockedSwap.locks,{});
 const rerolled=carrySearchedCandidates(result(heads),withSearch);
 assert(rerolled.candidates.head?.some(candidate=>candidate.id===searched.id));
 assert.equal(rerolled.manualCandidates?.head?.[0].id,searched.id);
 assert.deepEqual(orderEquipmentCandidates([heads[13],heads[0],heads[1]],{[heads[13].id]:5,[heads[0].id]:15,[heads[1].id]:10},[heads[13]]).map(candidate=>candidate.id),[heads[13].id,heads[0].id,heads[1].id]);
 const ranked=rerolled.candidates.head!;
 assert.equal(ranked[0].id,searched.id);
 assert(ranked.slice(2).every((candidate,index)=>rerolled.candidateScores.head![ranked[index+1].id]>=rerolled.candidateScores.head![candidate.id]));
});
test('switching a two-hander removes only the offhand and its lock; reserved offhand choices return for a one-hander',()=>{
 const staff=item(10,17,{classId:2,subclass:10,stats:[[5,100]]}),sword=item(11,21,{classId:2,subclass:7,stats:[[5,10]]}),orb=item(12,23,{subclass:0,stats:[[5,20]]}),head=item(13,1);
 let current=result([staff,sword,orb,head]);assert.equal(current.selected.mainhand?.id,10);assert.equal(current.selected.offhand,undefined);
 const one=applyEquipmentSwap(current,'mainhand',11,{head:13});assert.ok(one);assert.ok(one.result.candidates.offhand?.some(i=>i.id===12));assert.equal(one.result.selected.offhand,undefined);
 const off=applyEquipmentSwap(one.result,'offhand',12,one.locks);assert.ok(off);assert.equal(off.result.selected.offhand?.id,12);
 const two=applyEquipmentSwap(off.result,'mainhand',10,off.locks);assert.ok(two);assert.equal(two.result.selected.offhand,undefined);assert.equal(two.locks.offhand,undefined);assert.equal(two.result.selected.head?.id,13);assert.equal(two.locks.head,13);
 assert.equal(two.result.candidates.offhand?.length,0);
});
test('unknown IDs, wrong slots, unknown sources, level and uniqueness conflicts cannot be applied',()=>{
 const unique=item(20,11,{subclass:0,unique:true,stats:[[5,50]]}),other=item(21,11,{subclass:0,stats:[[5,20]]}),third=item(22,11,{subclass:0,stats:[[5,10]]});
 const before=result([unique,other,third]);assert.equal(applyEquipmentSwap(before,'ring1',999,{}),null);assert.equal(applyEquipmentSwap(before,'head',21,{}),null);
 const conflict={...before,candidates:{...before.candidates,ring2:[unique]}};assert.equal(applyEquipmentSwap(conflict,'ring2',20,{}),null);
 for(const invalid of [{...third,routes:[]},{...third,requiredLevel:61}])assert.equal(applyEquipmentSwap({...before,candidates:{...before.candidates,ring2:[invalid]}},'ring2',22,{}),null);
});
test('old saved results without reserves can still swap known candidates and do not fetch anything',()=>{
 const before=result([item(1,1,{stats:[[5,20]]}),item(2,1,{stats:[[5,10]]})]);delete before.replacementPool;
 const next=applyEquipmentSwap(before,'head',2,{});assert.ok(next);assert.equal(next.result.selected.head?.id,2);assert.ok(next.result.replacementPool?.head?.some(i=>i.id===1));
});
