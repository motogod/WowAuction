'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Listing,Snapshot} from '@/lib/model';
export function useWatchedMarkets(items:Listing[],enabled:boolean,refresh:number,getSnapshot:(market:string,force?:boolean)=>Promise<Snapshot>,current?:Snapshot){
 const key=[...new Set(items.flatMap(item=>item.watchMarket?[item.watchMarket.id]:[]))].sort().join(',');
 const [state,setState]=useState<{snapshots:Record<string,Snapshot>;loading:boolean;errors:string[]}>({snapshots:{},loading:false,errors:[]});
 const lastRefresh=useRef(refresh);
 useEffect(()=>{
  const force=lastRefresh.current!==refresh;lastRefresh.current=refresh;
  if(!enabled||!key)return;
  let active=true;const ids=key.split(',');
  setState(previous=>({...previous,loading:true,errors:[]}));
  // Reuse the page's market cache; never substitute the selected market for a saved market.
  Promise.allSettled(ids.map(id=>getSnapshot(id,force))).then(results=>{
   if(!active)return;
   setState(previous=>{const snapshots={...previous.snapshots},errors:string[]=[];results.forEach((result,index)=>{const id=ids[index];if(result.status==='fulfilled'&&result.value.marketId===id)snapshots[id]=result.value;else errors.push(id);});return {snapshots,loading:false,errors};});
  });
  return()=>{active=false;};
 },[key,enabled,refresh,getSnapshot]);
 const snapshots=useMemo(()=>current?.marketId?{...state.snapshots,[current.marketId]:current}:state.snapshots,[state.snapshots,current]);
 return {...state,snapshots};
}
