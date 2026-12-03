import {test} from 'node:test';
import assert from 'node:assert/strict';
import {withAlertCheckLock} from '../src/lib/alert-check-lock';
test('only one cooperating tab checks at a time; a later check can acquire the released lock',async()=>{
 let held=false,release!:()=>void,runs=0;
 const manager={request:async(_name:string,options:LockOptions,callback:LockGrantedCallback<unknown>)=>{assert.equal(options.ifAvailable,true);assert.equal(options.signal,undefined);if(held)return callback(null);held=true;try{return await callback({name:'test',mode:'exclusive'} as Lock);}finally{held=false;}}} as Pick<LockManager,'request'>;
 const first=withAlertCheckLock(manager,async()=>{runs++;await new Promise<void>(resolve=>release=resolve);});
 assert.equal(await withAlertCheckLock(manager,async()=>{runs++;}),false);assert.equal(runs,1);release();assert.equal(await first,true);
 assert.equal(await withAlertCheckLock(manager,async()=>{runs++;}),true);assert.equal(runs,2);
});
test('unsupported or security-blocked locks fall back, but obsolete work never runs',async()=>{
 let runs=0;assert.equal(await withAlertCheckLock(undefined,async()=>{runs++;}),true);
 const manager={request:async()=>{throw new DOMException('blocked','SecurityError');}} as unknown as Pick<LockManager,'request'>;
 assert.equal(await withAlertCheckLock(manager,async()=>{runs++;}),true);
 assert.equal(await withAlertCheckLock(undefined,async()=>{runs++;},()=>false),false);assert.equal(runs,2);
});
