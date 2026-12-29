import {test} from 'node:test';
import assert from 'node:assert/strict';
import {equipmentRelicAssessment,specializationSchoolWeights} from '../src/lib/equipment-specialization';
import {recommendEquipment,equipmentScore,equipmentWeights,type EquipmentOptions} from '../src/lib/equipment-recommender';
import {normalizeEquipment} from '../src/lib/equipment-stats';
import {equipmentClasses} from '../src/lib/equipment-classes';
import type {GrowthItem} from '../src/lib/growth';
const relic=(id:number,subclass:number,effect:string,extra:Partial<GrowthItem>={}):GrowthItem=>({id,name:`Relic ${id}`,english:`Relic ${id}`,icon:'',quality:3,level:60,requiredLevel:52,classId:4,subclass,inventory:28,stats:[],armor:0,dps:0,effects:[effect],routes:[{key:'vendor:1',name:'Confirmed vendor',kind:'vendor',confirmed:true}],...extra});
const shock=relic(22395,9,'Increases the damage of your Shock spells by 2%.');
const lightning=relic(23199,9,'Increases damage done by Chain Lightning and Lightning Bolt by up to 33.');
const healing=relic(22396,9,'Increases healing done by Lesser Healing Wave by up to 80.');
const options=(classId:number,spec:string,patch:Partial<EquipmentOptions>={}):EquipmentOptions=>({classId,spec,level:60,minLevel:1,purpose:'dungeon',faction:'alliance',onlyBuyable:false,budget:null,locks:{},...patch});
test('enhancement chooses shocks, elemental lightning, restoration healing; effect-only relics are no longer zero score',()=>{
 const pool=[shock,lightning,healing];
 for(const [spec,id] of [['enhancement',22395],['elemental',23199],['shaman-restoration',22396]] as const){const r=recommendEquipment(pool,{},options(7,spec));assert.equal(r.selected.ranged?.id,id);assert.ok(r.score>0);assert.ok(equipmentRelicAssessment(r.selected.ranged!,{classId:7,spec}).effects.length);}
 assert.deepEqual(normalizeEquipment(shock).flat,{});assert.equal(normalizeEquipment(shock).percent.hit,0);
});
test('paladin and druid relics follow their talent abilities rather than item names or item level',()=>{
 const pool=[relic(1,7,'Increases healing done by Flash of Light by up to 83.'),relic(2,7,'Increases the melee attack power bonus of your Seal of the Crusader by 48 and the Holy damage increase of your Judgement of the Crusader by 33.'),relic(3,7,'Increases the Block Value of your shield by 30% while Holy Shield is active.'),relic(4,8,'Reduces the energy cost of Claw and Rake by 2.'),relic(5,8,'Increases the damage of your Moonfire spell by up to 33.'),relic(6,8,'Increases the initial healing of Regrowth by 5% when cast on a target affected by your Rejuvenation.')];
 for(const [cls,spec,id]of [[2,'paladin-holy',1],[2,'retribution',2],[2,'paladin-protection',3],[11,'feral',4],[11,'balance',5],[11,'druid-restoration',6]] as const)assert.equal(recommendEquipment(pool,{},options(cls,spec)).selected.ranged?.id,id);
});
test('relic affinity never bypasses confirmed acquisition, class, level, budget or availability checks',()=>{
 assert.equal(recommendEquipment([{...shock,routes:[]}],{},options(7,'enhancement')).selected.ranged,undefined);
 assert.equal(recommendEquipment([shock],{},options(7,'enhancement',{level:51})).selected.ranged,undefined);
 assert.equal(recommendEquipment([shock],{},options(8,'fire')).selected.ranged,undefined);
 assert.equal(recommendEquipment([shock],{},options(7,'enhancement',{onlyBuyable:true})).selected.ranged,undefined);
 assert.equal(recommendEquipment([shock],{22395:100},options(7,'enhancement',{budget:99})).selected.ranged,undefined);
 assert.equal(recommendEquipment([shock,lightning],{},options(7,'elemental',{locks:{ranged:22395}})).selected.ranged?.id,22395);
});
test('only supported effect descriptions count; names, proc text, and exaggerated unknown bonuses do not',()=>{
 for(const effect of ['', 'Lightning Storm Shock +999 damage','Chance on hit: Increases the damage of your Shock spells by 2%.','Increases the damage of your Shock spells by 2% for 15 sec.'])assert.equal(equipmentRelicAssessment(relic(1,9,effect,{name:'Best Shock Totem'}),{classId:7,spec:'enhancement'}).score,0);
 assert.equal(equipmentRelicAssessment({...shock,effects:[...shock.effects,...shock.effects]},{classId:7,spec:'enhancement'}).score,equipmentRelicAssessment(shock,{classId:7,spec:'enhancement'}).score);
});
test('all 27 talent profiles have bounded school weights and school bonuses remain school specific',()=>{
 for(const cls of equipmentClasses)for(const spec of cls.specs){const weights=specializationSchoolWeights({classId:cls.id,spec:spec.id});assert.ok(Object.values(weights).reduce((a,b)=>a+b,0)<=1.000001);}
 const fire=relic(1,0,'Increases damage done by Fire spells and effects by up to 29.',{inventory:11,requiredLevel:1}),frost={...fire,id:2,effects:[],stats:[[87,29]] as [number,number][]};
 assert.equal(normalizeEquipment(fire).flat[85],29);assert.equal(normalizeEquipment(fire).flat[45],undefined);
 assert.equal(recommendEquipment([fire,frost],{},options(8,'fire')).selected.ring1?.id,1);
 assert.equal(recommendEquipment([fire,frost],{},options(8,'frost')).selected.ring1?.id,2);
 assert.equal(equipmentScore(fire,'ring1',equipmentWeights(options(8,'frost')),options(8,'frost')),0);
 const timed={...fire,id:3,effects:['Increases damage done by Fire spells and effects by up to 29 for 15 sec.']};assert.equal(normalizeEquipment(timed).flat[85],undefined);
});

test('explicit conditional relic effects retain their conditions without being converted into permanent stats',()=>{
 const wrath=relic(249441,8,'Causes Wrath to have a 50% chance to restore 35 Mana.');
 assert.ok(equipmentRelicAssessment(wrath,{classId:11,spec:'balance'}).score>0);
 assert.match(equipmentRelicAssessment(wrath,{classId:11,spec:'balance'}).effects[0],/50%/);
 assert.deepEqual(normalizeEquipment(wrath).flat,{});
 assert.equal(equipmentRelicAssessment(wrath,{classId:11,spec:'feral'}).score,0);
 const undead=relic(249397,7,'Increases your damage against Undead by 1%.');
 assert.equal(equipmentRelicAssessment(undead,{classId:2,spec:'retribution'}).score,0);
});
