import type {Snapshot} from './model';
export type PriceField='price'|'average'|'last';
export type PriceChanges=Record<string,Partial<Record<PriceField,'up'|'down'>>>;
export type RefreshFeedback={sequence:number;marketId?:string;changes:PriceChanges};
function prices(snapshot:Snapshot){
 const result=new Map<number,Partial<Record<PriceField,number>>>();
 const put=(id:number,field:PriceField,value:number)=>{if(!Number.isFinite(value)||value<0)return;const entry=result.get(id)??{};entry[field]=Math.ceil(value);result.set(id,entry);};
 for(const listing of snapshot.listings)if(listing.unitPrice!==null){const old=result.get(listing.itemId)?.price;if(old===undefined||Math.ceil(listing.unitPrice)<old)put(listing.itemId,'price',listing.unitPrice);}
 for(const [id,period] of Object.entries(snapshot.averages24h??{}))put(Number(id),'average',period.avgUnitPrice);
 for(const [id,period] of Object.entries(snapshot.estimates??{}))put(Number(id),'last',period.avgUnitPrice);
 return result;
}
/** Compare displayed copper amounts only within the same market; missing values aren't price moves. */
export function changedPrices(previous:Snapshot|undefined,next:Snapshot):PriceChanges{
 if(!previous||!previous.marketId||previous.marketId!==next.marketId)return {};
 const before=prices(previous),changes:PriceChanges={};
 for(const [id,values] of prices(next))for(const field of ['price','average','last'] as const){
  const old=before.get(id)?.[field],value=values[field];
  if(old===undefined||value===undefined||old===value)continue;
  (changes[id]??={})[field]=value>old?'up':'down';
 }
 return changes;
}
