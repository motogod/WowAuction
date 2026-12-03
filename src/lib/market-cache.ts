import type {Snapshot} from './model';
export const MARKET_CACHE_TTL=5*60*1000;
type Entry={data:Snapshot;fetchedAt:number};
/** Per-browser-page cache. In-flight requests survive navigation so revisits can reuse them. */
export class MarketSnapshotCache {
 private entries=new Map<string,Entry>();
 private pending=new Map<string,Promise<Snapshot>>();
 constructor(private loader:(market:string,force:boolean)=>Promise<Snapshot>,private now=()=>Date.now(),private ttl=MARKET_CACHE_TTL){}
 peek(market:string):Snapshot|undefined{return this.entries.get(market)?.data;}
 fresh(market:string):boolean{const entry=this.entries.get(market);return Boolean(entry&&this.now()-entry.fetchedAt<this.ttl);}
 get(market:string,force=false):Promise<Snapshot>{
 if(!force&&this.fresh(market))return Promise.resolve(this.peek(market)!);
 const existing=this.pending.get(market);if(existing)return existing;
 const promise=Promise.resolve().then(()=>this.loader(market,force)).then(data=>{
 const entry={data,fetchedAt:this.now()};
 this.entries.delete(market);this.entries.set(market,entry);
 if(data.marketId&&data.marketId!==market){this.entries.delete(data.marketId);this.entries.set(data.marketId,entry);}
 while(this.entries.size>12)this.entries.delete(this.entries.keys().next().value!);
 return data;
 }).finally(()=>{this.pending.delete(market);});
 this.pending.set(market,promise);return promise;
 }
}
