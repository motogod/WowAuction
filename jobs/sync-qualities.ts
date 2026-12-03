import {acquireJobLock} from '../src/lib/job-lock';
import {createBlizzardClient,BlizzardError} from '../src/lib/blizzard';
import {parseItemQuality} from '../src/lib/item-quality';
import {loadItems,saveQualities} from '../src/lib/storage';
import {db} from '../src/lib/db';
const lock=await acquireJobLock('.data/items.lock');
try{
 const client=await createBlizzardClient();const items=await loadItems();const selected=process.env.ITEM_IDS?.split(',').map(Number);
 const pending=items.filter(i=>(!selected?.length||selected.includes(i.id))&& (!!selected?.length||!i.qualityCheckedAt||Date.now()-Date.parse(i.qualityCheckedAt)>7*86400000));
 console.log(`Checking quality for ${pending.length} items`);let failures=0;
 for(let start=0;start<pending.length;start+=30){
 const batch=await Promise.all(pending.slice(start,start+30).map(async item=>{
 try{
 const versions=item.nameSource==='classic1x'?['classic1x','forever'] as const:['forever','classic1x'] as const;
 for(const version of versions){try{const {data}=await client.get(`/data/wow/item/${item.id}`,'static','zh_TW',version);const quality=parseItemQuality(data.quality?.type);if(quality)return {id:item.id,quality,checkedAt:new Date().toISOString()};}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}
 return {id:item.id,quality:null,checkedAt:new Date().toISOString()};
 }catch{failures++;console.error(`Quality ${item.id} deferred`);return null;}
 }));
 await saveQualities(batch.filter(q=>q!==null));if((start+30)%300===0||start+30>=pending.length)console.log(`Quality ${Math.min(start+30,pending.length)}/${pending.length}`);
 }
 if(failures)process.exitCode=1;
}finally{await lock.release();if(process.env.STORAGE_DRIVER!=='file')await db().end({timeout:2});}
