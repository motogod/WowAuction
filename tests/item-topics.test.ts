import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTopicItems,topicItemSet} from '../src/lib/item-topics';
import type {CraftRecipe} from '../src/lib/crafting';
import type {ItemClassification} from '../src/lib/item-categories';
const type=(classId:number,subclassId:number):ItemClassification=>({classId,subclassId,className:'類別',subclassName:'子類',source:'forever'});
const recipe=(id:number,profession:string,inputs:number[]):CraftRecipe=>({id,name:'配方',profession,skill:null,craftedItem:{id,name:'產物'},quantity:1,reagents:inputs.map(id=>({item:{id,name:'材料'},quantity:1})),source:'forever'});
test('topic materials use official classes and do not confuse cloth equipment with cloth',()=>{
 const topics=buildTopicItems([{id:1,classification:type(7,5)},{id:2,classification:type(4,1)},{id:3,classification:type(7,9)},{id:4,classification:type(7,12)},{id:5,classification:null}],[]);
 assert.deepEqual(topics.cloth,[1]);assert.deepEqual(topics.herbs,[3]);assert.deepEqual(topics.enchanting,[4]);assert.deepEqual(topics.raid,[]);
});
test('recipe inputs define profession topics and intermediate goods without guessing names',()=>{
 const topics=buildTopicItems([{id:1,classification:type(7,7)},{id:2,classification:type(7,8)},{id:3,classification:type(7,1)},{id:4,classification:type(4,4)}],[recipe(3,'工程學',[1]),recipe(4,'鍛造',[3]),recipe(6,'烹飪',[2])]);
 assert.deepEqual(topics.engineering,[1,3]);assert.deepEqual(topics.processed,[3]);assert.deepEqual(topics.profession,[1,2,3]);assert.deepEqual(topics.cooking,[2]);
});
test('reference baskets cover gems, raid, PvP and task cloth while topics may overlap',()=>{
 const topics=buildTopicItems([{id:12363},{id:5634},{id:13446},{id:14047,classification:type(7,5)},{id:5,classification:type(0,0)},{id:6,classification:type(6,3)}],[]);
 assert.deepEqual(topics.gems,[12363]);assert(topics.pvp?.includes(5634));assert(topics.pvp?.includes(13446));assert(topics.raid?.includes(13446));assert(topics.quests?.includes(14047));assert.deepEqual(topics.ammo,[5,6]);
 assert.equal(topicItemSet(topics,'all'),null);assert.equal(topicItemSet(undefined,'herbs')?.size,0);
});
test('rare materials exclude equipment components and preserve unknown quality',()=>{
 const topics=buildTopicItems([{id:1,classification:type(7,11),quality:'RARE'},{id:2,classification:type(2,8),quality:'EPIC'},{id:3,classification:type(7,11)}],[recipe(10,'鍛造',[1,2,3])]);
 assert.deepEqual(topics['rare-materials'],[1]);
});
