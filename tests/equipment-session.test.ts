import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEquipmentSessionCache,type EquipmentSession} from '../src/lib/equipment-session';
import {recommendEquipment} from '../src/lib/equipment-recommender';
import type {GrowthItem} from '../src/lib/growth';
const item:GrowthItem={id:101,name:'測試頭盔',english:'Test helmet',icon:'',quality:3,level:60,requiredLevel:50,classId:4,subclass:1,inventory:1,stats:[[5,20]],armor:50,dps:0,effects:[],routes:[{key:'q:1',kind:'quest',name:'已確認任務',confirmed:true}]};
const state=(market='tw-house-110',locale:EquipmentSession['locale']='zh-TW'):EquipmentSession=>({market,locale,choice:{level:'60',classId:8,spec:'frost',purpose:'dungeon'},hitSettings:{targetDifference:'3',weaponSkill:'',externalHit:'2',targetPercent:''},result:{...recommendEquipment([item],{101:12345},{classId:8,level:60,minLevel:1,spec:'frost',purpose:'dungeon',faction:'alliance',onlyBuyable:false,budget:null,locks:{head:101}}),prices:{101:12345},updatedAt:'2026-12-18T01:00:00Z',catalogAt:'2026-12-18'},buyable:false,budget:'',slot:'head',locks:{head:101},paused:true,character:{id:'human-8-female',classId:8},characterSpec:'frost'});
const storage=()=>{const map=new Map<string,string>();return {map,getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value);}};};
test('navigation and a new page instance recover the exact result, locks, conditions, slot and character',()=>{
 const disk=storage(),first=createEquipmentSessionCache(()=>disk),snapshot=state();first.write(snapshot);
 assert.deepEqual(first.read(snapshot.market,snapshot.locale),snapshot);
 const reloaded=createEquipmentSessionCache(()=>disk);assert.deepEqual(reloaded.read(snapshot.market,snapshot.locale),snapshot);
 assert.equal(reloaded.read('tw-house-113','zh-TW'),undefined);assert.equal(reloaded.read(snapshot.market,'en'),undefined);
});
test('searched candidates survive a session reload',()=>{
 const disk=storage(),snapshot=state(),searched={...item,id:102,name:'搜尋加入的頭盔'};
 snapshot.result={...snapshot.result!,manualCandidates:{head:[searched]},candidates:{...snapshot.result!.candidates,head:[...snapshot.result!.candidates.head!,searched]}};
 createEquipmentSessionCache(()=>disk).write(snapshot);
 const restored=createEquipmentSessionCache(()=>disk).read(snapshot.market,snapshot.locale);
 assert.equal(restored?.result?.manualCandidates?.head?.[0].id,102);
 assert(restored?.result?.candidates.head?.some(candidate=>candidate.id===102));
});
test('separate market/language sessions survive together and drafts replace obsolete results',()=>{
 const disk=storage(),cache=createEquipmentSessionCache(()=>disk),a=state(),b=state('tw-house-113'),c=state('tw-house-110','en');cache.write(a);cache.write(b);cache.write(c);
 const reloaded=createEquipmentSessionCache(()=>disk);for(const snapshot of [a,b,c])assert.deepEqual(reloaded.read(snapshot.market,snapshot.locale),snapshot);
 const draft={...a,result:null,locks:{},choice:{...a.choice,spec:null}};cache.write(draft);assert.equal(createEquipmentSessionCache(()=>disk).read(a.market,a.locale)?.result,null);
});
test('corrupt or outdated snapshots and malformed results are ignored instead of crashing the page',()=>{
 for(const payload of ['bad json',JSON.stringify({version:2,entries:[state()]}),JSON.stringify({version:1,entries:[{...state(),result:{selected:{}}}]}),JSON.stringify({version:1,entries:[{...state(),result:{...state().result,candidateScores:{head:{101:{bad:true}}}}}]}),JSON.stringify({version:1,entries:[{...state(),result:{...state().result,benefits:{...state().result!.benefits,notes:[{}]}}}]})]){
  const cache=createEquipmentSessionCache(()=>({getItem:()=>payload,setItem:()=>{}}));assert.equal(cache.read('tw-house-110','zh-TW'),undefined);
 }
});
test('blocked storage keeps navigation working in memory and quota pressure retains the latest session',()=>{
 const cache=createEquipmentSessionCache(()=>{throw Error('blocked');}),snapshot=state();assert.doesNotThrow(()=>cache.write(snapshot));assert.deepEqual(cache.read(snapshot.market,snapshot.locale),snapshot);
 const disk=storage(),limited={getItem:disk.getItem,setItem:(key:string,value:string)=>{if(JSON.parse(value).entries.length>1)throw Error('quota');disk.setItem(key,value);}},sessions=createEquipmentSessionCache(()=>limited),latest=state('tw-house-113');sessions.write(snapshot);sessions.write(latest);
 assert.deepEqual(sessions.read(snapshot.market,snapshot.locale),snapshot);const fresh=createEquipmentSessionCache(()=>disk);assert.deepEqual(fresh.read(latest.market,latest.locale),latest);assert.equal(fresh.read(snapshot.market,snapshot.locale),undefined);
});
test('LRU bounds retained contexts without evicting the market most recently revisited',()=>{
 const cache=createEquipmentSessionCache(()=>undefined);for(const id of [110,111,113,114])cache.write(state(`tw-house-${id}`));cache.read('tw-house-110','zh-TW');cache.write(state('tw-house-116'));
 assert.ok(cache.read('tw-house-110','zh-TW'));assert.equal(cache.read('tw-house-111','zh-TW'),undefined);
});

test('unfinished edited conditions retain the previous completed result and its original market across navigation',()=>{
 const disk=storage(),cache=createEquipmentSessionCache(()=>disk),original=state();
 const snapshot={...original,market:'tw-house-113',resultMarket:original.market,choice:{level:'50',classId:7,spec:null,purpose:'battleground' as const,encounter:null}};
 cache.write(snapshot);const restored=createEquipmentSessionCache(()=>disk).read(snapshot.market,snapshot.locale);
 assert.deepEqual(restored,snapshot);assert.equal(restored?.result?.options.classId,8);assert.equal(restored?.choice.classId,7);assert.equal(restored?.resultMarket,'tw-house-110');
});
