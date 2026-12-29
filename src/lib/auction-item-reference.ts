import reference from '../data/auction-item-reference.json';
import type {Listing} from './model';
import {hasChineseName} from './item-name';
const items=new Map(reference.items.map(item=>[item.id,item]));
/** Verified supplements for catalog gaps. Official metadata always takes precedence. */
export function supplementAuctionItem<T extends Pick<Listing,'itemId'|'name'|'english'|'icon'>>(item:T):T{
 const row=items.get(item.itemId);if(!row)return item;
 const english=item.english||row.english;
 return {...item,english,icon:item.icon||row.icon,name:hasChineseName(item.name)?item.name:english||`物品 #${item.itemId}`};
}
