import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {createBlizzardClient} from './blizzard';
import {apiLocales,type Locale} from './locales';
import {parseQuestDetail,type QuestDetail} from './quest-detail';
const pending=new Map<string,Promise<QuestDetail>>();
const TTL=7*86400000;
export async function loadQuestDetail(id:number,locale:Locale):Promise<QuestDetail>{
 const region=process.env.BLIZZARD_REGION??'tw',key=`${region}-${locale}-${id}`;
 const active=pending.get(key);if(active)return active;
 const task=(async()=>{
  const file=path.join(process.cwd(),'.data','quest-details',`${key}.json`);
  let saved:QuestDetail|undefined;
  try{const value=JSON.parse(await readFile(file,'utf8'));if(value.id===id&&value.locale===locale&&typeof value.title==='string'&&value.title.trim())saved=value;}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;}
  if(saved&&Date.now()-Date.parse(saved.checkedAt)<TTL)return saved;
  try{
   const client=await createBlizzardClient(region);
   const {data}=await client.get(`/data/wow/quest/${id}`,'static',apiLocales[locale],'forever');
   if(data.id!==id)throw Error('Quest identity mismatch');
   const result=parseQuestDetail(data,locale);
   await mkdir(path.dirname(file),{recursive:true});const temp=`${file}.${process.pid}.tmp`;await writeFile(temp,JSON.stringify(result));await rename(temp,file);
   return result;
  }catch(error){if(saved)return saved;throw error;}
 })();pending.set(key,task);try{return await task;}finally{pending.delete(key);}
}
