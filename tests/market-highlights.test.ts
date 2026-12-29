import {test} from 'node:test';
import assert from 'node:assert/strict';
import {topCraftProfits,topSales,popularTrades,highestPricedItems,staplePrices,recipeDemand} from '../src/lib/market-highlights';
import type {Listing,TradeAverage} from '../src/lib/model';
const item=(itemId:number,quantity=1):Listing=>({id:String(itemId),itemId,name:'測試',english:'',category:'',quantity,unitPrice:100,bid:null});
const average=(quantity:number):TradeAverage=>({quantity,value:quantity*100,avgUnitPrice:100,windowStart:'2026-12-01T00:00:00Z',windowEnd:'2026-12-01T01:00:00Z'});
test('popular trades rank inferred units rather than listing stock and retain unavailable traded items',()=>{
 const result=popularTrades([item(1,9999),item(2,1)],[item(3,0)],{1:average(2),2:average(30),3:average(50)});
 assert.deepEqual(result.map(r=>r.item.itemId),[3,2,1]);assert.equal(result[0].quantity,0);assert.equal(result[0].min,Infinity);
});
test('highlights show at most twelve actual traded items and do not invent popular records',()=>{
 const listings=Array.from({length:15},(_,i)=>item(i+1));
 assert.equal(popularTrades(listings,[],{}).length,0);
 assert.equal(popularTrades(listings,[],Object.fromEntries(listings.map(i=>[i.itemId,average(i.itemId)]))).length,12);
});

test('sustained trading outranks a single bulk sale and high value breaks equal activity',()=>{
 const listings=[item(1),item(2),item(3)];
 const result=popularTrades(listings,[],{
  1:{...average(100000),activeHours:1},
  2:{...average(100),value:100000,activeHours:20},
  3:{...average(100),value:10000,activeHours:20},
 });
 assert.deepEqual(result.map(r=>r.item.itemId),[2,3,1]);
 assert.ok(result.every(r=>Number.isFinite(r.heatScore)&&r.heatScore>=0&&r.heatScore<=100));
});

