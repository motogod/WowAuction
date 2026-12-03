'use client';
import {expandSnapshot} from '@/lib/snapshot-wire';
import {useCallback,useEffect,useRef,useState} from 'react';
import {changedPrices,type RefreshFeedback} from '@/lib/refresh-feedback';
import {MarketSnapshotCache} from '@/lib/market-cache';
import type {Market,Snapshot} from '@/lib/model';
export function useMarketData(market:string,enabled:boolean,refresh:number){
 const [cache]=useState(()=>new MarketSnapshotCache(async(key,force)=>{
 const response=await fetch(`/api/auctions?market=${encodeURIComponent(key)}&v=topics-v2&compact=2`,{cache:force?'reload':'default',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('暫時無法取得行情，請稍後重試。');
 return expandSnapshot(await response.json());
 }));
 const [markets,setMarkets]=useState<Market[]>([]);
 const [state,setState]=useState<{key:string;data?:Snapshot;fetching:boolean;error:string}>({key:market,fetching:false,error:''});
 const [refreshFeedback,setRefreshFeedback]=useState<RefreshFeedback>({sequence:0,changes:{}});
 const lastRefresh=useRef(refresh);
 useEffect(()=>{
 if(!enabled)return;
 let active=true;
 const force=lastRefresh.current!==refresh;lastRefresh.current=refresh;
 const cached=cache.peek(market);
 setState({key:market,data:cached,fetching:force||!cache.fresh(market),error:''});
 cache.get(market,force).then(data=>{
 if(!active)return;
 setMarkets(data.markets);setState({key:market,data,fetching:false,error:''});
 if(force)setRefreshFeedback(previous=>({sequence:previous.sequence+1,marketId:data.marketId,changes:changedPrices(cached,data)}));
 }).catch(error=>{
 if(active)setState({key:market,data:cache.peek(market),fetching:false,error:error instanceof Error&&['TimeoutError','AbortError'].includes(error.name)?'行情讀取超過 30 秒，請按重新嘗試。':error instanceof Error?error.message:'讀取失敗'});
 });
 // Do not cancel a shared request: it still warms the cache. Ignore its obsolete UI result.
 return()=>{active=false;};
 },[market,enabled,refresh,cache]);
 const data=cache.peek(market)??(state.key===market?state.data:undefined);
 const error=state.key===market?state.error:'';
 const loading=!data&&!error;
 const fetching=state.key===market?state.fetching:enabled&&!cache.fresh(market);
 const getSnapshot=useCallback((key:string,force=false)=>cache.get(key,force),[cache]);
 return {data,markets,loading,fetching,error,refreshFeedback,getSnapshot};
}
