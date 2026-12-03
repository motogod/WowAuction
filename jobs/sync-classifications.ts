import {acquireJobLock} from '../src/lib/job-lock';
import {createBlizzardClient,BlizzardError} from '../src/lib/blizzard';
import {parseClassification} from '../src/lib/item-categories';
import {loadItems,saveClassifications} from '../src/lib/storage';
import {db} from '../src/lib/db';
const lock=await acquireJobLock('.data/items.lock');
try{
 const client=await createBlizzardClient();const selected=process.env.ITEM_IDS?.split(',').map(Number);
 const pending=(await loadItems()).filter(i=>(!selected?.length||selected.includes(i.id))&&(!!selected?.length||!i.classificationCheckedAt||Date.now()-Date.parse(i.classificationCheckedAt)>7*86400000));
 console.log(`Checking classification for ${pending.length} items`);let failures=0;
 for(let start=0;start<pending.length;start+=120){
 const batch=await Promise.all(pending.slice(start,start+120).map(async item=>{
 try{
 const versions=item.nameSource==='classic1x'?['classic1x','forever'] as const:['forever','classic1x'] as const;
 for(const version of versions){try{const {data}=await client.get(`/data/wow/item/${item.id}`,'static','zh_TW',version);const classification=parseClassification(data,version);if(classification)return {id:item.id,classification,checkedAt:new Date().toISOString()};}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}}
 return {id:item.id,classification:null,checkedAt:new Date().toISOString()};
 }catch{failures++;console.error(`Classification ${item.id} deferred`);return null;}
 }));await saveClassifications(batch.filter(v=>v!==null));console.log(`Classification ${Math.min(start+120,pending.length)}/${pending.length}`);
 }if(failures)process.exitCode=1;
}finally{await lock.release();if(process.env.STORAGE_DRIVER!=='file')await db().end({timeout:2});}
