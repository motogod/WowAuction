import {mkdir,copyFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {loadCraftingCatalog} from '../src/lib/crafting-repository';
import {loadGrowthCatalog} from '../src/lib/growth-catalog';
import {loadItems,fileStorage} from '../src/lib/storage';
import {db} from '../src/lib/db';
import {acquireJobLock} from '../src/lib/job-lock';
import {cachedRecipeBookItem} from '../src/lib/recipe-book-cache';
import {addMissingRecipeBooks,parseLocalizedRecipeBook,type CraftRecipe} from '../src/lib/crafting';

const lock=await acquireJobLock('.data/recipes.lock');
try{
 const region=process.env.BLIZZARD_REGION??'tw';
 const [crafting,growth,metadata]=await Promise.all([loadCraftingCatalog(),loadGrowthCatalog(),loadItems()]);
 if(!crafting)throw Error('Crafting catalog missing; run sync:recipes first.');
 const ids=new Set([...metadata.filter(item=>item.classification?.classId===9).map(item=>item.id),...(growth?.items??[]).filter(item=>item.c===9&&!item.spec?.length&&!item.ev&&!/DEPRECATED|^OLD\b/i.test(item.n)).map(item=>item.id)]);
 const known=new Set(crafting.recipes.flatMap(recipe=>recipe.book?[recipe.book.id]:[])),books:CraftRecipe[]=[],lookup=new Map(metadata.map(item=>[item.id,item]));
 let unavailable=0;
 for(const id of ids){
  if(known.has(id))continue;
  for(const source of ['forever','classic1x'] as const){
   const raw=await cachedRecipeBookItem(id,region,source);if(!raw)continue;
   const book=parseLocalizedRecipeBook(raw,source);
   if(book){books.push(book);break;}
   // A recorded Forever item without a crafting preview must not inherit a different version's recipe.
   if(source==='forever')break;
  }
  if(!books.at(-1)?.book||books.at(-1)!.book!.id!==id)unavailable++;
 }
 const recipes=addMissingRecipeBooks(crafting.recipes,books);
 for(const recipe of recipes)for(const item of [recipe.craftedItem,...recipe.reagents.map(entry=>entry.item),...(recipe.book?[recipe.book]:[])]){
  const meta=lookup.get(item.id);if(!meta)continue;
  item.localized={...item.localized,...meta.localized};item.english=meta.english||item.english;item.name=meta.localized?.['zh-TW']?.name||meta.name||item.name;item.icon=meta.icon||item.icon;item.quality=meta.quality??item.quality;item.classification=meta.classification??item.classification;
 }
 const file=path.join('.data',`crafting-${region}.json`),backup=path.join('.migration-runtime',`recipe-book-links-${Date.now()}`);await mkdir(backup,{recursive:true});await copyFile(file,path.join(backup,path.basename(file)));
 const result={...crafting,checkedAt:new Date().toISOString(),recipes};
 const temporary=`${file}.books.tmp`;await writeFile(temporary,JSON.stringify(result));await rename(temporary,file);
 console.log(JSON.stringify({officialPreviewsLinked:books.length,withoutCachedPreview:unavailable,recipesBefore:crafting.recipes.length,recipesAfter:recipes.length,bookLinksBefore:known.size,bookLinksAfter:new Set(recipes.flatMap(recipe=>recipe.book?[recipe.book.id]:[])).size,backup},null,2));
}finally{await lock.release();if(!fileStorage())await db().end({timeout:2});}
