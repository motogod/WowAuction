import test from 'node:test';
import assert from 'node:assert/strict';
import {fillCraftingIcons,parseIconMedia} from '../src/lib/crafting-icons';
import type {CraftRecipe} from '../src/lib/crafting';
test('crafting icons resolve missing outputs independent of auction metadata and deduplicate IDs',async()=>{
 const recipe:CraftRecipe={id:1,name:'配方',profession:'鍛造',skill:null,quantity:1,source:'forever',craftedItem:{id:12625,name:'黎明使者護肩'},book:{id:2,name:'圖樣'},reagents:[{item:{id:3,name:'材料',icon:'https://example.com/existing.png'},quantity:1},{item:{id:12625,name:'另一引用'},quantity:1}]};
 const called:number[]=[];const result=await fillCraftingIcons([recipe],async id=>{called.push(id);return id===2?null:`https://example.com/${id}.png`;});
 assert.deepEqual(called.sort((a,b)=>a-b),[2,12625]);assert.equal(recipe.craftedItem.icon,'https://example.com/12625.png');assert.equal(recipe.reagents[1].item.icon,recipe.craftedItem.icon);assert.equal(recipe.reagents[0].item.icon,'https://example.com/existing.png');assert.equal(result.missing,1);
});
test('only valid official icon entries become image URLs',()=>{
 assert.equal(parseIconMedia({assets:[{key:'icon',value:'https://render.worldofwarcraft.com/icon.jpg'}]}),'https://render.worldofwarcraft.com/icon.jpg');
 for(const data of [null,{}, {assets:[{key:'other',value:'https://example.com/x'}]}, {assets:[{key:'icon',value:'javascript:alert(1)'}]}])assert.equal(parseIconMedia(data),null);
});

test('official icon fallback keeps the same asset and avoids retrying the same URL',async()=>{
 const {iconCandidates}=await import('../src/lib/crafting-icons');
 assert.deepEqual(iconCandidates('https://render.worldofwarcraft.com/forever-tw/icons/56/133066.jpg'),['https://render.worldofwarcraft.com/forever-tw/icons/56/133066.jpg','https://render.worldofwarcraft.com/us/icons/56/133066.jpg']);
 assert.deepEqual(iconCandidates('https://render.worldofwarcraft.com/us/icons/56/133066.jpg'),['https://render.worldofwarcraft.com/us/icons/56/133066.jpg']);
 assert.deepEqual(iconCandidates(),[]);
 assert.deepEqual(iconCandidates('https://example.com/icon.jpg'),['https://example.com/icon.jpg']);
});
