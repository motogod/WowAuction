import test from 'node:test';
import assert from 'node:assert/strict';
import {masonryLayout} from '../src/lib/masonry-layout';
test('boss cards fill the shortest column instead of waiting for the tallest row',()=>{
 const result=masonryLayout(1000,[200,600,150,100]);
 assert.equal(result.columns,2);assert.equal(result.cardWidth,491);
 assert.deepEqual(result.positions,[{left:0,top:0},{left:509,top:0},{left:0,top:218},{left:0,top:386}]);assert.equal(result.height,600);
});
test('masonry keeps 1/2/3 columns, source ordering for ties, and reflows when a card expands',()=>{
 assert.equal(masonryLayout(360,[10,20]).columns,1);assert.equal(masonryLayout(1500,[10,20,30,40]).columns,3);
 const expanded=masonryLayout(1000,[700,200,150]);assert.deepEqual(expanded.positions[2],{left:509,top:218});
 assert.equal(masonryLayout(1000,[]).height,0);
});
