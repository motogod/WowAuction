import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {createBlizzardClient,BlizzardError} from '../src/lib/blizzard';
import {hasChineseName} from '../src/lib/item-name';
import {loadItems,fileStorage} from '../src/lib/storage';
import {db} from '../src/lib/db';
import {loadGrowthCatalog} from '../src/lib/growth-catalog';
import {cachedRecipeBookItem} from '../src/lib/recipe-book-cache';
import {acquireJobLock} from '../src/lib/job-lock';
import {fillCraftingQualities} from '../src/lib/crafting-quality';
import {fillCraftingTypes} from '../src/lib/crafting-types';
import {parseClassification} from '../src/lib/item-categories';
import {parseItemQuality} from '../src/lib/item-quality';
import {fillCraftingIcons,parseIconMedia} from '../src/lib/crafting-icons';
import {parseCraftRecipe,parseLocalizedRecipeBook,mergeRecipeBooks,type CraftRecipe,type CraftingCatalog} from '../src/lib/crafting';
const lock=await acquireJobLock('.data/recipes.lock');
try{
 const client=await createBlizzardClient(),root=path.join('.data','recipe-cache',client.region);await mkdir(root,{recursive:true});
 const get=async(url:string,source:'forever'|'classic1x'='forever')=>{const file=path.join(root,`${source}-${url.replaceAll('/','_')}.json`);try{const saved=JSON.parse(await readFile(file,'utf8'));if(Date.now()-saved.at<7*86400000)return saved.data;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}const {data}=await client.get(url,'static','zh_TW',source);await writeFile(file,JSON.stringify({at:Date.now(),data}));return data;};
 const map=async<T>(items:T[],fn:(item:T)=>Promise<void>)=>{let next=0;await Promise.all(Array.from({length:6},async()=>{while(next<items.length)await fn(items[next++]);}));};
 const {professions}=await get('/data/wow/profession/index');const refs=new Map<number,{id:number;profession:string}>();
 for(const prof of professions.filter((p:any)=>p.name)){const detail=await get(`/data/wow/profession/${prof.id}`);for(const tier of detail.skill_tiers??[]){const data=await get(`/data/wow/profession/${prof.id}/skill-tier/${tier.id}`);for(const category of data.categories??[])for(const recipe of category.recipes??[])refs.set(recipe.id,{id:recipe.id,profession:prof.name});}}
 const recipes:CraftRecipe[]=[],books:CraftRecipe[]=[];let done=0;
 console.log(`Official profession catalog: ${refs.size} recipe lookups`);
 await map([...refs.values()],async ref=>{try{const parsed=parseCraftRecipe(await get(`/data/wow/recipe/${ref.id}`),ref.profession,'forever');if(parsed)recipes.push(parsed);}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}if(++done%100===0)console.log(`Recipes ${done}/${refs.size}`);});
 const metadata=await loadItems(),lookup=new Map(metadata.map(i=>[i.id,i]));const growth=await loadGrowthCatalog();const bookItems=[...new Set([...metadata.filter(i=>i.classification?.classId===9).map(i=>i.id),...(growth?.items??[]).filter(i=>i.c===9&&!i.spec?.length&&!i.ev&&!/DEPRECATED|^OLD\b/i.test(i.n)).map(i=>i.id)])].map(id=>({id}));done=0;
 console.log(`Checking ${bookItems.length} known recipe items for teaching books`);
 await map(bookItems,async item=>{for(const source of ['forever','classic1x'] as const){try{const raw=await cachedRecipeBookItem(item.id,client.region,source,7*86400000)??await get(`/data/wow/item/${item.id}`,source);const parsed=parseLocalizedRecipeBook(raw,source);if(parsed)books.push(parsed);break;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}if(++done%100===0)console.log(`Recipe items ${done}/${bookItems.length}`);});
 const all=mergeRecipeBooks(recipes,books);for(const r of all){for(const item of [r.craftedItem,...r.reagents.map(i=>i.item),...(r.book?[r.book]:[])]){const meta=lookup.get(item.id);if(meta){if(hasChineseName(meta.name))item.name=meta.name;item.icon=meta.icon;item.quality=meta.quality??item.quality;item.classification=meta.classification??item.classification;}}}
 const types=await fillCraftingTypes(all,async id=>{for(const source of ['forever','classic1x'] as const){try{const type=parseClassification(await get(`/data/wow/item/${id}`,source),source);if(type)return type;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}return null;});console.log('Crafted-item classifications',types);
 console.log('Resolving missing item qualities from official item data');
 const qualities=await fillCraftingQualities(all,async id=>{for(const source of ['forever','classic1x'] as const){try{const quality=parseItemQuality((await get(`/data/wow/item/${id}`,source)).quality?.type);if(quality)return quality;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}return null;},(done,total)=>{if(done%100===0||done===total)console.log(`Item qualities ${done}/${total}`);});
 console.log(`Quality lookup complete: ${qualities.lookups} checked, ${qualities.missing} unknown`);
 console.log('Resolving missing crafted-item, reagent and recipe-book icons from official item media');
 const icons=await fillCraftingIcons(all,async id=>{for(const source of ['forever','classic1x'] as const){try{const icon=parseIconMedia(await get(`/data/wow/media/item/${id}`,source));if(icon)return icon;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}return null;},(done,total)=>{if(done%100===0||done===total)console.log(`Item icons ${done}/${total}`);});
 console.log(`Icon lookup complete: ${icons.lookups} checked, ${icons.missing} unavailable`);
 const result:CraftingCatalog={version:1,checkedAt:new Date().toISOString(),recipes:all.sort((a,b)=>a.id-b.id),booksComplete:false};
 const file=path.join('.data',`crafting-${client.region}.json`),temp=`${file}.tmp`;await writeFile(temp,JSON.stringify(result));await rename(temp,file);console.log(`Published ${all.length} crafting relationships and ${books.length} known teaching books.`);
}finally{await lock.release();if(!fileStorage())await db().end({timeout:2});}
