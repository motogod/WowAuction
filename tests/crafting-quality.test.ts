import test from 'node:test';
import assert from 'node:assert/strict';
import {fillCraftingQualities} from '../src/lib/crafting-quality';
import type {CraftRecipe} from '../src/lib/crafting';
test('crafting quality is shared by item identity and never guessed from category',async()=>{
 const recipe:CraftRecipe={id:1,name:'配方',profession:'鍛造',skill:null,quantity:1,source:'forever',craftedItem:{id:12640,name:'獅心頭盔',quality:'EPIC'},book:{id:2,name:'圖樣'},reagents:[{item:{id:12640,name:'同物品'},quantity:1},{item:{id:3,name:'未知'},quantity:1}]};
 const called:number[]=[];const result=await fillCraftingQualities([recipe],async id=>{called.push(id);return id===2?'UNCOMMON':null;});
 assert.deepEqual(called.sort(),[2,3]);assert.equal(recipe.reagents[0].item.quality,'EPIC');assert.equal(recipe.book?.quality,'UNCOMMON');assert.equal(recipe.reagents[1].item.quality,null);assert.equal(result.missing,1);
});
