'use client';
import {useEffect,useState} from 'react';
type Availability={market:string;ids:Set<number>};
const cache=new Map<string,{at:number;data:Availability}>(),pending=new Map<string,Promise<Availability>>();
export function parseAuctionAvailability(market:string,data:unknown):Availability{
 const value=data as {marketId?:unknown;itemIds?:unknown};
 if(value?.marketId!==market||!Array.isArray(value.itemIds)||value.itemIds.some(id=>!Number.isSafeInteger(id)||id<=0))throw Error('Invalid auction availability');
 return {market,ids:new Set(value.itemIds)};
}
async function read(market:string,force=false){
 const active=pending.get(market);if(active)return active;
 const saved=cache.get(market);if(!force&&saved&&Date.now()-saved.at<30000)return saved.data;
 const task=fetch(`/api/auctions/availability?market=${encodeURIComponent(market)}`,{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async response=>{if(!response.ok)throw Error();const data=parseAuctionAvailability(market,await response.json());cache.set(market,{at:Date.now(),data});while(cache.size>12)cache.delete(cache.keys().next().value!);return data;}).finally(()=>pending.delete(market));pending.set(market,task);return task;
}
export function useAuctionAvailability(market:string|undefined,enabled:boolean){
 const [value,setValue]=useState<Availability>();
 useEffect(()=>{if(!market||!enabled)return;let active=true;
 const load=(force=false)=>{void read(market,force).then(data=>{if(active)setValue(data);}).catch(()=>{if(active)setValue(undefined);});};
 load();const timer=setInterval(()=>load(true),30000);return()=>{active=false;clearInterval(timer);};
 },[market,enabled]);
 return {ready:enabled&&!!market&&value?.market===market,has:(id:number)=>enabled&&!!market&&value?.market===market&&value.ids.has(id)};
}
