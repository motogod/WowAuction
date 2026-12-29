import {resolveDungeonCreatureSource} from './dungeon-source-reference';
import {dungeonObjectSource} from './dungeon-object-sources';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {apiLocales,type Locale,itemDisplayName} from './locales';
import {hasChineseName} from './item-name';
import type {GrowthCatalog} from './growth-catalog';
import type {ItemMetadata} from './storage';
/** Reuse the exact item-ID locale caches that the modal has already populated. */
export async function dungeonItemNames(catalog:GrowthCatalog,metadata:ItemMetadata[],locale:Locale,allItems=false):Promise<Map<number,string>>{
 const region=process.env.BLIZZARD_REGION??'tw',wanted=new Set(allItems?catalog.items.map(item=>item.id):Object.entries(catalog.sources).filter(([id,rows])=>rows.some(row=>row.t==='drop'&&Number.isSafeInteger(row.inst)||!!resolveDungeonCreatureSource(row,Number(id))||!!dungeonObjectSource(row,locale,Number(id)))).map(([id])=>Number(id))),result=new Map<number,string>();
 const english=new Map(catalog.items.map(i=>[i.id,i.n]));
 const valid=(name:unknown):name is string=>typeof name==='string'&&!!name.trim()&&(locale==='zh-TW'?hasChineseName(name):locale==='ko'?/\p{Script=Hangul}/u.test(name):!/[\p{Script=Han}\p{Script=Hangul}]/u.test(name));
 for(const item of metadata){const name=itemDisplayName(item,locale);if(valid(name)&&(locale!=='ko'||name!==english.get(item.id)))result.set(item.id,name);}
 const directories=[{dir:'.data/item-details',kind:'detail'},{dir:'.data/multilang-cache',kind:'multi'},{dir:`.data/recipe-cache/${region}`,kind:'recipe'}];
 for(const source of directories){
  let files:string[];try{files=await readdir(path.join(process.cwd(),source.dir));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')continue;throw e;}
  const candidates=files.sort((a,b)=>Number(b.startsWith('forever-'))-Number(a.startsWith('forever-'))).flatMap(file=>{
   const match=source.kind==='detail'?new RegExp(`^${region}-${locale}-(\\d+)\\.json$`).exec(file):/^(?:forever|classic1x)-_data_wow_item_(\d+)\.json$/.exec(file);
   const id=Number(match?.[1]);return wanted.has(id)&&!result.has(id)?[{file,id}]:[];
  });
  let next=0;await Promise.all(Array.from({length:12},async()=>{while(next<candidates.length){const {file,id}=candidates[next++];if(result.has(id))continue;try{
   const payload=JSON.parse(await readFile(path.join(process.cwd(),source.dir,file),'utf8')),raw=source.kind==='detail'?payload:payload.data;
   if(raw?.id!==id)continue;
   const name=raw.name&&typeof raw.name==='object'?raw.name[apiLocales[locale]]:source.kind==='detail'||source.kind==='recipe'&&locale==='zh-TW'?raw.name:null;
   if(valid(name)&&!result.has(id))result.set(id,name);
  }catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}}}));
 }
 return result;
}
