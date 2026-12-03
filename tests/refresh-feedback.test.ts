import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changedPrices} from '../src/lib/refresh-feedback';
import type {Snapshot,TradeAverage,TradePeriod} from '../src/lib/model';
const listing=(id:number,price:number|null)=>({id:String(id),itemId:id,name:'測試',english:'',category:'',quantity:1,unitPrice:price,bid:null});
const period=(price:number):TradeAverage=>({avgUnitPrice:price,quantity:1,value:price,windowStart:'2026-12-01T00:00:00Z',windowEnd:'2026-12-01T01:00:00Z'});
const snapshot=(extra:Partial<Snapshot>={}):Snapshot=>({mode:'live',marketId:'tw-house-110',updatedAt:null,markets:[],listings:[listing(1,100),listing(1,200)],...extra});
test('refresh highlights each displayed price independently and uses the lowest listing',()=>{
 const before=snapshot({averages24h:{1:period(150)},estimates:{1:period(130) as TradePeriod}});
 const after=snapshot({listings:[listing(1,110),listing(1,190)],averages24h:{1:period(140)},estimates:{1:period(130) as TradePeriod}});
 assert.deepEqual(changedPrices(before,after),{1:{price:'up',average:'down'}});
});
test('first load, different markets, missing prices and removed listings do not imply a move',()=>{
 const before=snapshot();
 assert.deepEqual(changedPrices(undefined,before),{});
 assert.deepEqual(changedPrices(before,snapshot({marketId:'other',listings:[listing(1,120)]})),{});
 assert.deepEqual(changedPrices(before,snapshot({listings:[listing(2,500),listing(1,null)]})),{});
 assert.deepEqual(changedPrices(before,snapshot({listings:[]})),{});
});
test('unchanged visible copper amounts do not flash; zero remains a valid price',()=>{
 assert.deepEqual(changedPrices(snapshot({listings:[listing(1,100.1)]}),snapshot({listings:[listing(1,100.9)]})),{});
 assert.deepEqual(changedPrices(snapshot(),snapshot({listings:[listing(1,0)]})),{1:{price:'down'}});
});
