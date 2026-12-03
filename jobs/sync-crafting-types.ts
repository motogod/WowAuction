import {readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {loadItems,fileStorage} from '../src/lib/storage';
import {db} from '../src/lib/db';
import {acquireJobLock} from '../src/lib/job-lock';
import {fillCraftingTypes} from '../src/lib/crafting-types';
import {parseClassification} from '../src/lib/item-categories';
import {BlizzardError,createBlizzardClient} from '../src/lib/blizzard';
import type {CraftingCatalog} from '../src/lib/crafting';
const lock=await acquireJobLock('.data/recipes.lock');
try{
 const region=process.env.BLIZZARD_REGION??'tw',file=path.join('.data',`crafting-${region}.json`);
 const catalog:CraftingCatalog=JSON.parse(await readFile(file,'utf8')),metadata=new Map((await loadItems()).map(i=>[i.id,i.classification]));
 let client:Awaited<ReturnType<typeof createBlizzardClient>>|undefined;
 const result=await fillCraftingTypes(catalog.recipes,async id=>{
  const known=metadata.get(id);if(known)return known;
  for(const source of ['forever','classic1x'] as const){
   const url=`/data/wow/item/${id}`,cache=path.join('.data','recipe-cache',region,`${source}-${url.replaceAll('/','_')}.json`);
   try{const saved=JSON.parse(await readFile(cache,'utf8')),type=parseClassification(saved.data,source);if(type)return type;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
   try{client??=await createBlizzardClient();const {data}=await client.get(url,'static','zh_TW',source);await writeFile(cache,JSON.stringify({at:Date.now(),data}));const type=parseClassification(data,source);if(type)return type;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
  }return null;
 });
 await writeFile(file+'.tmp',JSON.stringify(catalog));await rename(file+'.tmp',file);console.log(result);
}finally{await lock.release();if(!fileStorage())await db().end({timeout:2});}
