import {spawn,type ChildProcess} from 'node:child_process';
import {createWriteStream} from 'node:fs';
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {acquireJobLock,JobBusyError} from '../src/lib/job-lock';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const logDir=path.join(root,'.data/logs');
const taipei=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',dateStyle:'short',timeStyle:'medium'}).format(new Date());
async function main(){
 await mkdir(logDir,{recursive:true,mode:0o700});
 let lock;try{lock=await acquireJobLock(path.join(root,'.data/hourly.lock'));}catch(e){if(e instanceof JobBusyError){console.log(`[${taipei()}] Previous sync still active; skipped.`);return;}throw e;}
 const startedAt=new Date().toISOString();const logPath=path.join(logDir,`sync-${taipei().slice(0,10)}.log`);
 const log=createWriteStream(logPath,{flags:'a',mode:0o600});
 let child:ChildProcess|undefined,cancelled=false,code=0,stage='auctions';
 const status=async(finished=false)=>{const temp=path.join(root,`.data/scheduler-status.${process.pid}.tmp`);await writeFile(temp,JSON.stringify({pid:process.pid,startedAt,finishedAt:finished?new Date().toISOString():null,stage,success:finished?code===0:null,cancelled,exitCode:finished?code:null,logPath},null,2),{mode:0o600});await rename(temp,path.join(root,'.data/scheduler-status.json'));};
 const cancel=()=>{cancelled=true;child?.kill('SIGTERM');};
 process.on('SIGTERM',cancel);process.on('SIGINT',cancel);
 const run=(file:string)=>new Promise<number>(resolve=>{
 child=spawn(process.execPath,['--env-file=.env.local','--import','tsx',path.join(root,'jobs',file)],{cwd:root,stdio:['ignore','pipe','pipe']});
 child.stdout?.on('data',data=>log.write(data));child.stderr?.on('data',data=>log.write(data));
 let killTimer:ReturnType<typeof setTimeout>|undefined;
 const timeout=setTimeout(()=>{log.write(`[${taipei()}] Step exceeded 25 minutes; terminating.\n`);child?.kill('SIGTERM');killTimer=setTimeout(()=>child?.kill('SIGKILL'),10000);},25*60*1000);
 child.on('error',error=>{log.write(`Unable to start sync: ${error.message}\n`);});
 child.on('close',(exitCode,signal)=>{clearTimeout(timeout);if(killTimer)clearTimeout(killTimer);child=undefined;resolve(exitCode??(signal?143:1));});
 });
 try{
 log.write(`\n[${taipei()}] Scheduled sync started\n`);await status();
 code=await run('sync-auctions.ts');
 if(code===0&&!cancelled){stage='items';await status();code=await run('sync-items.ts');}
 if(!cancelled&&await run('sync-news.ts')!==0)log.write('News refresh failed, retaining previous issues.\n');
 if(cancelled)code=143;
 }catch(error){code=1;log.write(`Runner failed: ${error instanceof Error?error.message:'unknown error'}\n`);}
 finally{
 log.write(`[${taipei()}] ${cancelled?'Cancelled':code===0?'Success':'Failed'} (exit ${code})\n`);
 await status(true);await new Promise<void>(resolve=>log.end(resolve));await lock.release();
 process.removeListener('SIGTERM',cancel);process.removeListener('SIGINT',cancel);
 }
 console.log(`[${taipei()}] Scheduled sync ${code===0?'succeeded':'failed'}; log: ${logPath}`);process.exitCode=code;
}
await main();
