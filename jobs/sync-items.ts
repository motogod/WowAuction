import {acquireJobLock} from '../src/lib/job-lock';
import {hasChineseName} from '../src/lib/item-name';
import {createBlizzardClient} from '../src/lib/blizzard';
import {loadSnapshotItemIds,loadItems,saveItems,type ItemMetadata} from '../src/lib/storage';
import {resolveItem} from '../src/lib/item-metadata';
import {db} from '../src/lib/db';
const lock=await acquireJobLock('.data/items.lock');
try {
 const client=await createBlizzardClient();const ids=await loadSnapshotItemIds();
 const cache=new Map((await loadItems()).filter(i=>typeof i.name==='string').map(i=>[i.id,i]));
 let failures=0;
 const selected=process.env.ITEM_IDS?.split(',').map(Number);
 const pending=ids.filter(id=>!selected?.length||selected.includes(id)).filter(id=>!!selected?.length||!cache.has(id)||!cache.get(id)?.localized?.ko||(!hasChineseName(cache.get(id)!.name)&&cache.get(id)!.nameSource!=='missing')||Date.now()-Date.parse(cache.get(id)!.checkedAt)>7*86400000).slice(0,Number(process.env.ITEM_SYNC_LIMIT)||Infinity);
 console.log(`${ids.length} auction items; ${pending.length} metadata lookups pending`);
 for(let i=0;i<pending.length;i+=30){
 await Promise.all(pending.slice(i,i+30).map(async id=>{
 try {
 cache.set(id,await resolveItem(client,id));
 }catch{failures++;console.error(`Item ${id} deferred after retries`);}
 }));
 if((i+30)%150===0||i+30>=pending.length){await saveItems([...cache.values()]);console.log(`Metadata ${Math.min(i+30,pending.length)}/${pending.length}; named: ${[...cache.values()].filter(i=>hasChineseName(i.name)).length}`);}
 }
 if(failures){console.error(`${failures} items deferred; rerun sync:items to retry`);process.exitCode=1;}
}catch(e){console.error(e instanceof Error?e.message:'Metadata sync failed');process.exitCode=1;}
finally{await lock.release();if(process.env.STORAGE_DRIVER!=='file')await db().end({timeout:2});}
