'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {AlertNotice} from '@/lib/in-app-alerts';
import {SYSTEM_NOTIFICATION_PREF,SYSTEM_NOTIFICATION_SEEN,parseNotificationSeen,unseenSystemNotices,systemNotificationPayload} from '@/lib/system-notifications';
import {useI18n} from '@/components/i18n-provider';
type Permission=NotificationPermission|'unsupported';
type Payload={title:string;body:string;url:string;id:string};
async function showSystemNotification(payload:Payload){
 if(Notification.permission!=='granted')throw Error('Permission denied');
 if('serviceWorker' in navigator){
  try{
   const registration=await navigator.serviceWorker.register('/notification-sw.js',{scope:'/',updateViaCache:'none'});
   let timer:ReturnType<typeof setTimeout>|undefined;
   try{
    const ready=await Promise.race([navigator.serviceWorker.ready,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Worker activation timed out')),8000);})]);
    if(ready.scope!==registration.scope)throw Error('Unexpected worker scope');
    await ready.showNotification(payload.title,{body:payload.body,icon:'/notification-icon.svg',tag:payload.id,data:{url:payload.url,id:payload.id}});return;
   }finally{clearTimeout(timer);}
  }catch{ /* Desktop fallback; mobile browsers may require a service worker. */ }
 }
 const notification=new Notification(payload.title,{body:payload.body,icon:'/notification-icon.svg',tag:payload.id});
 notification.onclick=()=>{notification.close();window.focus();window.location.assign(payload.url);};
}
export function useSystemNotifications(notices:AlertNotice[]){
 const {locale}=useI18n();
 const [permission,setPermission]=useState<Permission>('unsupported'),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const enabledRef=useRef(false),memorySeen=useRef<string[]>([]);
 useEffect(()=>{
  const refresh=()=>{
   setPermission(window.isSecureContext&&'Notification' in window?Notification.permission:'unsupported');
   try{enabledRef.current=localStorage.getItem(SYSTEM_NOTIFICATION_PREF)==='1';setEnabled(enabledRef.current);}catch{}
  };
  refresh();window.addEventListener('focus',refresh);window.addEventListener('storage',refresh);
  return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('storage',refresh);};
 },[]);
 const setPreference=(value:boolean)=>{enabledRef.current=value;setEnabled(value);try{localStorage.setItem(SYSTEM_NOTIFICATION_PREF,value?'1':'0');}catch{setError(true);}};
 const enable=async()=>{
  setBusy(true);setError(false);
  try{
   // Request directly inside the user's click; never ask permission on page load.
   const result=await Notification.requestPermission();setPermission(result);setPreference(result==='granted');
  }catch{setError(true);}finally{setBusy(false);}
 };
 const disable=()=>{setPreference(false);};
 const latest=useRef({notices,locale});latest.current={notices,locale};
 const deliver=useCallback(async()=>{
  if(!enabledRef.current||!('Notification' in window)||Notification.permission!=='granted')return;
  const work=async()=>{
   let seen=memorySeen.current;try{seen=parseNotificationSeen(localStorage.getItem(SYSTEM_NOTIFICATION_SEEN));}catch{}
   const candidates=unseenSystemNotices(latest.current.notices,seen);if(!candidates.length)return;
   // Visible pages already present the in-app toast; do not repeat it when switching away.
   const foreground=document.visibilityState==='visible'&&document.hasFocus();
   if(!foreground){
    for(const notice of candidates.slice(0,3))await showSystemNotification(systemNotificationPayload(notice,latest.current.locale));
   }
   seen=[...new Set([...seen,...candidates.map(n=>n.id)])].slice(-500);memorySeen.current=seen;
   try{localStorage.setItem(SYSTEM_NOTIFICATION_SEEN,JSON.stringify(seen));}catch{}
  };
  try{
   if(navigator.locks)await navigator.locks.request('wow-auction-system-notifications',work);
   else await work();
   setError(false);
  }catch{setError(true);}
 },[]);
 useEffect(()=>{void deliver();},[notices,permission,enabled,deliver]);
 return {permission,enabled,busy,error,enable,disable};
}
