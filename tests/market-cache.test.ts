import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MarketSnapshotCache} from '../src/lib/market-cache';
import type {Snapshot} from '../src/lib/model';
const snapshot=(marketId:string):Snapshot=>({mode:'live',marketId,updatedAt:null,markets:[],listings:[]});
test('fresh market revisits reuse snapshots; expiry and explicit refresh load again',async()=>{
 let now=0,calls=0;const forces:boolean[]=[];
 const cache=new MarketSnapshotCache(async(key,force)=>{calls++;forces.push(force);return snapshot(key);},()=>now,100);
 const first=await cache.get('a');assert.equal(await cache.get('a'),first);assert.equal(calls,1);
 await cache.get('b');await cache.get('a');assert.equal(calls,2);
 now=101;assert.equal(cache.peek('a'),first);await cache.get('a');assert.equal(calls,3);
 await cache.get('a',true);assert.equal(calls,4);assert.equal(forces.at(-1),true);
});
test('rapid revisits share in-flight requests and different markets resolve independently',async()=>{
 const resolve=new Map<string,(s:Snapshot)=>void>();let calls=0;
 const cache=new MarketSnapshotCache(key=>{calls++;return new Promise(done=>resolve.set(key,done));});
 const a=cache.get('a'),aAgain=cache.get('a'),b=cache.get('b');assert.equal(a,aAgain);
 await Promise.resolve();assert.equal(calls,2);
 resolve.get('b')!(snapshot('b'));await b;assert.equal(cache.peek('b')!.marketId,'b');
 resolve.get('a')!(snapshot('a'));await a;assert.equal(cache.peek('a')!.marketId,'a');assert.equal(cache.peek('b')!.marketId,'b');
});
test('failed refresh preserves existing data and failed initial requests can retry',async()=>{
 let fail=false,calls=0;const cache=new MarketSnapshotCache(async key=>{calls++;if(fail)throw Error('offline');return snapshot(key);});
 const previous=await cache.get('a');fail=true;await assert.rejects(cache.get('a',true));assert.equal(cache.peek('a'),previous);
 await assert.rejects(cache.get('b'));assert.equal(cache.peek('b'),undefined);fail=false;await cache.get('b');assert.equal(calls,4);
});
test('default response is also cached by its canonical market ID',async()=>{
 let calls=0;const cache=new MarketSnapshotCache(async()=>{calls++;return snapshot('tw-house-110');});
 const initial=await cache.get('');assert.equal(await cache.get('tw-house-110'),initial);assert.equal(calls,1);
});
