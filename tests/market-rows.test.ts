import test from 'node:test';
import assert from 'node:assert/strict';
import {marketRows} from '../src/lib/market-rows';
import type {Listing} from '../src/lib/model';
const item=(id:number,price:number|null,quantity=1):Listing=>({id:String(id),itemId:id,name:'商品',english:'',category:'',unitPrice:price,quantity,bid:null});
test('all catalog includes unavailable items without turning historical price or stock into current listings',()=>{
 const active=[item(1,100,3),{...item(1,200,2),id:'another'},item(2,null)];
 const catalog=[item(1,999,40),item(3,500,50)];
 assert.equal(marketRows(active,catalog,false).length,2);
 const rows=marketRows(active,catalog,true);assert.equal(rows.length,3);assert.equal(rows[0].min,100);assert.equal(rows[0].quantity,5);assert.equal(rows[0].list.length,2);
 const gone=rows.find(r=>r.item.itemId===3)!;assert.equal(gone.min,Infinity);assert.equal(gone.quantity,0);assert.deepEqual(gone.list,[]);
 assert.equal(rows.find(r=>r.item.itemId===2)!.list.length,1);
});
