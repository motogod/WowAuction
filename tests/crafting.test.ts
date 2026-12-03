import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCraftRecipe,parseRecipeBook,mergeRecipeBooks} from '../src/lib/crafting';
test('official recipe and teaching item join only by verified output, profession and reagent quantities',()=>{
 const recipe=parseCraftRecipe({id:9840,name:'轉化：奧金',crafted_item:{id:12360,name:'奧金錠'},crafted_quantity:{value:1},reagents:[{reagent:{id:12359,name:'瑟銀錠'},quantity:1},{reagent:{id:12363,name:'秘法水晶'},quantity:1}]},'鍊金術','forever')!;
 const book=parseRecipeBook({id:12958,name:'配方：合成奧金',preview_item:{requirements:{skill:{profession:{name:'鍊金術'},level:275}},recipe:{item:{item:{id:12360},name:'奧金錠'},reagents:[{reagent:{id:12359,name:'瑟銀錠'},quantity:1},{reagent:{id:12363,name:'秘法水晶'},quantity:1}]}}},'classic1x')!;
 const merged=mergeRecipeBooks([recipe],[book]);assert.equal(merged.length,1);assert.equal(merged[0].book?.id,12958);assert.equal(merged[0].bookSource,'classic1x');assert.equal(merged[0].skill,275);assert.equal(merged[0].quantity,1);
 assert.equal(mergeRecipeBooks([recipe],[{...book,reagents:[{item:{id:12359,name:'瑟銀錠'},quantity:2}]}]).length,2);
 assert.equal(parseRecipeBook({id:1,name:'一般物品'},'forever'),null);assert.equal(parseCraftRecipe({id:2,name:'沒有產物的配方'},'附魔','forever'),null);
});
test('missing reagents and missing output count remain unknown rather than fabricated',()=>{
 const recipe=parseCraftRecipe({id:1,name:'測試',crafted_item:{id:2,name:'產物'}},'鍛造','forever')!;assert.deepEqual(recipe.reagents,[]);assert.equal(recipe.quantity,null);assert.equal(recipe.skill,null);
});
