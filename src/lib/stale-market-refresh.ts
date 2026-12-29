import type {Snapshot} from './model';
export const STALE_MARKET_AGE=2*60*60*1000;
export function isStaleMarket(snapshot:Pick<Snapshot,'mode'|'updatedAt'>|undefined,now=Date.now()){
 if(snapshot?.mode!=='live'||!snapshot.updatedAt)return false;
 const updated=Date.parse(snapshot.updatedAt);return Number.isFinite(updated)&&now-updated>STALE_MARKET_AGE;
}
/** User-triggered refreshes only; unchanged upstream timestamps must not cause a request loop. */
export class StaleMarketRefreshGate{
 private attempts=new Map<string,number>();
 constructor(private now=()=>Date.now(),private cooldown=60000){}
 request(snapshot:Snapshot|undefined,fetching=false){
  if(fetching||!snapshot?.marketId||!isStaleMarket(snapshot,this.now()))return false;
  const now=this.now(),last=this.attempts.get(snapshot.marketId);
  if(last!==undefined&&now-last<this.cooldown)return false;
  this.attempts.delete(snapshot.marketId);this.attempts.set(snapshot.marketId,now);
  while(this.attempts.size>12)this.attempts.delete(this.attempts.keys().next().value!);
  return true;
 }
}
