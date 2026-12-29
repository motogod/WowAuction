import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRecipeList,filterRecipeList,withRecipeSources} from '../src/lib/recipe-list';
import {supplementRecipeBookReagents} from '../src/lib/recipe-book-reagents';
import type {CraftingCatalog} from '../src/lib/crafting';
import type {GrowthCatalog} from '../src/lib/growth-catalog';

const crafting:CraftingCatalog={version:1,checkedAt:'2026-12-01',booksComplete:false,recipes:[
 {id:1,name:'Craft blade',profession:'鍛造',skill:null,craftedItem:{id:100,name:'Blade'},book:{id:10,name:'Plans: Blade'},reagents:[{item:{id:20,name:'Iron'},quantity:3}],quantity:1,source:'forever'},
 {id:2,name:'Craft blade',profession:'鍛造',skill:null,craftedItem:{id:100,name:'Blade'},reagents:[],quantity:1,source:'forever'},
 {id:3,name:'Potion',profession:'鍊金術',skill:300,craftedItem:{id:101,name:'Potion'},reagents:[],quantity:1,source:'forever'},
]};
const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-01',build:'test',stats:{},dungeons:[],sources:{10:[{t:'vendor',npc:5,n:'Vendor',fv:true}]},items:[
 {id:10,n:'Plans: Blade',c:9,sc:4,rs:[164,265],il:58},
 {id:11,n:'Plans: Extra',c:9,sc:4,rs:[164,300],il:60,rep:[529,5]},
 {id:12,n:'Tome: Spell',c:9,sc:0,il:60},
 {id:13,n:'Deprecated recipe',c:9,sc:4},
 {id:14,n:'Seasonal recipe',c:9,sc:4,spec:['sod']},
],reputations:[{id:529,n:'Argent Dawn',ranks:{Honored:[{id:11,n:'Plans: Extra'}]}}]};

test('recipe list combines known books, keeps distinct recipe IDs, and fills only recorded skill requirements',()=>{
 const result=buildRecipeList(crafting,catalog,[],'zh-TW');
 assert.equal(result.recipes.length,5);
 assert.equal(result.recipes.filter(row=>row.book?.id===10).length,1);
 assert.equal(result.recipes.find(row=>row.key==='recipe:1')?.skill,265);
 assert.equal(result.recipes.find(row=>row.key==='recipe:2')?.skill,null);
 assert.deepEqual(result.recipes.find(row=>row.key==='recipe:1')?.reagents.map(row=>row.quantity),[3]);
 assert.equal(result.recipes.find(row=>row.book?.id===11)?.profession,'鍛造');
 assert.equal(result.recipes.find(row=>row.book?.id===12)?.profession,'其他技能書');
 assert.ok(!result.recipes.some(row=>[13,14].includes(row.book?.id??0)));
 assert.equal(result.recipes.find(row=>row.book?.id===11)?.craftedItem,undefined);
});
test('profession filter sorts descending with unknown skill last and searches book/product IDs without mutating records',()=>{
 const rows=buildRecipeList(crafting,catalog,[],'en').recipes;
 const keys=rows.map(row=>row.key);
 assert.deepEqual(filterRecipeList(rows,'鍛造','', 'en').map(row=>row.skill),[300,265,null]);
 assert.equal(filterRecipeList(rows,'all','100','en').length,2);
 assert.equal(filterRecipeList(rows,'鍊金術','Blade','en').length,0);
 assert.equal(filterRecipeList(rows,'all','  Ｐｌａｎｓ: Ｅｘｔｒａ ','en').length,1);
 assert.deepEqual(rows.map(row=>row.key),keys);
});
test('names and reputation sources follow locale; ingredient names use metadata',()=>{
 const metadata=[{id:20,name:'鐵',english:'Iron',category:'',icon:null,checkedAt:'',localized:{ko:{name:'철'}}}];
 const result=buildRecipeList(crafting,catalog,metadata,'ko');
 assert.equal(result.recipes.find(row=>row.key==='recipe:1')?.reagents[0].item.name,'철');
 assert.equal(result.recipes.find(row=>row.key==='recipe:1')?.reagents[0].item.localized?.ko?.name,'철');
 assert.equal(result.recipes.find(row=>row.book?.id===11)?.sources[0].name,'Argent Dawn');
 assert.deepEqual(result.recipes.find(row=>row.key==='recipe:1')?.sources,[{label:'商人販售',reference:false}]);
 assert.equal(result.recipes.find(row=>row.key==='recipe:2')?.sources.length,0);
});
test('book-only data works without a crafting catalog; no fabricated skill from item level',()=>{
 const result=buildRecipeList(null,catalog,[],'zh-TW');
 assert.equal(result.recipes.find(row=>row.book?.id===12)?.skill,null);
 assert.equal(result.recipes.find(row=>row.book?.id===12)?.itemLevel,60);
 assert.equal(result.booksComplete,false);
 assert.deepEqual(buildRecipeList(null,null,[],'en').recipes,[]);
});
test('verified enchant formula without a crafted item shows its official reagents',()=>{
 const formula={id:274401,n:'公式：附魔護腕 - 強效法術能量',c:9,sc:8,rs:[333,300],il:1};
 const result=buildRecipeList(null,{...catalog,items:[formula]},[],'zh-TW');
 const row=result.recipes.find(recipe=>recipe.book?.id===274401);
 assert.equal(row?.profession,'附魔');
 assert.deepEqual(row?.reagents.map(reagent=>[reagent.item.id,reagent.quantity]),[[16203,3],[16204,9],[12808,12],[8831,2]]);
});
test('remote recipe response gains verified materials without replacing existing ones',()=>{
 const local=buildRecipeList(null,{...catalog,items:[{id:274401,n:'Formula: Enchant Bracer - Greater Spellpower',c:9,sc:8,rs:[333,300]}]},[],'zh-TW');
 const remote={...local,recipes:local.recipes.map(recipe=>({...recipe,reagents:[]}))};
 const updated=supplementRecipeBookReagents(remote);
 assert.deepEqual(updated.recipes[0].reagents.map(entry=>entry.quantity),[3,9,12,2]);
 assert.deepEqual(supplementRecipeBookReagents(updated).recipes[0].reagents,updated.recipes[0].reagents);
});
test('another enchant formula uses its own verified material quantity',()=>{
 const remote=buildRecipeList(null,{...catalog,items:[{id:16251,n:'Formula: Enchant Bracer - Superior Stamina',c:9,sc:8,rs:[333,300]}]},[],'zh-TW');
 assert.deepEqual(remote.recipes[0].reagents.map(({item,quantity})=>[item.id,quantity]),[[16204,15]]);
});

