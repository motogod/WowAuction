/** Reserve capacity for user actions; background requests never occupy every slot. */
export function createPriorityInfoLoader<T>(fetcher:(id:number,locale:string)=>Promise<T>,max=4,backgroundMax=2){
 type Task={key:string;id:number;locale:string;priority:'foreground'|'background';promise:Promise<T>;resolve:(value:T)=>void;reject:(error:unknown)=>void;started:boolean};
 const tasks=new Map<string,Task>(),queue:Task[]=[];let active=0,background=0;
 const pump=()=>{
  while(active<max){
   let index=queue.findIndex(task=>task.priority==='foreground');
   if(index<0){if(background>=backgroundMax)break;index=queue.findIndex(task=>task.priority==='background');}
   if(index<0)break;
   const task=queue.splice(index,1)[0],isBackground=task.priority==='background';task.started=true;active++;if(isBackground)background++;
   void Promise.resolve().then(()=>fetcher(task.id,task.locale)).then(task.resolve,task.reject).finally(()=>{tasks.delete(task.key);active--;if(isBackground)background--;pump();});
  }
 };
 return {get(id:number,locale:string,priority:'foreground'|'background'='foreground'){
  const key=`${locale}:${id}`,existing=tasks.get(key);
  if(existing){if(priority==='foreground'&&!existing.started){existing.priority='foreground';pump();}return existing.promise;}
  if(priority==='background'&&queue.filter(task=>task.priority==='background').length>=8)return Promise.reject(new Error('Background prefetch queue is full'));
  let resolve!:(value:T)=>void,reject!:(error:unknown)=>void;
  const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});
  const task:Task={key,id,locale,priority,promise,resolve,reject,started:false};tasks.set(key,task);queue.push(task);pump();return promise;
 }};
}
