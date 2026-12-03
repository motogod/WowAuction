'use client';
import {useEffect,useState} from 'react';
import {normalizeSearch} from '@/lib/popular-search';
import type {FilterQuality} from '@/lib/quality-filter';
export function usePopularSearches({query,enabled,ready,hasResults,marketId,scope,qualities}:{query:string;enabled:boolean;ready:boolean;hasResults:boolean;marketId?:string;scope:'active'|'all';qualities:FilterQuality[]}){
 const [terms,setTerms]=useState<string[]>([]);
 useEffect(()=>{let active=true;fetch('/api/popular-searches').then(r=>r.ok?r.json():{terms:[]}).then(data=>{if(active)setTerms(data.terms);}).catch(()=>{});return()=>{active=false;};},[]);
 const qualityKey=qualities.join(',');
 useEffect(()=>{
 const term=normalizeSearch(query);if(!enabled||!ready||!hasResults||!term||!marketId)return;
 const timer=setTimeout(async()=>{
 try{
 let browserId=localStorage.getItem('wow-auction-search-browser');if(!browserId||!/^[0-9a-f-]{36}$/i.test(browserId)){browserId=crypto.randomUUID();localStorage.setItem('wow-auction-search-browser',browserId);}
 const response=await fetch('/api/popular-searches',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({term,browserId,marketId,scope,qualities:qualityKey?qualityKey.split(','):[]})});
 if(response.ok&&(await response.json()).recorded){const r=await fetch('/api/popular-searches',{cache:'no-store'});if(r.ok)setTerms((await r.json()).terms);}
 }catch{/* Search results remain usable if analytics is unavailable. */}
 },1200);
 return()=>clearTimeout(timer);
 },[query,enabled,ready,hasResults,marketId,scope,qualityKey]);
 return terms;
}
