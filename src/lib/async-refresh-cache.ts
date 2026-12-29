/** Bounded process cache: deduplicate misses; refresh recent data without blocking interaction. */
export function createAsyncRefreshCache<T>({freshMs,staleMs,limit=4,now=Date.now}:{freshMs:number;staleMs:number;limit?:number;now?:()=>number}){
 const values=new Map<string,{at:number;value:T}>(),pending=new Map<string,Promise<T>>();
 const start=(key:string,load:()=>Promise<T>)=>{
  const active=pending.get(key);if(active)return active;
  const task=Promise.resolve().then(load).then(value=>{values.delete(key);values.set(key,{at:now(),value});while(values.size>limit)values.delete(values.keys().next().value!);return value;}).finally(()=>pending.delete(key));
  pending.set(key,task);return task;
 };
 return {get(key:string,load:()=>Promise<T>):Promise<T>{
  const saved=values.get(key);
  if(saved&&now()-saved.at<staleMs){values.delete(key);values.set(key,saved);if(now()-saved.at>=freshMs)void start(key,load).catch(()=>{/* Keep the previous value until the hard expiry. */});return Promise.resolve(saved.value);}
  return start(key,load);
 }};
}
