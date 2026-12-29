import {raidLootItemDetail} from './raid-loot-reference';
import {apiLocales,type Locale} from './locales';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {BlizzardError,createBlizzardClient} from './blizzard';
import {hasChineseName} from './item-name';
import {parseItemDetail,type ItemDetail} from './item-detail';
import {craftingItemDetailFallback} from './crafting-item-detail-fallback';
const pending=new Map<string,Promise<ItemDetail>>();
const TTL=7*86400000;
export async function loadItemDetail(id:number,locale:Locale='zh-TW'):Promise<ItemDetail>{
 const key=`${process.env.BLIZZARD_REGION??'tw'}-${locale}-${id}`,file=path.join(process.cwd(),'.data','item-details',`${key}.json`);
 const active=pending.get(key);if(active)return active;
 const task=(async()=>{
 try{const saved=JSON.parse(await readFile(file,'utf8')) as ItemDetail;if(saved.id===id&&saved.itemSet!==undefined&&Date.now()-Date.parse(saved.checkedAt)<TTL)return saved;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}
 // Recipe sync already stores complete official item responses. Reuse them before OAuth/network.
 const rawCache=path.join(process.cwd(),'.data','recipe-cache',process.env.BLIZZARD_REGION??'tw');
 try{
 const saved=JSON.parse(await readFile(path.join(rawCache,`forever-_data_wow_item_${id}.json`),'utf8'));
 if(locale==='zh-TW'&&saved.data?.id===id&&hasChineseName(saved.data.name)&&Date.now()-saved.at<TTL){
 let icon:string|null=null;try{const media=JSON.parse(await readFile(path.join(rawCache,`forever-_data_wow_media_item_${id}.json`),'utf8'));icon=media.data?.assets?.find((a:{key:string})=>a.key==='icon')?.value??null;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}
 return parseItemDetail(saved.data,icon,'forever');
 }
 }catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}
 const reference=raidLootItemDetail(id,locale);if(reference)return reference;
 const client=await createBlizzardClient();
 for(const source of ['forever','classic1x'] as const){
 let data;try{({data}=await client.get(`/data/wow/item/${id}`,'static',apiLocales[locale],source));}catch(e){if(e instanceof BlizzardError&&e.status===404)continue;throw e;}
 if(typeof data.name!=='string'||!data.name.trim()||(locale==='zh-TW'&&!hasChineseName(data.name)))continue;
 let icon:string|null=null;try{const media=await client.get(`/data/wow/media/item/${id}`,'static',apiLocales[locale],source);icon=media.data.assets?.find((a:{key:string})=>a.key==='icon')?.value??null;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 const result=parseItemDetail(data,icon,source);await mkdir(path.dirname(file),{recursive:true});const temp=`${file}.${process.pid}.tmp`;await writeFile(temp,JSON.stringify(result));await rename(temp,file);return result;
 }
 const fallback=await craftingItemDetailFallback(id,locale);if(fallback)return fallback;
 throw new BlizzardError(404,`/data/wow/item/${id}`);
 })();pending.set(key,task);try{return await task;}finally{pending.delete(key);}
}
