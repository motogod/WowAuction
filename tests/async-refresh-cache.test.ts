import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAsyncRefreshCache} from '../src/lib/async-refresh-cache';
test('concurrent cache misses share one load and fresh reads do not reload',async()=>{
 let calls=0;const cache=createAsyncRefreshCache<number>({freshMs:10,staleMs:100});const load=async()=>++calls;
 assert.deepEqual(await Promise.all([cache.get('a',load),cache.get('a',load)]),[1,1]);assert.equal(await cache.get('a',load),1);assert.equal(calls,1);
});
test('recent expired data returns immediately while one background refresh runs',async()=>{
 let now=0;const cache=createAsyncRefreshCache<number>({freshMs:10,staleMs:100,now:()=>now});await cache.get('a',async()=>1);now=20;
 let finish!:(n:number)=>void,calls=0;const load=()=>{calls++;return new Promise<number>(resolve=>{finish=resolve;});};
 assert.deepEqual(await Promise.all([cache.get('a',load),cache.get('a',load)]),[1,1]);assert.equal(calls,1);finish(2);await new Promise(resolve=>setImmediate(resolve));assert.equal(await cache.get('a',load),2);
});
test('hard expiry awaits refresh, failed refresh retains recent data and retries',async()=>{
 let now=0;const cache=createAsyncRefreshCache<number>({freshMs:10,staleMs:100,now:()=>now});await cache.get('a',async()=>1);now=20;
 assert.equal(await cache.get('a',async()=>{throw Error('offline');}),1);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(await cache.get('a',async()=>2),1);await new Promise(resolve=>setImmediate(resolve));now=200;
 await assert.rejects(cache.get('a',async()=>{throw Error('offline');}));assert.equal(await cache.get('a',async()=>3),3);
});
test('distinct data versions remain isolated and least recently used entries are bounded',async()=>{
 const cache=createAsyncRefreshCache<number>({freshMs:100,staleMs:200,limit:2});await cache.get('v1',async()=>1);await cache.get('v2',async()=>2);await cache.get('v1',async()=>9);await cache.get('v3',async()=>3);assert.equal(await cache.get('v1',async()=>9),1);assert.equal(await cache.get('v2',async()=>4),4);
});
