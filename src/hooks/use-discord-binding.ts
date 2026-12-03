'use client';
import {useCallback,useEffect,useState} from 'react';
import {useI18n} from '@/components/i18n-provider';
export function useDiscordBinding(){
 const {locale}=useI18n();
 const [status,setStatus]=useState<{configured:boolean;binding:null|{name:string;enabled:boolean;error:string|null}}|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[result,setResult]=useState<string|null>(null);
 const load=useCallback(async()=>{try{const response=await fetch('/api/discord',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();setStatus(await response.json());setError(false);}catch{setError(true);}},[]);
 useEffect(()=>{void load();const resume=()=>{void load();};window.addEventListener('focus',resume);const params=new URLSearchParams(location.search),outcome=params.get('discord');if(outcome){setResult(outcome);params.delete('discord');history.replaceState(null,'',`${location.pathname}${params.size?`?${params}`:''}${location.hash}`);}return()=>window.removeEventListener('focus',resume);},[load]);
 const connect=async()=>{
  if(busy)return;setBusy(true);setError(false);
  try{const response=await fetch('/api/discord/connect',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({locale,returnPath:location.pathname+location.search}),signal:AbortSignal.timeout(15000)});const data=await response.json();if(!response.ok||typeof data.url!=='string'||new URL(data.url).origin!=='https://discord.com')throw Error();location.assign(data.url);}catch{setError(true);setBusy(false);}
 };
 const disconnect=async()=>{if(busy)return;setBusy(true);setError(false);try{const response=await fetch('/api/discord',{method:'DELETE',credentials:'same-origin',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();setStatus(previous=>previous?{...previous,binding:null}:previous);setResult('disconnected');}catch{setError(true);}finally{setBusy(false);}};
 return {status,busy,error,result,dismissResult:()=>setResult(null),connect,disconnect,reload:load};
}
export function discordResultText(result:string){
 return ({connected:'Discord 綁定成功，已傳送確認私訊',disconnected:'已解除此瀏覽器的 Discord 綁定',cancelled:'已取消 Discord 授權',dm_blocked:'Discord 無法傳送私訊，請允許通知伺服器的私訊後重新綁定',invalid_state:'Discord 授權已過期，請重新綁定'} as Record<string,string>)[result]??'Discord 綁定失敗，請稍後重試或確認系統設定';
}
