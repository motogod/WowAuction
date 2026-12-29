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

test('localized list subscribers receive the detail fetched by a modal or prefetch and can unsubscribe',async()=>{
 const cache=createInfoCache(async(id:number)=>({name:`中文物品 ${id}`}));
 const names:string[]=[];const stop=cache.subscribe(11632,value=>names.push(value.name));
 await cache.get(11632);assert.deepEqual(names,['中文物品 11632']);
 stop();await cache.get(11632);assert.equal(names.length,1);
 assert.equal(cache.peek(11632)?.name,'中文物品 11632');
});
