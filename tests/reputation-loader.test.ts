import test from 'node:test';
import assert from 'node:assert/strict';
import {loadReputations,peekReputations} from '../src/lib/reputation-loader';

test('reputation cache deduplicates navigation, isolates locales, refreshes expired data and retries errors',async()=>{
 const originalFetch=globalThis.fetch,originalNow=Date.now;
 let now=1000,calls=0,fail=false;
 Date.now=()=>now;
 globalThis.fetch=async()=>{
  calls++;
  return new Response(JSON.stringify(fail?{error:'unavailable'}:{build:String(calls),factions:[{id:1,rewards:[{id:2}]},{id:3,rewards:[]}]}),{status:fail?503:200});
 };
 try{
  const first=loadReputations('en');
  assert.equal(loadReputations('en'),first);
  const data=await first;
  assert.equal(data.factions.length,1);
  assert.equal(await loadReputations('en'),data);
  assert.equal(calls,1);
  assert.equal(peekReputations('zh-TW'),null);
  await loadReputations('zh-TW');assert.equal(calls,2);
  now+=300_001;
  assert.equal(peekReputations('en'),data);
  fail=true;
  await assert.rejects(loadReputations('en'),/unavailable/);
  assert.equal(peekReputations('en'),data);
  fail=false;
  assert.notEqual(await loadReputations('en'),data);
  assert.equal(calls,4);
 }finally{globalThis.fetch=originalFetch;Date.now=originalNow;}
});
