import {reputationQuestRewards} from '../src/lib/reputation-quest-rewards-repository';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import path from 'node:path';
import {createBlizzardClient,BlizzardError} from '../src/lib/blizzard';
import {localizeBlizzard,localizedItemFields,locales} from '../src/lib/locales';
import {loadItems,saveItems,loadSnapshotItemIds,type ItemMetadata,fileStorage} from '../src/lib/storage';
import {loadCraftingCatalog} from '../src/lib/crafting-repository';
import {recipeItems} from '../src/lib/crafting-icons';
import {parseClassification} from '../src/lib/item-categories';
import {parseItemQuality} from '../src/lib/item-quality';
import {acquireJobLock,JobBusyError} from '../src/lib/job-lock';
import {db} from '../src/lib/db';
import {loadGrowthCatalog} from '../src/lib/growth-catalog';
import {loadReputationReference} from '../src/lib/reputation-reference';
import {buildReputations} from '../src/lib/reputation';
const reputationsOnly=process.argv.includes('--reputations'),recipesOnly=process.argv.includes('--recipes'),itemsOnly=process.argv.includes('--items-only');
let lock;for(;;){try{lock=await acquireJobLock('.data/items.lock');break;}catch(error){if(!(error instanceof JobBusyError))throw error;console.log('Waiting for the active item sync to finish…');await new Promise(resolve=>setTimeout(resolve,10000));}}
try{
 const client=await createBlizzardClient('tw'),root=path.join('.data','multilang-cache');await mkdir(root,{recursive:true});
 const get=async(url:string,version:'forever'|'classic1x'='forever')=>{const file=path.join(root,`${version}-${url.replaceAll('/','_')}.json`);try{const saved=JSON.parse(await readFile(file,'utf8'));if(Date.now()-saved.at<7*86400000)return saved.data;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}const {data}=await client.get(url,'static',null,version);await writeFile(file,JSON.stringify({at:Date.now(),data}));return data;};
 const items=new Map((await loadItems()).map(i=>[i.id,i])),crafting=await loadCraftingCatalog();
 const reputationCatalog=(reputationsOnly||recipesOnly)?await loadGrowthCatalog():null;
 if(reputationsOnly&&!reputationCatalog)throw Error('Reputation catalog missing. Run npm run sync:growth first.');
 const ids=[...new Set(recipesOnly?[...recipeItems(crafting?.recipes??[]).map(i=>i.id),...(reputationCatalog?.items??[]).filter(item=>item.c===9&&!item.spec?.length&&!item.ev&&!/DEPRECATED|^OLD\b/i.test(item.n)).map(item=>item.id)]:reputationsOnly?[...buildReputations(reputationCatalog!,[],'en',await loadReputationReference(),undefined,reputationQuestRewards).factions.flatMap(f=>f.rewards.map(i=>i.id)),...reputationQuestRewards.quests.flatMap(q=>q.costItems.map(item=>item.id))]:[...(await loadSnapshotItemIds()),...recipeItems(crafting?.recipes??[]).map(i=>i.id)])];
 const selected=process.env.ITEM_IDS?.split(',').map(Number);
 const pending=ids.filter(id=>(!selected?.length||selected.includes(id))&&(!items.get(id)?.localized?.ko||!items.get(id)?.localized?.en||!items.get(id)?.localized?.['zh-TW']));
 let index=0,done=0,failed=0;
 console.log(`Localization: ${ids.length} unique items; ${pending.length} require official names`);
 await Promise.all(Array.from({length:12},async()=>{while(index<pending.length){const id=pending[index++];try{for(const source of ['forever','classic1x'] as const){let raw;try{raw=await get(`/data/wow/item/${id}`,source);}catch(e){if(e instanceof BlizzardError&&e.status===404)continue;throw e;}const localized=localizedItemFields(raw);if(!Object.keys(localized).length)continue;const zh=localizeBlizzard(raw,'zh-TW'),old=items.get(id);let icon=old?.icon??null;if(!icon){try{const media=await get(`/data/wow/media/item/${id}`,source);icon=media.assets?.find((a:any)=>a.key==='icon')?.value??null;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}
 items.set(id,{...old,id,name:localized['zh-TW']?.name??old?.name??'中文名稱待補齊',english:localized.en?.name??old?.english??'',category:old?.category??zh.item_subclass?.name??'未分類',icon,checkedAt:new Date().toISOString(),localized:{...old?.localized,...localized},quality:old?.quality??parseItemQuality(raw.quality?.type),classification:old?.classification??parseClassification(zh,source),nameSource:old?.nameSource??source});break;}}catch{failed++;}finally{done++;if(done%200===0){await saveItems([...items.values()]);console.log(`Localized items ${done}/${pending.length}; transient failures ${failed}`);}}}}));
 await saveItems([...items.values()]);console.log(`Saved ${items.size} item records; transient failures ${failed}`);
 if(crafting&&!reputationsOnly&&!itemsOnly){let next=0;await Promise.all(Array.from({length:8},async()=>{while(next<crafting.recipes.length){const recipe=crafting.recipes[next++];try{const raw=await get(recipe.id>0?`/data/wow/recipe/${recipe.id}`:`/data/wow/item/${-recipe.id}`,recipe.source);(recipe as any).localized=Object.fromEntries(locales.map(locale=>{const data=localizeBlizzard(raw,locale);return [locale,{name:recipe.id>0?data.name:data.preview_item?.spells?.[0]?.spell?.name??data.name,description:recipe.id>0?data.description:data.preview_item?.description}];}));}catch{}}}));
 const file=path.join('.data',`crafting-${process.env.BLIZZARD_REGION??'tw'}.json`);await writeFile(`${file}.locales.tmp`,JSON.stringify(crafting));await rename(`${file}.locales.tmp`,file);console.log(`Saved localized recipe titles: ${crafting.recipes.length}`);}
 if(failed)process.exitCode=1;
}finally{await lock.release();if(!fileStorage())await db().end({timeout:2});}
