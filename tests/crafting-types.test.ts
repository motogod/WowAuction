import {test} from 'node:test';
import assert from 'node:assert/strict';
import {craftingType,fillCraftingTypes} from '../src/lib/crafting-types';
import type {CraftItem,CraftRecipe} from '../src/lib/crafting';
import type {ItemClassification} from '../src/lib/item-categories';
const type=(classId:number,subclassId:number,inventoryType?:string):ItemClassification=>({classId,subclassId,className:'分類',subclassName:'子類',inventoryType,source:'forever'});
test('crafting type distinguishes armor materials, cloaks and one/two handed weapons without guessing item names',()=>{
 for(const [subclassId,label] of [[1,'布甲'],[2,'皮甲'],[3,'鎖甲'],[4,'鎧甲']] as const)assert.equal(craftingType({id:1,name:'道具',classification:type(4,subclassId)}),label);
 assert.equal(craftingType({id:1,name:'劍',classification:type(2,7)}),'單手劍');
 assert.equal(craftingType({id:2,name:'劍',classification:type(2,8)}),'雙手劍');
 assert.equal(craftingType({id:3,name:'披風',classification:type(4,1,'CLOAK')}),'披風');
 assert.equal(craftingType({id:4,name:'雙手劍'}),'未分類');
});
test('classification enrichment deduplicates outputs and preserves unknown data',async()=>{
 const a:CraftItem={id:1,name:'甲'},b:CraftItem={id:1,name:'甲'},unknown:CraftItem={id:2,name:'未知'};
 const recipes=[a,b,unknown].map(craftedItem=>({craftedItem})) as CraftRecipe[];
 const calls:number[]=[];await fillCraftingTypes(recipes,async id=>{calls.push(id);return id===1?type(4,4):null;});
 assert.deepEqual(calls.sort(),[1,2]);assert.equal(craftingType(b),'鎧甲');assert.equal(unknown.classification,null);
});
