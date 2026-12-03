import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
test('targeted snapshot prices select each market minimum, skip bids, and retain missing item results',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wow-alert-prices-'));
 try{await mkdir(path.join(dir,'.data'));
 const listing=(id:number,price:number|null,quantity=1)=>({id:String(id)+':'+price,itemId:id,name:'',english:'',category:'',unitPrice:price,quantity,bid:1});
 const snapshots=[{market:{id:'tw-house-110'},sourceUpdatedAt:'2026-12-02T09:00:00Z',capturedAt:'2026-12-02T09:01:00Z',listings:[listing(1,200,3),listing(1,90,2),listing(1,null),listing(2,null),listing(1,1,0)]},{market:{id:'us-house-110'},sourceUpdatedAt:'2026-12-02T09:00:00Z',capturedAt:'2026-12-02T09:01:00Z',listings:[listing(1,500)]}];
 await writeFile(path.join(dir,'.data/market-state.json'),JSON.stringify({snapshots,periods:[]}));
 const modulePath=new URL('../src/lib/alert-prices.ts',import.meta.url).href;
 const run=spawnSync(process.execPath,['--import',path.resolve('node_modules/tsx/dist/loader.mjs'),'--input-type=module','-e',`import {loadAlertPrices} from ${JSON.stringify(modulePath)};console.log(JSON.stringify(await loadAlertPrices([{marketId:'tw-house-110',itemId:1},{marketId:'us-house-110',itemId:1},{marketId:'tw-house-110',itemId:2},{marketId:'kr-house-110',itemId:1}])));`],{cwd:dir,env:{...process.env,STORAGE_DRIVER:'file'},encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);const results:import('../src/lib/in-app-alerts').AlertQuote[]=JSON.parse(run.stdout);
 assert.equal(results.find(r=>r.marketId==='tw-house-110'&&r.itemId===1)?.price,90);assert.equal(results.find(r=>r.marketId==='tw-house-110'&&r.itemId===1)?.quantity,5);assert.equal(results.find(r=>r.marketId==='us-house-110')?.price,500);assert.equal(results.find(r=>r.itemId===2)?.price,null);assert.equal(results.find(r=>r.marketId==='kr-house-110')?.sourceUpdatedAt,null);
 }finally{await rm(dir,{recursive:true,force:true});}
});
