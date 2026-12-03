'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Listing,Market,PriceAlertRule} from '@/lib/model';
import {WATCHLIST_KEY,WATCHLIST_EVENT,parseWatchlist,toggleWatched,bindLegacyWatches,saveWatchAlert,cancelWatchAlert,removeWatched} from '@/lib/watchlist';
export function useWatchlist(){
 const [items,setItems]=useState<Listing[]>([]),[ready,setReady]=useState(false),[storageError,setStorageError]=useState(false);
 const latest=useRef<Listing[]>([]),volatile=useRef(false);
 useEffect(()=>{
 try{latest.current=parseWatchlist(localStorage.getItem(WATCHLIST_KEY));setItems(latest.current);}catch{volatile.current=true;setStorageError(true);}setReady(true);
 const sync=(event:StorageEvent)=>{if(event.key!==WATCHLIST_KEY&&event.key!==null)return;latest.current=parseWatchlist(event.newValue);setItems(latest.current);};
 const localSync=(event:Event)=>{const detail=(event as CustomEvent<{items:Listing[];storageError:boolean}>).detail;latest.current=detail.items;volatile.current=detail.storageError;setItems(detail.items);setStorageError(detail.storageError);};
 window.addEventListener('storage',sync);window.addEventListener(WATCHLIST_EVENT,localSync);return()=>{window.removeEventListener('storage',sync);window.removeEventListener(WATCHLIST_EVENT,localSync);};
 },[]);
 const mutate=useCallback((update:(items:Listing[])=>Listing[])=>{
 let before=latest.current;try{if(!volatile.current)before=parseWatchlist(localStorage.getItem(WATCHLIST_KEY));}catch{volatile.current=true;}
 const next=update(before);if(next===before)return;latest.current=next;setItems(next);
 try{localStorage.setItem(WATCHLIST_KEY,JSON.stringify({version:2,items:next}));volatile.current=false;setStorageError(false);}catch{volatile.current=true;setStorageError(true);}
 window.dispatchEvent(new CustomEvent(WATCHLIST_EVENT,{detail:{items:next,storageError:volatile.current}}));
 },[]);
 const toggle=useCallback((item:Listing,market?:Market)=>mutate(before=>toggleWatched(before,item,market)),[mutate]);
 const bindLegacy=useCallback((market:Market)=>mutate(before=>bindLegacyWatches(before,market)),[mutate]);
 const saveAlert=useCallback((item:Listing,market:Market,rule:PriceAlertRule,rearm=false)=>mutate(before=>saveWatchAlert(before,item,market,rule,rearm)),[mutate]);
 const cancelAlert=useCallback((item:Listing)=>mutate(before=>cancelWatchAlert(before,item)),[mutate]);
 const remove=useCallback((item:Listing,confirmed=false)=>mutate(before=>removeWatched(before,item,confirmed)),[mutate]);
 return {items,ready,storageError,toggle,bindLegacy,saveAlert,cancelAlert,remove};
}
