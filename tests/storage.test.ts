import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
test('snapshot updates preserve unselected markets and metadata across processes',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wow-storage-'));
 const modulePath=new URL('../src/lib/storage.ts',import.meta.url).href;
 const run=(code:string)=>{const result=spawnSync(process.execPath,['--import',path.resolve('node_modules/tsx/dist/loader.mjs'),'--input-type=module','-e',`import {saveSnapshots,loadSnapshots,saveItems,loadItems,loadLatestEstimates,loadTradeHistory} from ${JSON.stringify(modulePath)};${code}`],{cwd:dir,env:{...process.env,STORAGE_DRIVER:'file'},encoding:'utf8'});assert.equal(result.status,0,result.stderr);return result.stdout.trim();};
 try{
 const snapshot=(id:string)=>({market:{id,label:id,faction:'alliance'},capturedAt:new Date().toISOString(),sourceUpdatedAt:null,listings:[]});
 run(`await saveSnapshots(${JSON.stringify([snapshot('a'),snapshot('b')])});await saveItems([{id:2770,name:'銅礦石',english:'Copper Ore',category:'礦石',icon:null,checkedAt:new Date().toISOString()}]);`);
 run(`await saveSnapshots(${JSON.stringify([snapshot('a')])});`);
 const output=JSON.parse(run('console.log(JSON.stringify({snapshots:await loadSnapshots(),items:await loadItems()}))'));
 assert.equal(output.snapshots.length,2);assert.equal(output.items[0].name,'銅礦石');
 const listing=(id:string,unitPrice:number,quantity:number)=>({id,itemId:2770,name:'銅礦石',english:'',category:'礦石',unitPrice,quantity,bid:null,auctionType:'commodity',timeLeft:'VERY_LONG'});
 const before={...snapshot('history'),sourceTimes:{commodity:'2026-11-30T01:00:00Z'},listings:[listing('1',100,10),listing('2',200,10)]};
 const after={...snapshot('history'),sourceTimes:{commodity:'2026-11-30T02:00:00Z'},listings:[listing('2',200,5)]};
 run(`await saveSnapshots(${JSON.stringify([before])});await saveSnapshots(${JSON.stringify([after])});await saveSnapshots(${JSON.stringify([after])});`);
 const periods=JSON.parse(run("console.log(JSON.stringify(await loadTradeHistory('history',2770,'2026-11-29T00:00:00Z','2026-12-01T00:00:00Z')))"));
 assert.equal(periods.length,1);assert.equal(periods[0].quantity,15);assert.equal(periods[0].value,2000);

 }finally{await rm(dir,{recursive:true,force:true});}
});
