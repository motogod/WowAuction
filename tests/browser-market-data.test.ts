import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browserMarketData} from '../src/lib/browser-market-data';
import {initialMarket} from '../src/lib/market-preference';

test('explicit market bypasses location lookup and navigation shares the expanded auction data',async t=>{
 const calls:string[]=[];
 t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
  calls.push(init.cache??'');
  assert.match(url,/^\/api\/auctions\?market=tw-house-113&/);
  return Response.json({marketId:'tw-house-113',markets:[],listings:[{itemId:1}],itemMetadata:{1:{name:'測試'}}});
 });
 const market=await initialMarket(new URLSearchParams('market=tw-house-113'));
 assert.equal(calls.length,0);
 const overview=browserMarketData.get(market);
 assert.equal(browserMarketData.get(market),overview);
 const data=await overview;
 assert.equal(data.listings[0].name,'測試');
 assert.equal(await browserMarketData.get(market),data);
 assert.deepEqual(calls,['default']);
 await browserMarketData.get(market,true);
 assert.deepEqual(calls,['default','reload']);
});
