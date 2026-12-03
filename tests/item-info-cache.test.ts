import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createInfoCache} from '../src/lib/item-info-cache';
test('item info cache shares in-flight requests and reuses completed results',async()=>{
 let calls=0;let finish!:(v:{name:string})=>void;
 const cache=createInfoCache(async()=>{calls++;return new Promise<{name:string}>(resolve=>{finish=resolve;});});
 const a=cache.get(1),b=cache.get(1);assert.equal(a,b);assert.equal(calls,1);
 finish({name:'測試'});await a;assert.equal(cache.peek(1)?.name,'測試');await cache.get(1);assert.equal(calls,1);
});
test('failed preloads can retry and expired entries reload',async()=>{
 let calls=0;const cache=createInfoCache(async()=>{if(++calls===1)throw Error('temporary');return calls;},0);
 await assert.rejects(cache.get(1));assert.equal(await cache.get(1),2);assert.equal(cache.peek(1),undefined);assert.equal(await cache.get(1),3);
});
