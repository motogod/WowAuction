import {supplementAuctionItem} from './auction-item-reference';
import type {Listing,Snapshot} from './model';
type Identity=Pick<Listing,'itemId'|'name'|'english'|'category'|'icon'|'nameSource'|'quality'|'classification'|'localized'>;
export type CompactSnapshot=Snapshot&{itemMetadata?:Record<string,Identity>};
/** Transmit each translated item identity once, not once per auction listing. */
export function compactSnapshot(snapshot:Snapshot,aggregate=false):CompactSnapshot{
 const itemMetadata:Record<string,Identity>={};
 const compact=(item:Listing):Listing=>{itemMetadata[item.itemId]??={itemId:item.itemId,name:item.name,english:item.english,category:item.category,icon:item.icon,nameSource:item.nameSource,quality:item.quality,classification:item.classification,localized:item.localized};
 const {name,english,category,icon,nameSource,quality,classification,localized,...listing}=item;return {id:listing.id,itemId:listing.itemId,quantity:listing.quantity,unitPrice:listing.unitPrice,bid:listing.bid,name:'',english:'',category:''};};
 let listings=snapshot.listings;
 if(aggregate){const tiers=new Map<string,Listing>();for(const listing of listings){const key=listing.unitPrice===null?`bid:${listing.id}`:`${listing.itemId}:${listing.unitPrice}`;const existing=tiers.get(key);if(existing)existing.quantity+=listing.quantity;else tiers.set(key,{...listing,id:listing.unitPrice===null?listing.id:`tier:${key}`});}listings=[...tiers.values()];}
 return {...snapshot,listings:listings.map(compact),catalog:snapshot.catalog?.map(compact),itemMetadata};
}
export function expandSnapshot(snapshot:CompactSnapshot):Snapshot{
 if(!snapshot.itemMetadata)return {...snapshot,listings:snapshot.listings.map(supplementAuctionItem),catalog:snapshot.catalog?.map(supplementAuctionItem)};
 const metadata=snapshot.itemMetadata,expand=(item:Listing)=>supplementAuctionItem({...item,...metadata[item.itemId]});
 const {itemMetadata,...data}=snapshot;return {...data,listings:data.listings.map(expand),catalog:data.catalog?.map(expand)};
}
