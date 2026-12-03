import {mkdir,readFile,writeFile,rename,stat} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {db} from '../src/lib/db';
import {loadItems} from '../src/lib/storage';
import {recipeItems} from '../src/lib/crafting-icons';
import {acquireJobLock} from '../src/lib/job-lock';
import {ACQUISITION_DATASET,type Acquisition} from '../src/lib/acquisition';
const root=path.join('.data','source-import'),build=process.env.SOURCE_MAP_BUILD??'1.60.1.71091';
if(!/^\d+\.\d+\.\d+\.\d+$/.test(build))throw Error('Invalid SOURCE_MAP_BUILD');
const lock=await acquireJobLock('.data/sources.lock'),sql=db();
try{
 await mkdir(root,{recursive:true});
 const offline=process.env.SOURCE_OFFLINE==='1';
 let revision=process.env.SOURCE_REV;
 if(offline){revision??=JSON.parse(await readFile(path.join(root,'upstream.json'),'utf8')).commit;}
 else if(!revision){
  const response=await fetch('https://api.github.com/repos/cmangos/classic-db/commits?path=Full_DB/ClassicDB_1_12_1_z2815.sql.gz&per_page=1',{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error(`Source revision lookup: ${response.status}`);
  revision=(await response.json())[0]?.sha;
 }
 if(!revision||! /^[a-f0-9]{40}$/.test(revision))throw Error('Invalid source revision');
 const base=`https://raw.githubusercontent.com/cmangos/classic-db/${revision}`,dumpURL=`${base}/Full_DB/ClassicDB_1_12_1_z2815.sql.gz`;
 const download=async(url:string,file:string)=>{try{await stat(file);return;}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}if(offline)throw Error(`Offline source file missing: ${file}`);console.log(`Downloading ${url}`);const r=await fetch(url,{signal:AbortSignal.timeout(180000)});if(!r.ok)throw Error(`Download failed (${r.status}): ${url}`);const bytes=Buffer.from(await r.arrayBuffer());await writeFile(file+'.tmp',bytes);await rename(file+'.tmp',file);};
 const dump=path.join(root,`${revision}.sql.gz`);
 // Reuse the initial audited download if its revision matches.
 try{const metadata=JSON.parse(await readFile(path.join(root,'upstream.json'),'utf8'));if(metadata.commit===revision){try{await stat(dump);}catch{await writeFile(dump,await readFile(path.join(root,'classic.sql.gz')));}}}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 await download(dumpURL,dump);await download(`${base}/LICENSE.md`,path.join(root,`LICENSE-${revision}.md`));
 // Names only: do not import WotLK drops, stats or spawn locations.
 const namesRevision='0cb60ead1d8458f9f00df67d9444e71f29038894';
 const namesBase=`https://raw.githubusercontent.com/azerothcore/azerothcore-wotlk/${namesRevision}`;
 const namesDirectory=path.join(root,`names-${namesRevision}`);await mkdir(namesDirectory,{recursive:true});
 const localeFile=path.join(namesDirectory,'creature_template_locale.sql'),templateFile=path.join(namesDirectory,'creature_template.sql');
 await download(`${namesBase}/data/sql/base/db_world/creature_template_locale.sql`,localeFile);
 await download(`${namesBase}/data/sql/base/db_world/creature_template.sql`,templateFile);
 await download(`${namesBase}/LICENSE`,path.join(namesDirectory,'LICENSE'));
 const directory=path.join(root,build);await mkdir(directory,{recursive:true});
 for(const table of ['Map','UiMap','UiMapAssignment'])await download(`https://wago.tools/db2/${table}/csv?build=${build}&locale=zhTW`,path.join(directory,`${table}.csv`));
 for(const locale of ['enUS','koKR'])for(const table of ['Map','UiMap'])await download(`https://wago.tools/db2/${table}/csv?build=${build}&locale=${locale}`,path.join(directory,`${table}-${locale}.csv`));
 const wanted=new Set((await loadItems()).map(i=>i.id));try{const c=JSON.parse(await readFile(path.join('.data',`crafting-${process.env.BLIZZARD_REGION??'tw'}.json`),'utf8'));for(const item of recipeItems(c.recipes))wanted.add(item.id);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 const wantedFile=path.join(root,'wanted.json'),output=path.join(root,'extracted.json');await writeFile(wantedFile,JSON.stringify([...wanted]));
 const stdout=execFileSync('python3',['jobs/source-data/extract.py',dump,directory,wantedFile,output,localeFile,templateFile],{encoding:'utf8',maxBuffer:1024*1024,timeout:180000});console.log(stdout.trim());
 const stats=JSON.parse(stdout.trim().split('\n').at(-1)!),payload=JSON.parse(await readFile(output,'utf8')) as Record<string,Acquisition>;
 stats.nameSource={name:'AzerothCore zhTW',revision:namesRevision,url:`https://github.com/azerothcore/azerothcore-wotlk/tree/${namesRevision}`,localeChecksum:createHash('sha256').update(await readFile(localeFile)).digest('hex'),templateChecksum:createHash('sha256').update(await readFile(templateFile)).digest('hex')};
 if(!Object.keys(payload).length)throw Error('No drop sources; existing dataset preserved.');
 const checksum=createHash('sha256').update(await readFile(dump)).digest('hex'),importedAt=new Date().toISOString();
 await sql.begin(async tx=>{
 await tx`INSERT INTO acquisition_datasets(id,source_name,source_url,source_revision,game_version,map_build,imported_at,checksum,stats) VALUES(${ACQUISITION_DATASET},'CMaNGOS Classic DB',${`https://github.com/cmangos/classic-db/tree/${revision}`},${revision},'Classic 1.12.1 (z2815)',${build},${importedAt},${checksum},${tx.json(stats)}) ON CONFLICT(id) DO UPDATE SET source_url=excluded.source_url,source_revision=excluded.source_revision,map_build=excluded.map_build,imported_at=excluded.imported_at,checksum=excluded.checksum,stats=excluded.stats`;
 await tx`DELETE FROM item_acquisition_sources WHERE dataset_id=${ACQUISITION_DATASET}`;
 const entries=Object.entries(payload);for(let i=0;i<entries.length;i+=200){const batch=entries.slice(i,i+200).map(([item_id,data])=>({dataset_id:ACQUISITION_DATASET,item_id:Number(item_id),payload:data}));await tx`INSERT INTO item_acquisition_sources ${tx(batch)}`;}
 });
 console.log(`Imported ${Object.keys(payload).length} item acquisition summaries into PostgreSQL. Reference: Classic 1.12.1; ${revision}.`);
}finally{await lock.release();await sql.end({timeout:2});}
