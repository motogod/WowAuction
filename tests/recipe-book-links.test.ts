import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocalizedRecipeBook,addMissingRecipeBooks,type CraftRecipe} from '../src/lib/crafting';
const raw={id:251470,name:{zh_TW:'設計圖：爪狀匕首',en_US:'Plans: Bagh Nakh',ko_KR:'도면: 바그 나크'},quality:{type:'RARE'},preview_item:{requirements:{skill:{profession:{name:{zh_TW:'鍛造',en_US:'Blacksmithing'}},level:300}},recipe:{item:{item:{id:250618},name:{zh_TW:'爪狀匕首',en_US:'Bagh Nakh',ko_KR:'바그 나크'},quality:{type:'RARE'}},reagents:[{reagent:{id:251290,name:{zh_TW:'軍團鋼錠',en_US:'Legionite Bar'}},quantity:10}]}}};
test('official teaching preview yields exact book, output and reagent IDs with real locale fields',()=>{
 const book=parseLocalizedRecipeBook(raw,'forever')!;
 assert.equal(book.book?.id,251470);assert.equal(book.craftedItem.id,250618);assert.equal(book.profession,'鍛造');assert.equal(book.skill,300);
 assert.equal(book.craftedItem.localized?.ko?.name,'바그 나크');assert.equal(book.book?.localized?.['zh-TW']?.name,'設計圖：爪狀匕首');assert.equal(book.reagents[0].quantity,10);assert.equal(book.reagents[0].item.english,'Legionite Bar');
});
test('linking fills a unique verified recipe and preserves its output quantity; repeated runs do not duplicate it',()=>{
 const book=parseLocalizedRecipeBook(raw,'forever')!;
 const existing:CraftRecipe={...book,id:54830,book:undefined,skill:null,quantity:1};
 const result=addMissingRecipeBooks([existing],[book]);assert.equal(result.length,1);assert.equal(result[0].id,54830);assert.equal(result[0].book?.id,251470);assert.equal(result[0].quantity,1);assert.equal(result[0].skill,300);assert.equal(existing.book,undefined);
 assert.equal(addMissingRecipeBooks(result,[book,book]).length,1);
});
test('ambiguous or different material recipes remain distinct; missing teaching previews cannot be guessed from names',()=>{
 const book=parseLocalizedRecipeBook(raw,'forever')!;
 const other={...book,id:1,book:undefined,reagents:[{...book.reagents[0],quantity:11}]};
 const result=addMissingRecipeBooks([other],[book]);assert.equal(result.length,2);assert.equal(result[0].book,undefined);assert.equal(result[1].book?.id,251470);assert.equal(result[1].quantity,null);
 assert.equal(parseLocalizedRecipeBook({id:251470,name:raw.name,preview_item:{}},'forever'),null);
 assert.equal(parseLocalizedRecipeBook({...raw,preview_item:{...raw.preview_item,recipe:{item:{item:{id:-1}}}}},'forever'),null);
});
