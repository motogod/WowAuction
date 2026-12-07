'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {cleanRecentSearch,parseRecentSearches,rememberRecentSearch,RECENT_SEARCHES_KEY,RECENT_SEARCHES_EVENT} from '@/lib/recent-searches';
export function useRecentSearches({query,enabled,ready,hasResults}:{query:string;enabled:boolean;ready:boolean;hasResults:boolean}){
 const [terms,setTerms]=useState<string[]>([]),latest=useRef<string[]>([]),volatile=useRef(false);
 useEffect(()=>{
  const read=()=>{try{latest.current=parseRecentSearches(localStorage.getItem(RECENT_SEARCHES_KEY));setTerms(latest.current);}catch{}};
  const storage=(event:StorageEvent)=>{if(event.key===RECENT_SEARCHES_KEY||event.key===null)read();};
  const local=(event:Event)=>{latest.current=(event as CustomEvent<string[]>).detail;setTerms(latest.current);};
  read();window.addEventListener('storage',storage);window.addEventListener(RECENT_SEARCHES_EVENT,local);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener(RECENT_SEARCHES_EVENT,local);};
 },[]);
 const update=useCallback((value:string|null)=>{
  let before=latest.current;try{if(!volatile.current)before=parseRecentSearches(localStorage.getItem(RECENT_SEARCHES_KEY));}catch{volatile.current=true;}
  const next=value===null?[]:rememberRecentSearch(before,value);
  latest.current=next;setTerms(next);
  try{localStorage.setItem(RECENT_SEARCHES_KEY,JSON.stringify({version:1,terms:next}));volatile.current=false;}catch{volatile.current=true;/* Keep this tab usable when browser storage is unavailable. */}
  window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT,{detail:next}));
 },[]);
 const remember=useCallback((value:string)=>{if(cleanRecentSearch(value))update(value);},[update]);
 const clear=useCallback(()=>update(null),[update]);
 useEffect(()=>{
  if(!enabled||!ready||!hasResults||!cleanRecentSearch(query))return;
  const timer=setTimeout(()=>remember(query),1200);return()=>clearTimeout(timer);
 },[query,enabled,ready,hasResults,remember]);
 return {terms,remember,clear};
}
