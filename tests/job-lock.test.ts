import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {acquireJobLock,JobBusyError} from '../src/lib/job-lock';
test('a running owner blocks overlapping jobs and release permits the next job',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wow-lock-'));const file=path.join(dir,'sync.lock');
 try{const lock=await acquireJobLock(file);await assert.rejects(acquireJobLock(file),e=>e instanceof JobBusyError);await lock.release();const next=await acquireJobLock(file);await next.release();}finally{await rm(dir,{recursive:true,force:true});}
});
test('terminated owners recover automatically but release never removes a replacement owner',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wow-lock-'));const file=path.join(dir,'sync.lock');
 try{const dead=spawnSync(process.execPath,['-e','']);assert.equal(dead.status,0);await writeFile(file,JSON.stringify({pid:dead.pid,token:'dead'}));const lock=await acquireJobLock(file);await writeFile(file,JSON.stringify({pid:process.pid,token:'replacement'}));await lock.release();assert.equal(JSON.parse(await readFile(file,'utf8')).token,'replacement');}finally{await rm(dir,{recursive:true,force:true});}
});
