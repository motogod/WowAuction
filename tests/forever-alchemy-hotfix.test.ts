import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyForeverAlchemyHotfix} from '../src/lib/forever-alchemy-hotfix';
import type {CraftingCatalog} from '../src/lib/crafting';

test('December 11 alchemy corrections update old recipe quantities and stay idempotent',()=>{
 const recipe=(id:number,items:[number,number][])=>({id,name:'',profession:'Alchemy',skill:300,craftedItem:{id:1,name:''},quantity:1,reagents:items.map(([id,quantity])=>({item:{id,name:''},quantity})),source:'forever' as const});
 const snapshot:CraftingCatalog={version:1,checkedAt:'2026-12-08',booksComplete:false,recipes:[recipe(9980,[[13463,30],[13465,10],[13468,1],[8925,1]]),recipe(54544,[[13463,4],[13465,2],[18256,1]])]};
 const corrected=applyForeverAlchemyHotfix(snapshot);
 const supreme=corrected.recipes.find(recipe=>recipe.id===9980)!;
 assert.deepEqual(supreme.reagents.map(({item,quantity})=>[item.id,quantity]),[[13463,20],[13465,6],[13468,1],[8925,1]]);
 const owl=corrected.recipes.find(recipe=>recipe.id===54544)!;
 assert.deepEqual(owl.reagents.map(({item,quantity})=>[item.id,quantity]),[[13463,3],[13465,2],[8925,1]]);
 assert.equal(applyForeverAlchemyHotfix(corrected),corrected);
 assert.equal(snapshot.recipes.find(recipe=>recipe.id===9980)!.reagents[0].quantity,30);
});
