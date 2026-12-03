import {ensureDemoSeries} from '../src/lib/chart-repository';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import postgres from 'postgres';
import {db} from '../src/lib/db';
import {normalize} from '../src/lib/model';
import {saveSnapshots,load24hAverages,loadMarketCatalog,loadLatestEstimates,loadTradeHistory,saveItems,loadItems,saveQualities,saveClassifications,type StoredSnapshot} from '../src/lib/storage';
if(!process.env.DATABASE_URL)throw Error('Missing DATABASE_URL');
const original=process.env.DATABASE_URL;
const admin=postgres(original,{max:1,connect_timeout:5,onnotice:()=>{}});
const schema=`test_inference_${randomUUID().replaceAll('-','')}`;
let created=false;
try{
 await admin`CREATE SCHEMA ${admin(schema)}`;created=true;
 const url=new URL(original);url.searchParams.set('search_path',schema);process.env.DATABASE_URL=url.toString();process.env.STORAGE_DRIVER='postgres';
 const sql=db();await sql.unsafe(await readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));
 await saveItems([{id:2770,name:'銅礦石',english:'Copper Ore',category:'礦石',icon:null,checkedAt:'2026-11-30T01:00:00Z'}]);
 await saveQualities([{id:2770,quality:'COMMON',checkedAt:'2026-11-30T02:00:00Z'}]);
 assert.equal((await loadItems())[0].quality,'COMMON');assert.equal((await loadItems())[0].name,'銅礦石');
 await saveClassifications([{id:2770,classification:{classId:7,subclassId:7,className:'商品',subclassName:'金屬與石頭',source:'forever'},checkedAt:new Date().toISOString()}]);assert.equal((await loadItems())[0].classification?.classId,7);
 await saveItems([{...(await loadItems())[0],checkedAt:'2026-11-30T03:00:00Z'}]);assert.equal((await loadItems())[0].classification?.subclassId,7);
 const snapshot=(hour:number,quantities:[number,number,number][],market='tw-house-110'):StoredSnapshot=>({market:{id:market,label:'test only',faction:'alliance'},capturedAt:`2026-11-30T0${hour}:01:00Z`,sourceUpdatedAt:`2026-11-30T0${hour}:00:00Z`,sourceTimes:{commodity:`2026-11-30T0${hour}:00:00Z`,item:`2026-11-30T0${hour}:00:00Z`},listings:quantities.map(([id,unit_price,quantity])=>normalize({id,item:{id:2770},unit_price,quantity,time_left:'VERY_LONG'}))});
 const first=snapshot(1,[[1,100,10],[2,200,10],[3,300,10]]),second=snapshot(2,[[2,200,5],[3,300,10]]);
 await saveSnapshots([first]);assert.deepEqual(await loadLatestEstimates(first.market.id),{});
 await saveSnapshots([second]);await saveSnapshots([second]);await saveSnapshots([snapshot(0,[[1,1,10]])]);
 const history=await loadTradeHistory(first.market.id,2770,'2026-11-29T00:00:00Z','2026-12-01T00:00:00Z');
 const end=Date.parse(history[0].windowEnd);const avg=(await load24hAverages(first.market.id,end))['2770'];assert.equal(avg.quantity,15);assert.equal(avg.value,2000);assert.equal(avg.avgUnitPrice,2000/15);assert.deepEqual(await load24hAverages(first.market.id,end+86400000),{});assert.deepEqual(await load24hAverages('missing-market',end),{});
 assert.equal(history.length,1);assert.equal(history[0].quantity,15);assert(Math.abs(history[0].avgUnitPrice-2000/15)<1e-9);
 assert.equal((await sql`SELECT * FROM snapshots`).length,2);assert.equal((await sql`SELECT * FROM inferred_trades`).length,2);
 const demo=await ensureDemoSeries(first.market.id,2770);assert.equal(demo.length,768);assert.deepEqual(await ensureDemoSeries(first.market.id,2770),demo);assert.equal((await sql`SELECT * FROM demo_price_series`).length,1);assert.equal((await sql`SELECT * FROM inferred_trades`).length,2);assert.equal((await sql`SELECT * FROM snapshots WHERE market_id=${first.market.id}`).length,2);

 await saveSnapshots([snapshot(1,[[1,1,10]],'tw-house-111')]);assert.deepEqual(await loadLatestEstimates('tw-house-111'),{});
 const bad=snapshot(3,[],'bad-market');bad.market.faction='invalid' as never;
 await assert.rejects(saveSnapshots([snapshot(3,[[2,200,2],[3,300,10]]),bad]));
 assert.equal((await sql`SELECT * FROM snapshots WHERE market_id='tw-house-110'`).length,2);
 assert.equal((await loadTradeHistory(first.market.id,2770,'2026-11-29T00:00:00Z','2026-12-01T00:00:00Z')).length,1);
 const catalogBefore=(await loadMarketCatalog(first.market.id)).map(l=>l.itemId);assert.deepEqual(catalogBefore,[2770]);
 await saveSnapshots([snapshot(4,[])]);assert.deepEqual((await loadMarketCatalog(first.market.id)).map(l=>l.itemId),[2770]);
 assert.equal((await loadMarketCatalog('missing-market')).length,0);
 console.log('PostgreSQL inference verified: baseline, weighted prices, history, source dedup, reversed time, market isolation and transactional rollback.');
}finally{
 await db().end({timeout:2});if(created)await admin`DROP SCHEMA ${admin(schema)} CASCADE`;await admin.end({timeout:2});
}
