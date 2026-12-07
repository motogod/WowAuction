import {mkdir,readFile,writeFile,rename,stat} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {acquireJobLock} from '../src/lib/job-lock';
const root=path.join(process.cwd(),'.data/growth');
async function download(file:string):Promise<any>{
 if(!/^(items|reputation|dungeons|stats|datamine)\.json$|^sources\/\d+\.json$/.test(file))throw Error('Invalid growth source path');
 const cache=path.join(root,'upstream',file.replaceAll('/','-'));
 try{if(!process.argv.includes('--refresh')&&Date.now()-(await stat(cache)).mtimeMs<86400000)return JSON.parse(await readFile(cache,'utf8'));}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;}
 console.log(`Downloading growth data: ${file}`);
 await delay(400);
 for(let attempt=0;;attempt++)try{
  const response=await fetch(`https://foreverdb.net/data/${file}`,{headers:{Accept:'application/json','User-Agent':'WowAuctionGrowth/0.1 (+https://wowauction.moviestogo.app)'},signal:AbortSignal.timeout(60000),redirect:'error'});
  if(!response.ok)throw Error(`Growth data HTTP ${response.status}: ${file}`);
  const reader=response.body?.getReader();if(!reader)throw Error('Empty growth source');let total=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>32000000){await reader.cancel();throw Error('Growth source too large');}chunks.push(value);}
  const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));const temp=`${cache}.${process.pid}.tmp`;await writeFile(temp,JSON.stringify(value),{mode:0o600});await rename(temp,cache);return value;
 }catch(error){
  const reason=error instanceof Error?`${error.name}: ${error.message}`:String(error);
  if(attempt>=2)throw Error(`Growth download failed: ${file} (${reason}). Downloaded files are cached; rerun npm run sync:growth to resume.`,{cause:error});
  console.warn(`Retrying growth data: ${file} (${attempt+1}/2; ${reason})`);
  await delay(2000*(attempt+1));
 }
}
await mkdir(path.join(root,'upstream'),{recursive:true});const lock=await acquireJobLock(path.join(root,'sync.lock'));
try{
 const items=await download('items.json'),reputation=await download('reputation.json'),dungeons=await download('dungeons.json'),stats=await download('stats.json'),meta=await download('datamine.json');
 if(!Array.isArray(items)||items.length<1000||!items.every(i=>Number.isSafeInteger(i.id)&&typeof i.n==='string')||!Array.isArray(reputation.factions)||!Array.isArray(dungeons)||typeof meta.version!=='string')throw Error('Invalid growth catalog');
 const sources:Record<string,any[]>={};
 for(let shard=0;shard<64;shard++){
  const rows=await download(`sources/${shard}.json`);if(!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Invalid source shard');
  for(const [id,entries]of Object.entries(rows)){if(!/^\d+$/.test(id)||Number(id)%64!==shard||!Array.isArray(entries)||!entries.every(e=>e&&typeof e.t==='string'))throw Error('Invalid source row');sources[id]=entries;}
  if((shard+1)%8===0)console.log(`Growth sources ${shard+1}/64`);
 }
 const catalog={version:1,checkedAt:new Date().toISOString(),build:meta.version,items,reputations:reputation.factions,dungeons,stats,sources};
 const temp=path.join(root,`catalog.${process.pid}.tmp`);await writeFile(temp,JSON.stringify(catalog),{mode:0o600});await rename(temp,path.join(root,'catalog.json'));
 await writeFile(path.join(root,'NOTICE.txt'),'Data from ForeverDB.net (https://foreverdb.net).\nWebsite data: GPL-3.0 with attribution. Original records retain their source notices.\nhttps://foreverdb.net/about#data-sources-and-licences\nBlizzard game data and art remain Blizzard Entertainment property.\n');
 console.log(`Growth catalog ready: ${items.length} items, ${reputation.factions.length} reputations, ${dungeons.length} dungeons; ${meta.version}`);
}catch(error){console.error(error instanceof Error?error.message:'Growth import failed');process.exitCode=1;}finally{await lock.release();}
