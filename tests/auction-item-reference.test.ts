import {test} from 'node:test';
import assert from 'node:assert/strict';
import {expandSnapshot} from '../src/lib/snapshot-wire';
import type {Snapshot} from '../src/lib/model';
test('verified missing-item identity works with remote compact and full snapshots without changing prices',()=>{
 const row={id:'listing-1',itemId:278991,name:'中文名稱待補齊',english:'',category:'未分類',quantity:1,unitPrice:11009200,bid:null};
 const snapshot:Snapshot={mode:'live',updatedAt:null,markets:[],listings:[row]};
 for(const input of [snapshot,{...snapshot,itemMetadata:{278991:{...row}}}]){
 const item=expandSnapshot(input).listings[0];
 assert.equal(item.name,'Ancient Verdict');assert.ok(item.icon?.endsWith('/133047.jpg'));assert.equal(item.unitPrice,row.unitPrice);assert.equal(item.id,row.id);
 }
 const official={...row,name:'官方中文名稱',icon:'https://example.com/official.jpg'};
 assert.deepEqual(expandSnapshot({...snapshot,listings:[official]}).listings[0],{...official,english:'Ancient Verdict'});
});
