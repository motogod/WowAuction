import {MarketSnapshotCache} from './market-cache';
import {expandSnapshot} from './snapshot-wire';

// Share both expanded snapshots and pending requests across client-side route changes.
// Only browser effects and navigation handlers initiate requests.
export const browserMarketData=new MarketSnapshotCache(async(key,force)=>{
 const response=await fetch(`/api/auctions?market=${encodeURIComponent(key)}&v=topics-v2&compact=2`,{
  cache:force?'reload':'default',signal:AbortSignal.timeout(30000),
 });
 if(!response.ok)throw Error('暫時無法取得行情，請稍後重試。');
 return expandSnapshot(await response.json());
});
