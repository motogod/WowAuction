import type {Listing,TradeAverage} from './model';
import {marketRows} from './market-rows';
export function popularTrades(listings:Listing[],catalog:Listing[],averages:Record<string,TradeAverage>){
 return marketRows(listings,catalog,true).filter(row=>(averages[row.item.itemId]?.quantity??0)>0)
 .sort((a,b)=>averages[b.item.itemId].quantity-averages[a.item.itemId].quantity||a.item.itemId-b.item.itemId).slice(0,5);
}
