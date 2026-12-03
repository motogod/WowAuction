import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inferTrades} from '../src/lib/inference';
import {normalize,type RawAuction} from '../src/lib/model';
import type {StoredSnapshot} from '../src/lib/storage';
const raw=(id:number,unit:number,qty=10,extra:Partial<RawAuction>={}):RawAuction=>({id,item:{id:2770},quantity:qty,unit_price:unit,time_left:'VERY_LONG',...extra});
const snapshot=(hour:number,auctions:RawAuction[],marketId='tw-house-110'):StoredSnapshot=>({market:{id:marketId,label:'test',faction:'alliance'},capturedAt:`2026-11-30T${String(hour).padStart(2,'0')}:01:00Z`,sourceUpdatedAt:`2026-11-30T${String(hour).padStart(2,'0')}:00:00Z`,sourceTimes:{commodity:`2026-11-30T${String(hour).padStart(2,'0')}:00:00Z`,item:`2026-11-30T${String(hour).padStart(2,'0')}:00:00Z`},listings:auctions.map(normalize)});
test('cheap unexpired disappearance and quantity decrease produce a weighted period, not last transaction price',()=>{
 const before=snapshot(1,[raw(1,100,10),raw(2,200,10),raw(3,300,10)]);
 const after=snapshot(2,[raw(2,200,5),raw(3,300,10)]);
 const {trades,periods}=inferTrades(before,after);assert.equal(trades.length,2);assert.equal(periods[0].quantity,15);assert.equal(periods[0].value,2000);assert.equal(periods[0].avgUnitPrice,2000/15);assert.equal(periods[0].quantityDecreaseUnits,5);
});
test('potential expiry, higher priced disappearances and bid-only orders are not counted',()=>{
 const before=snapshot(1,[raw(1,100,10,{time_left:'MEDIUM'}),raw(2,200),raw(3,300),raw(4,100,1,{unit_price:undefined,bid:50})]);
 assert.equal(inferTrades(before,snapshot(2,[raw(2,200)])).trades.length,0);
});
test('source intervals must advance, be complete and no longer than three hours',()=>{
 const old=snapshot(1,[raw(1,100),raw(2,200)]);
 for(const next of [snapshot(1,[raw(2,200)]),snapshot(0,[raw(2,200)]),snapshot(5,[raw(2,200)]),{...snapshot(2,[raw(2,200)]),sourceTimes:undefined}])assert.equal(inferTrades(old,next).trades.length,0);
 assert.throws(()=>inferTrades(old,snapshot(2,[],'tw-house-111')));
});
test('missing legacy expiry and empty feeds never manufacture historical trades',()=>{
 const old=snapshot(1,[raw(1,100),raw(2,200)]);old.listings[0].timeLeft=undefined;
 assert.equal(inferTrades(old,snapshot(2,[raw(2,200)])).trades.length,0);
 assert.equal(inferTrades(snapshot(1,[raw(1,100)]),snapshot(2,[])).trades.length,0);
});
test('equipment variants are not compared as equivalent cheap orders; source clocks are independent',()=>{
 const item=(id:number,buyout:number,bonus:number):RawAuction=>({id,item:{id:2915,bonus_lists:[bonus]},quantity:1,buyout,time_left:'VERY_LONG'});
 const old=snapshot(1,[item(1,1000,1),item(2,100,2),item(3,2000,1)]);
 const next=snapshot(2,[item(2,100,2),item(3,2000,1)]);
 assert.equal(inferTrades(old,next).trades[0].auctionId,'1');
 next.sourceTimes!.item=old.sourceTimes!.item;assert.equal(inferTrades(old,next).trades.length,0);
});
test('extreme prices above three times weighted reference are excluded',()=>{
 const before=snapshot(1,[raw(1,100,100),raw(2,1000,1)]);
 const after=snapshot(2,[raw(3,100,100)]);
 const result=inferTrades(before,after);assert(result.trades.some(t=>t.auctionId==='1'));assert(!result.trades.some(t=>t.auctionId==='2'));
});
