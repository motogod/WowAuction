import test from 'node:test';
import assert from 'node:assert/strict';
import {questSources} from '../src/lib/acquisition';

test('explicit Forever quest rewards are preserved even when the quest title is missing',()=>{
 assert.deepEqual(questSources([{t:'quest',q:96622,n:'Quest 96622',lv:57,side:'',fv:true,src:'forever'}]),[{id:96622,name:null,level:57,side:null,confirmed:true,url:'https://foreverdb.net/quest/96622'}]);
});
test('quest extraction rejects unrelated and invalid records and preserves reference status and known faction',()=>{
 const result=questSources([{t:'vendor',q:1},{t:'quest',q:'2'},{t:'quest',q:-1},{t:'quest',q:3,n:'A Rest Without Pain',lv:0,side:'Horde'}]);
 assert.equal(result.length,1);assert.equal(result[0].name,'A Rest Without Pain');assert.equal(result[0].level,null);assert.equal(result[0].side,'horde');assert.equal(result[0].confirmed,false);
});
test('duplicate quest links prefer the Forever-confirmed record',()=>{
 const result=questSources([{t:'quest',q:1,n:'Quest 1'},{t:'quest',q:1,n:'Known title',fv:true}]);
 assert.equal(result.length,1);assert.equal(result[0].name,'Known title');assert.equal(result[0].confirmed,true);
});
