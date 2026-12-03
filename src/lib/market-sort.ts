import type {Listing,TradePeriod,TradeAverage,Snapshot} from './model';
export type SortKey='price'|'estimate'|'lastTrade'|'quantity'|'listings';
export type MarketSort={key:SortKey;direction:'asc'|'desc'};
export type MarketRow={item:Listing;list:Listing[];quantity:number;min:number;source?:Snapshot;scoped?:boolean};
export function nextMarketSort(current:MarketSort|null,key:SortKey):MarketSort{
 return {key,direction:current?.key===key&&current.direction==='desc'?'asc':'desc'};
}
export function compareMarketRows(a:MarketRow,b:MarketRow,sort:MarketSort|null,estimates?:Record<string,TradePeriod>,averages:Record<string,TradeAverage>|undefined=estimates):number{
 const tie=()=>a.item.name.localeCompare(b.item.name,'zh-TW')||a.item.itemId-b.item.itemId;
 if(!sort)return tie();
 const value=(r:MarketRow):number|undefined=>sort.key==='price'?r.min:sort.key==='estimate'?(r.scoped?r.source?.averages24h:averages)?.[r.item.itemId]?.avgUnitPrice:sort.key==='lastTrade'?Date.parse((r.scoped?r.source?.estimates:estimates)?.[r.item.itemId]?.windowEnd??''):sort.key==='quantity'?r.quantity:r.list.length;
 const av=value(a),bv=value(b);
 const aMissing=av==null||!Number.isFinite(av),bMissing=bv==null||!Number.isFinite(bv);
 // Bid-only or not-yet-inferred prices stay last in both directions; they are not zero-price items.
 if(aMissing||bMissing)return aMissing===bMissing?tie():aMissing?1:-1;
 return (sort.direction==='asc'?av!-bv!:bv!-av!)||tie();
}
