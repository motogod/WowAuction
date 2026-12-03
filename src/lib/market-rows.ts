import type {Listing} from './model';
import type {MarketRow} from './market-sort';
export function marketRows(listings:Listing[],catalog:Listing[],all:boolean):MarketRow[]{
 const groups=new Map<number,MarketRow>();
 for(const l of listings){let row=groups.get(l.itemId);if(!row){row={item:l,list:[],quantity:0,min:Infinity};groups.set(l.itemId,row);}row.list.push(l);row.quantity+=l.quantity;if(l.unitPrice!==null)row.min=Math.min(row.min,l.unitPrice);}
 if(all)for(const item of catalog)if(!groups.has(item.itemId))groups.set(item.itemId,{item,list:[],quantity:0,min:Infinity});
 return [...groups.values()];
}
