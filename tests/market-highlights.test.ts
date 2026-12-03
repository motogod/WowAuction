import {test} from 'node:test';
import assert from 'node:assert/strict';
import {popularTrades} from '../src/lib/market-highlights';
import type {Listing,TradeAverage} from '../src/lib/model';
const item=(itemId:number,quantity=1):Listing=>({id:String(itemId),itemId,name:'測試',english:'',category:'',quantity,unitPrice:100,bid:null});
const average=(quantity:number):TradeAverage=>({quantity,value:quantity*100,avgUnitPrice:100,windowStart:'2026-12-01T00:00:00Z',windowEnd:'2026-12-01T01:00:00Z'});
test('popular trades rank inferred units rather than listing stock and retain unavailable traded items',()=>{
 const result=popularTrades([item(1,9999),item(2,1)],[item(3,0)],{1:average(2),2:average(30),3:average(50)});
 assert.deepEqual(result.map(r=>r.item.itemId),[3,2,1]);assert.equal(result[0].quantity,0);assert.equal(result[0].min,Infinity);
});
test('highlights show at most five actual traded items and do not invent popular records',()=>{
 const listings=Array.from({length:8},(_,i)=>item(i+1));
 assert.equal(popularTrades(listings,[],{}).length,0);
 assert.equal(popularTrades(listings,[],Object.fromEntries(listings.map(i=>[i.itemId,average(i.itemId)]))).length,5);
});
