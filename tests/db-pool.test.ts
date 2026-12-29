import test from 'node:test';
import assert from 'node:assert/strict';
import {db} from '../src/lib/db';
test('module reevaluation reuses one PostgreSQL pool instead of leaking hot-reload pools',async()=>{
 const previous=process.env.DATABASE_URL;
 process.env.DATABASE_URL='postgres://postgres@127.0.0.1:1/wowauction_test';
 const shared=globalThis as typeof globalThis&{__wowAuctionPostgres?:ReturnType<typeof db>};
 try{
  const first=db();
  const url=new URL('../src/lib/db.ts',import.meta.url);url.search='reload=pool-test';
  const reloaded=await import(url.href);
  assert.strictEqual(reloaded.db(),first);assert.strictEqual(db(),first);
  delete process.env.DATABASE_URL;assert.throws(()=>db(),/DATABASE_URL/);
 }finally{
  await shared.__wowAuctionPostgres?.end({timeout:0});delete shared.__wowAuctionPostgres;
  if(previous===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=previous;
 }
});
