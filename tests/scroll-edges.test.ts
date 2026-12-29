import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scrollEdges} from '../src/lib/scroll-edges';
test('arrows identify hidden choices at the start, middle and end of a row',()=>{
 assert.deepEqual(scrollEdges(0,200,500),{left:false,right:true});
 assert.deepEqual(scrollEdges(150,200,500),{left:true,right:true});
 assert.deepEqual(scrollEdges(300,200,500),{left:true,right:false});
 assert.deepEqual(scrollEdges(0,500,200),{left:false,right:false});
});
test('fractional dimensions and elastic overscroll do not leave an incorrect edge arrow',()=>{
 assert.deepEqual(scrollEdges(.4,200,500),{left:false,right:true});
 assert.deepEqual(scrollEdges(299.6,200,500),{left:true,right:false});
 assert.deepEqual(scrollEdges(-20,200,500),{left:false,right:true});
 assert.deepEqual(scrollEdges(320,200,500),{left:true,right:false});
});
