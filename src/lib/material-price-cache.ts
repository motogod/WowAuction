import type {Snapshot} from './model';

const ttl=5*60*1000;
const saved=new Map<string,{prices:Map<number,number>;at:number}>();
const pending=new Map<string,Promise<Map<number,number>>>();

export const materialPriceCache={
 peek(market:string){const entry=saved.get(market);return entry&&Date.now()-entry.at<ttl?entry.prices:undefined;},
 get(market:string){const cached=this.peek(market);if(cached)return Promise.resolve(cached);const active=pending.get(market);if(active)return active;
  const task=fetch(`/api/auctions?market=${encodeURIComponent(market)}&compact=2`).then(async response=>{if(!response.ok)throw Error('price fetch failed');return response.json() as Promise<Snapshot>;}).then(snapshot=>{const prices=lowestPrices(snapshot.listings);saved.set(market,{prices,at:Date.now()});return prices;}).finally(()=>pending.delete(market));pending.set(market,task);return task;
 }
};

export function lowestPrices(listings:Snapshot["listings"]){
 const prices=new Map<number,number>();for(const listing of listings){if(listing.unitPrice===null||!Number.isFinite(listing.unitPrice)||listing.unitPrice<=0)continue;prices.set(listing.itemId,Math.min(prices.get(listing.itemId)??Infinity,listing.unitPrice));}
 return prices;
}
