import test from 'node:test';
import assert from 'node:assert/strict';
import {createPriorityInfoLoader} from '../src/lib/priority-info-loader';
const flush=()=>new Promise<void>(resolve=>setImmediate(resolve));
test('background warming reserves capacity, merges duplicate requests and serves clicks before waiting background tasks',async()=>{
 const starts:number[]=[],finish=new Map<number,(value:number)=>void>();
 const loader=createPriorityInfoLoader((id)=>{starts.push(id);return new Promise<number>(resolve=>finish.set(id,resolve));},2,1);
 const first=loader.get(1,'zh-TW','background'),waiting=loader.get(2,'zh-TW','background');
 assert.equal(loader.get(1,'zh-TW'),first);
 const click=loader.get(3,'zh-TW'),nextClick=loader.get(4,'zh-TW');await flush();assert.deepEqual(starts,[1,3]);
 finish.get(1)!(1);await flush();assert.deepEqual(starts,[1,3,4]);
 finish.get(3)!(3);await flush();assert.deepEqual(starts,[1,3,4,2]);
 finish.get(4)!(4);finish.get(2)!(2);assert.deepEqual(await Promise.all([first,waiting,click,nextClick]),[1,2,3,4]);
});
test('a click promotes its already queued background request rather than waiting behind unrelated work',async()=>{
 const started:number[]=[],finish=new Map<number,()=>void>();
 const loader=createPriorityInfoLoader((id)=>{started.push(id);return new Promise<void>(resolve=>finish.set(id,resolve));},2,1);
 const a=loader.get(1,'en','background'),b=loader.get(2,'en','background');
 assert.equal(loader.get(2,'en','foreground'),b);await flush();assert.deepEqual(started,[1,2]);finish.get(1)!();finish.get(2)!();await Promise.all([a,b]);
});