test('quality filtering follows the displayed book, supports multiple qualities, and retains unknowns only in all',()=>{
 const base=buildRecipeList(crafting,null,[],'en').recipes[0];
 const rows=[
  {...base,key:'book',book:{id:10,name:'Book',quality:'UNCOMMON' as const},craftedItem:{id:100,name:'Product',quality:'EPIC' as const}},
  {...base,key:'product',book:undefined,craftedItem:{id:101,name:'Product',quality:'EPIC' as const}},
  {...base,key:'unknown',book:{id:11,name:'Unknown'},craftedItem:{id:102,name:'Product',quality:'RARE' as const}},
 ];
 assert.equal(filterRecipeList(rows,'all','','en').length,3);
 assert.deepEqual(filterRecipeList(rows,'all','','en',['EPIC']).map(row=>row.key),['product']);
 assert.deepEqual(new Set(filterRecipeList(rows,'all','','en',['EPIC','UNCOMMON']).map(row=>row.key)),new Set(['book','product']));
 assert.equal(filterRecipeList(rows,'鍊金術','','en',['EPIC']).length,0);
});

test('database summaries enrich exact books, retain confirmed sources, and never use product drops as learning sources',()=>{
 const list=buildRecipeList(crafting,null,[],'en');
 const summaries=new Map([
  [10,[{label:'怪物掉落',name:'Boss',reference:true}]],
  [100,[{label:'世界掉落',reference:true}]],
 ]);
 const result=withRecipeSources(list,summaries);
 assert.deepEqual(result.recipes.find(row=>row.key==='recipe:1')?.sources,[{label:'怪物掉落',name:'Boss',reference:true}]);
 assert.deepEqual(result.recipes.find(row=>row.key==='recipe:2')?.sources,[]);
 assert.deepEqual(list.recipes[0].sources,[]);
 const confirmed=buildRecipeList(crafting,catalog,[],'en');
 const enriched=withRecipeSources(confirmed,new Map([[10,[{label:'商人販售',name:'Classic vendor',reference:true}]]]));
 assert.deepEqual(enriched.recipes.find(row=>row.key==='recipe:1')?.sources,[{label:'商人販售',reference:false}]);
});

test('localized book identity wins over a recipe title and metadata English fallback does not hide an existing translation',()=>{
 const recipe={...crafting.recipes[0],localized:{'zh-TW':{name:'Old English recipe name'}}};
 const metadata=[{id:10,name:'配方：中文名稱',english:'Plans: Blade',category:'',icon:null,checkedAt:'',localized:{'zh-TW':{name:'配方：中文名稱'},ko:{name:'도안: 검'}}}];
 assert.equal(buildRecipeList({...crafting,recipes:[recipe]},null,metadata,'zh-TW').recipes[0].name,'配方：中文名稱');
 const translated={...recipe,book:{...recipe.book!,localized:{ko:{name:'기존 한국어 이름'}}}};
 assert.equal(buildRecipeList({...crafting,recipes:[translated]},null,[{...metadata[0],localized:undefined}],'ko').recipes[0].book?.name,'기존 한국어 이름');
});
