import test from 'node:test';
import assert from 'node:assert/strict';
import {craftProfit} from '../src/lib/craft-profit';

const recipe={craftedItem:{id:1,name:'成品'},quantity:1,reagents:[{item:{id:2,name:'材料'},quantity:3}]};
const prices=new Map([[1,210000],[2,50000]]);
const market='tw-house-113';
test('profit uses material cost as denominator and deducts market fee',()=>{
 const result=craftProfit(recipe,prices,market);
 assert.equal(result.fee,10500);
 assert.equal(result.net,49500);
 assert.equal(result.percent,33);
 assert.equal(craftProfit(recipe,prices,'tw-house-116').fee,31500);
});
test('fixed multiple outputs and losses',()=>{
 assert.equal(craftProfit({...recipe,quantity:2},prices,market).net,249000);
 assert.equal(craftProfit(recipe,new Map([[1,100000],[2,50000]]),market).net,-55000);
});
test('unknown prices and uncertain yields do not produce profit estimates',()=>{
 for(const id of [1,2]){
  const partial=new Map(prices);
  partial.delete(id);
  assert.equal(craftProfit(recipe,partial,market).percent,null);
 }
 assert.equal(craftProfit({...recipe,quantityMax:2},prices,market).net,null);
 assert.equal(craftProfit({...recipe,quantity:null},prices,market).net,null);
});
