import test from 'node:test';
import assert from 'node:assert/strict';
import {craftingAcquisition,type BookAcquisition} from '../src/lib/crafting-acquisition';
import type {CraftRecipe} from '../src/lib/crafting';
const recipe:CraftRecipe={id:54830,name:'爪狀匕首',profession:'鍛造',skill:300,craftedItem:{id:250618,name:'爪狀匕首'},book:{id:251470,name:'設計圖：爪狀匕首'},quantity:1,reagents:[{item:{id:7910,name:'紅寶石'},quantity:4}],source:'forever'};
const clues:BookAcquisition={reputations:[{id:576,name:'木喉要塞',rank:6,reference:false,needsReview:false}],quests:[],catalogSources:[],summaries:[]};
test('crafted products expose a manufacturing route with separately scoped recipe-book acquisition',()=>{
 const result=craftingAcquisition(250618,[recipe],new Map([[251470,clues]]));
 assert.equal(result.length,1);assert.equal(result[0].profession,'鍛造');assert.equal(result[0].skill,300);assert.equal(result[0].book?.id,251470);assert.equal(result[0].bookSources?.reputations[0].name,'木喉要塞');assert.equal(result[0].bookSources?.reputations[0].rank,6);
 assert.equal('reputations' in result[0],false);
});
test('recipe books and materials do not inherit the finished product crafting source',()=>{
 assert.deepEqual(craftingAcquisition(251470,[recipe],new Map()),[]);
 assert.deepEqual(craftingAcquisition(7910,[recipe],new Map()),[]);
});
test('goods without a recorded book still show crafting and duplicate links are deduplicated',()=>{
 const potion={...recipe,id:2,profession:'鍊金術',skill:null,book:undefined,craftedItem:{id:3,name:'藥水'}};
 const result=craftingAcquisition(3,[potion,potion],new Map());assert.equal(result.length,1);assert.equal(result[0].profession,'鍊金術');assert.equal(result[0].skill,null);assert.equal(result[0].book,undefined);
});
