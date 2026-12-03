/** Non-blocking coordination. ifAvailable must not be combined with AbortSignal. */
export async function withAlertCheckLock(manager:Pick<LockManager,'request'>|undefined,work:()=>Promise<void>,alive=()=>true):Promise<boolean>{
 let ran=false;
 const run=async()=>{if(alive()){ran=true;await work();}};
 if(!manager){await run();return ran;}
 try{await manager.request('wow-auction-alert-check',{ifAvailable:true},async lock=>{if(lock)await run();});}
 catch(error){if(!ran&&error instanceof DOMException&&['SecurityError','NotSupportedError'].includes(error.name))await run();else throw error;}
 return ran;
}
