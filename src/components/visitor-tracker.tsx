'use client';
import {useEffect} from 'react';

const endpoint='/api/daily-visitors';
let pending:Promise<void>|undefined;
export async function readToday(){
 await pending;
 const response=await fetch(endpoint,{cache:'no-store'});
 if(!response.ok)throw Error('Count unavailable');
 return (await response.json()).count as number;
}
export function VisitorTracker(){
 useEffect(()=>{
  if(navigator.webdriver)return;
  let nextAttempt=0;
  const record=(event:Event)=>{
   const now=Date.now();
   if(!event.isTrusted||document.visibilityState!=='visible'||pending||now<nextAttempt)return;
   const day=86400000,offset=8*3600000;
   const midnight=(Math.floor((now+offset)/day)+1)*day-offset;
   nextAttempt=now+30000;
   try{
    const key='wow-visitor-id';
    const id=localStorage.getItem(key)||crypto.randomUUID();
    localStorage.setItem(key,id);
    pending=fetch(endpoint,{method:'POST',headers:{'x-visitor-id':id},keepalive:true})
     .then(response=>{if(response.ok)nextAttempt=midnight;})
     .catch(()=>{}).finally(()=>{pending=undefined;});
   }catch{/* Storage disabled. */}
  };
  const events=['pointerdown','keydown','wheel','touchstart'];
  events.forEach(name=>window.addEventListener(name,record,{passive:true,capture:true}));
  return ()=>events.forEach(name=>window.removeEventListener(name,record,true));
 },[]);
 return null;
}
