'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {withAlertCheckLock} from '@/lib/alert-check-lock';
import {useWatchlist} from './use-watchlist';
import {ALERT_POLL_MS,activeAlertItems,emptyAlertRuntime,parseAlertRuntime,ruleSignature,type AlertRuntime} from '@/lib/in-app-alerts';
import {watchKey} from '@/lib/watchlist';
export function useInAppAlerts(){
 const watches=useWatchlist(),items=useRef(watches.items);items.current=watches.items;
 const [runtime,setRuntime]=useState<AlertRuntime>(emptyAlertRuntime);
 const [checking,setChecking]=useState(false),[lastCheck,setLastCheck]=useState<string|null>(null),[error,setError]=useState(false),[stale,setStale]=useState(false),[nonce,setNonce]=useState(0),[toastIds,setToastIds]=useState<string[]>([]);
 const synced=useRef<string|null>(null),queue=useRef<Promise<unknown>>(Promise.resolve()),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const request=useCallback((body:object)=>{
  const task=queue.current.catch(()=>{}).then(async()=>{
   const response=await fetch('/api/notifications',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw Error('Notification service unavailable');
   const data=await response.json();if(!data.runtime||data.runtime.version!==1)throw Error('Invalid notifications');
   if(alive.current){
    const next=parseAlertRuntime(JSON.stringify(data.runtime));next.notices=next.notices.filter(notice=>!notice.demo);setRuntime(next);
    setToastIds(next.notices.filter(n=>!n.read).slice(0,3).map(n=>n.id));
    setLastCheck(data.checkedAt);setStale(!!data.stale);setError(false);
   }
  });
  queue.current=task;return task;
 },[]);
 const rulesKey=JSON.stringify(activeAlertItems(watches.items).map(item=>[watchKey(item),ruleSignature(item.priceAlert!)]).sort());
 useEffect(()=>{
  if(!watches.ready)return;
  let disposed=false,running=false,timer:ReturnType<typeof setTimeout>|undefined;
  const check=async()=>{
   if(disposed||running)return;clearTimeout(timer);running=true;setChecking(true);
   let lockedOut=false;
   try{
    if(!navigator.onLine)throw Error('Offline');
    lockedOut=!await withAlertCheckLock(navigator.locks,async()=>{
     const currentItems=activeAlertItems(items.current);
     const key=JSON.stringify(currentItems.map(item=>[watchKey(item),ruleSignature(item.priceAlert!)]).sort());
     await request(synced.current===key?{action:'check'}:{action:'sync',items:currentItems});
     synced.current=key;
    },()=>!disposed);
   }catch{if(!disposed)setError(true);}finally{running=false;if(!disposed){setChecking(false);timer=setTimeout(check,lockedOut?3000:ALERT_POLL_MS);}}
  };
  void check();const resume=()=>{if(document.visibilityState==='visible')void check();};
  window.addEventListener('focus',resume);window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
  return()=>{disposed=true;clearTimeout(timer);window.removeEventListener('focus',resume);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
 },[watches.ready,rulesKey,nonce,request]);
 const markRead=useCallback((id?:string)=>{
  setRuntime(previous=>({...previous,notices:previous.notices.map(n=>!id||n.id===id?{...n,read:true}:n)}));setToastIds(previous=>id?previous.filter(value=>value!==id):[]);
  void request({action:'read',id}).catch(()=>setError(true));
 },[request]);
 const dismiss=useCallback((id:string)=>markRead(id),[markRead]);
 const clear=useCallback(()=>{setRuntime(previous=>({...previous,notices:[]}));setToastIds([]);void request({action:'clear'}).catch(()=>setError(true));},[request]);
 const removeNotice=useCallback((id:string)=>{setRuntime(previous=>({...previous,notices:previous.notices.filter(n=>n.id!==id)}));setToastIds(previous=>previous.filter(value=>value!==id));void request({action:'delete',id}).catch(()=>setError(true));},[request]);
 const checkNow=useCallback(()=>setNonce(n=>n+1),[]);
 return {states:runtime.states,removeNotice,notices:runtime.notices,toasts:toastIds.flatMap(id=>{const notice=runtime.notices.find(n=>n.id===id&&!n.read);return notice?[notice]:[];}),unread:runtime.notices.filter(n=>!n.read).length,count:activeAlertItems(watches.items).length,checking,lastCheck,error,stale,storageError:watches.storageError,markRead,dismiss,clear,checkNow};
}
