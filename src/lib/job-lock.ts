import {open,readFile,unlink,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
export class JobBusyError extends Error{}
function alive(pid:number){try{process.kill(pid,0);return true;}catch(e){return (e as NodeJS.ErrnoException).code!=='ESRCH';}}
export async function acquireJobLock(file:string){
 await mkdir(dirname(file),{recursive:true});const token=randomUUID();
 for(let attempt=0;attempt<3;attempt++){
 try{
 const handle=await open(file,'wx',0o600);await handle.writeFile(JSON.stringify({pid:process.pid,token,startedAt:new Date().toISOString()}));
 return {async release(){await handle.close();try{const owner=JSON.parse(await readFile(file,'utf8'));if(owner.token===token)await unlink(file);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}};
 }catch(e){
 if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;
 let owner:{pid:number;token:string};
 try{owner=JSON.parse(await readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')continue;throw new JobBusyError(`Lock exists or is being created: ${file}`);}
 if(!Number.isInteger(owner.pid)||owner.pid<=0||alive(owner.pid))throw new JobBusyError(`Job already active: ${file}`);
 try{const current=JSON.parse(await readFile(file,'utf8'));if(current.token===owner.token)await unlink(file);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 }
 }
 throw new JobBusyError(`Unable to acquire lock: ${file}`);
}