test('highest prices compare lowest buyout per item, exclude bids and invalid listings',()=>{
 const listing=(id:number,price:number|null,quantity=1)=>({...item(id,quantity),unitPrice:price});
 const rows=highestPricedItems([listing(1,999999),listing(1,100),listing(2,500),listing(3,null),listing(4,Infinity),listing(5,2000,0),listing(6,0)]);
 assert.deepEqual(rows.map(r=>[r.item.itemId,r.min]),[[2,500],[1,100]]);
});
test('staples require both buyouts and trades, cap each group, and rank by activity',()=>{
 const items=[1,2,3,4,5,6].map(id=>item(id));
 const demand=Object.fromEntries(items.map(i=>[i.itemId,{uses:1,advanced:0}]));
 const sales=Object.fromEntries(items.slice(0,5).map(i=>[i.itemId,{...average(10),activeDays:i.itemId}]));
 const rows=staplePrices([...items.slice(0,4),{...item(5),unitPrice:null},item(6),{...item(4),unitPrice:50}],sales,demand,true);
 assert.deepEqual(rows.map(r=>[r.item.itemId,r.min]),[[4,50],[3,100],[2,100]]);
});
test('recipe demand counts each ingredient once per recipe and favors advanced uses',()=>{
 const ingredient={item:{id:7,name:'test'},quantity:2};
 const demand=recipeDemand([{skill:300,reagents:[ingredient,ingredient]},{skill:100,reagents:[ingredient]}]);
 assert.deepEqual(demand[7],{uses:2,advanced:1});
 assert.equal(staplePrices([item(1),item(7)],{1:average(10),7:average(10)},{...demand,1:{uses:1,advanced:0}})[0].item.itemId,7);
});
test('advanced specialization beats broad low-level uses at equal sales in both windows',()=>{
 const demand={1:{uses:120,advanced:5},2:{uses:24,advanced:22},3:{uses:1,advanced:1}};
 const trade={...average(100),activeDays:6,activeHours:22};
 for(const weekly of [false,true]){
  const rows=staplePrices([item(1),item(2),item(3)],{1:trade,2:trade,3:trade},demand,weekly);
  assert.equal(rows[0].item.itemId,2);
 }
});
test('reserve nine slots at one gold average, including the boundary, independent of buyout',()=>{
 const items=Array.from({length:15},(_,i)=>({...item(i+1),unitPrice:i<9?1:20000,
  classification:{classId:7,subclassId:i%5,className:'',subclassName:'',source:'forever' as const}}));
 const sales=Object.fromEntries(items.map(({itemId:id})=>[id,{quantity:2,value:id<=9?20000:19999,activeHours:id<=9?1:24,activeDays:id<=9?1:7}]));
 for(const weekly of [true,false]){
  const result=staplePrices(items,sales,{},weekly);
  assert.equal(new Set(result.map(r=>r.item.itemId)).size,12);
  assert.equal(result.filter(r=>r.item.itemId<=9).length,9);
  assert.equal(staplePrices(items.slice(9),sales,{},weekly).length,3);
  assert.equal(staplePrices(items,sales,{},weekly)[0].item.itemId,10);
 }
});
const supply=(id:number,quantity=1,classId=7):Listing=>({...item(id,quantity),classification:{classId,subclassId:0,className:'',subclassName:'',source:'forever'}});
test('sales rank by total value, retaining sold-out items and grouping listings',()=>{
 const sales={1:average(10),2:{...average(2),value:2000,avgUnitPrice:1000},3:{...average(1),value:900,avgUnitPrice:900},4:average(0)};
 const rows=topSales([supply(1,30),supply(1,5),supply(3,900),supply(4),supply(5)],[supply(2)],sales);
 assert.deepEqual(rows.map(row=>[row.item.itemId,row.quantity]),[[2,0],[1,35],[3,900]]);
});
test('sales exclude equipment before selecting twelve materials and consumables',()=>{
 const goods=Array.from({length:12},(_,i)=>supply(i+1,1,i%2?0:7));
 const catalog=[supply(13,1,4),supply(14,1,2),item(15)];
 const sales=Object.fromEntries([...goods,...catalog].map(i=>[i.itemId,average(i.itemId)]));
 assert.deepEqual(topSales(goods,catalog,sales).map(r=>r.item.itemId),goods.map(i=>i.itemId).reverse());
});
test('craft ranking uses net per craft, cheapest listings and one best recipe per product',()=>{
 const make=(id:number,count:number,quantity=1)=>({
  key:String(id),name:'recipe',english:'recipe',profession:'test',skill:300,itemLevel:null,
  craftedItem:{id,name:'output'},reagents:[{item:{id:1,name:'material'},quantity:count}],
  quantity,source:'forever' as const,sources:[],
 });
 const listings=[item(1),{...item(1),unitPrice:200},...([2,3,4,5].map(id=>({...supply(id),unitPrice:1000})))];
 const recipes=[make(2,2),make(2,1),make(3,10,2),make(4,11),{...make(5,1),quantityMax:2},make(6,1)];
 const results=topCraftProfits(listings,recipes,'tw-house-113');
 assert.deepEqual(results.map(r=>[r.item.itemId,r.cost,r.fee,r.net]),[[3,1000,100,900],[2,100,50,850]]);
 assert.equal(topCraftProfits(listings,recipes,'tw-house-116')[0].net,750);
 assert.deepEqual(topCraftProfits(listings.slice(2),recipes,'tw-house-113'),[]);
});
test('craft profit filters products before ranking, defaulting to non-gear',()=>{
 const recipes=Array.from({length:14},(_,i)=>({
  key:String(i),name:'recipe',english:'recipe',profession:'test',skill:300,itemLevel:null,
  craftedItem:{id:i+2,name:'output'},reagents:[{item:{id:1,name:'material'},quantity:1}],
  quantity:1,source:'forever' as const,sources:[],
 }));
 const listings=[item(1),...recipes.map((r,i)=>({...supply(r.craftedItem.id,1,i<12?(i%2?4:2):0),unitPrice:2000-i*50}))];
 assert.deepEqual(topCraftProfits(listings,recipes,'tw-house-113').map(r=>r.item.itemId),[14,15]);
 assert.equal(topCraftProfits(listings,recipes,'tw-house-113',true).length,12);
});
