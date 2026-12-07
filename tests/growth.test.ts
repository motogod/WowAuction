import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultGrowthPlan,parseGrowthPlan,growthEligible,growthScore,assignGrowthEquipment,growthActivities,growthMaterials,type GrowthItem,type GrowthGoal} from '../src/lib/growth';
import {buildGrowthItems} from '../src/lib/growth-catalog';
const item=(patch:Partial<GrowthItem>={}):GrowthItem=>({id:1,name:'Test',english:'Test',icon:'',quality:3,level:60,requiredLevel:40,classId:4,subclass:4,inventory:1,stats:[[4,10],[7,5]],armor:100,dps:0,effects:[],routes:[],...patch});
test('growth eligibility respects armor training level, class masks, faction and equipment slots',()=>{
 assert.equal(growthEligible(item(),1,39,'head','alliance'),false);assert.equal(growthEligible(item(),1,40,'head','alliance'),true);assert.equal(growthEligible(item(),8,60,'head','alliance'),false);assert.equal(growthEligible(item({classMask:2}),1,60,'head','alliance'),false);assert.equal(growthEligible(item({side:'h'}),1,60,'head','alliance'),false);assert.equal(growthEligible(item(),1,60,'feet','alliance'),false);
 assert.equal(growthEligible(item({classId:2,subclass:19,inventory:26}),1,60,'ranged','alliance'),false);assert.equal(growthEligible(item({classId:2,subclass:19,inventory:26}),8,60,'ranged','alliance'),true);
});
test('weighted scores use explicit stats and weapon DPS; no item-level or effect guesses',()=>{
 assert.equal(growthScore(item(),{'4':2,'7':1,armor:.1}),35);assert.equal(growthScore(item({stats:[],effects:['Deal 1000 damage'],level:100}),{}),0);
});
test('two-handed equipment clears offhand and unique equipment is not duplicated',()=>{
 const plan=defaultGrowthPlan();plan.equipped.offhand=7;assert.equal(assignGrowthEquipment(plan,'mainhand',item({inventory:17})).equipped.offhand,undefined);
 plan.equipped.ring1=1;const next=assignGrowthEquipment(plan,'ring2',item({unique:true,inventory:11}));assert.equal(next.equipped.ring1,undefined);assert.equal(next.equipped.ring2,1);
});
test('saved plans reject invalid IDs, duplicates, unsupported roles and negative weights',()=>{
 const p=parseGrowthPlan({classId:8,role:'tank',level:999,equipped:{head:-1,invalid:2,feet:3},goals:[{slot:'head',itemId:4},{slot:'head',itemId:5}],weights:{4:-10,5:1,dps:Infinity},reputations:{529:9},materials:{12360:-1}});
 assert.equal(p.classId,8);assert.equal(p.role,'caster');assert.equal(p.level,60);assert.deepEqual(p.equipped,{feet:3});assert.equal(p.goals.length,1);assert.deepEqual(p.weights,{'5':1});assert.deepEqual(p.reputations,{});
});
const crafted=item({routes:[{key:'craft:12',kind:'craft',name:'Recipe',confirmed:true,recipe:{id:12,name:'Recipe',profession:'鍛造',skill:300,output:1,reagents:[{id:12360,name:'奧金錠',icon:'',quantity:12}],book:{id:12717,name:'Book',icon:'',rep:{id:529,name:'Argent Dawn',rank:6},routes:[{key:'dungeon:33',kind:'dungeon',name:'Shadowfang Keep',confirmed:true}]}}}]});
test('activities include recipe-book prerequisites only for self crafting an unlearned recipe',()=>{
 const goals:GrowthGoal[]=[{slot:'head',itemId:1,done:false,craftMode:'self'}],items=new Map([[1,crafted]]);
 assert.deepEqual(growthActivities(goals,items).map(a=>a.key).sort(),['craft:12','dungeon:33','rep:529:6']);assert.equal(growthActivities(goals,items,[12]).length,1);assert.equal(growthActivities([{...goals[0],craftMode:'order'}],items).length,1);
});
test('material checklists sum pending crafts and never fabricate missing quantities',()=>{
 const other=item({id:2,routes:crafted.routes});const items=new Map([[1,crafted],[2,other]]);assert.equal(growthMaterials([{slot:'head',itemId:1,done:false},{slot:'feet',itemId:2,done:false}],items)[0].quantity,24);assert.equal(growthMaterials([{slot:'head',itemId:1,done:true}],items).length,0);
});
test('catalog keeps rep gates on recipe books, labels Classic drops and excludes speculative items',()=>{
 const result=buildGrowthItems({version:1,checkedAt:'2026-12-07',build:'test',items:[{id:1,n:'Helm',c:4,sc:4,inv:1,rl:40,q:4,il:60,st:[[4,10]],ic:1},{id:2,n:'Old',c:4,inv:1,spec:['sod']},{id:12717,n:'Book',rep:[529,6,'Argent Dawn']}],reputations:[],dungeons:[{id:33,n:'Shadowfang Keep'}],stats:{},sources:{1:[{t:'drop',inst:33,n:'Boss',src:'classic'}]}},[],[{id:12,name:'Helm',profession:'鍛造',skill:300,craftedItem:{id:1,name:'Helm'},quantity:1,reagents:[],book:{id:12717,name:'Book'},source:'forever'}],'en');
 assert.equal(result.length,1);assert.equal(result[0].routes.find(r=>r.kind==='dungeon')?.reference,true);assert.equal(result[0].routes.find(r=>r.recipe)?.recipe?.book?.rep?.rank,6);
});
