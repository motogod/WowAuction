import type {LocalizedItem} from './locales';
import type {TopicItems} from './item-topics';
import type {CategoryNode,ItemClassification} from './item-categories';
import type {ItemQuality} from './item-quality';
import {MISSING_CHINESE_NAME} from './item-name';
export type Faction = 'alliance' | 'horde' | 'neutral';
export type ServerType = 'pvp'|'pve'|'hardcore'|'rp'|'rppvp'|'unknown';
export type Market = { id: string; label: string; faction: Faction; serverType?:ServerType };
export type PriceAlertRule={createdAt?:string;condition:'below'|'above';price:number;updatedAt:string};
export type Listing = { localized?:LocalizedItem; priceAlert?:PriceAlertRule; watchMarket?:Market; id: string; itemId: number; name: string; english: string; category: string; quantity: number; unitPrice: number | null; bid: number | null; timeLeft?: 'SHORT'|'MEDIUM'|'LONG'|'VERY_LONG'; auctionType?: 'commodity'|'item'; variantKey?:string; classification?:ItemClassification|null; quality?:ItemQuality|null; icon?: string; nameSource?: 'forever'|'classic1x'|'missing' };
export type Snapshot = { topicItems?:TopicItems; categoryStructure?:CategoryNode[]; mode: 'demo' | 'live'; marketId?: string; syncedAt?: string; updatedAt: string | null; markets: Market[]; listings: Listing[]; catalog?:Listing[]; averages24h?:Record<string,TradeAverage>; estimates?:Record<string,TradePeriod> };
export type RawAuction = { id: number; item: {id:number;context?:number;bonus_lists?:number[];modifiers?:{type:number;value:number}[]}; time_left?: Listing['timeLeft']; quantity: number; unit_price?: number; buyout?: number; bid?: number };
export function normalize(a: RawAuction): Listing {
  if (!Number.isSafeInteger(a.id) || !Number.isSafeInteger(a.item?.id) || a.item.id <= 0) throw new Error('Invalid auction identity');
  if (!Number.isSafeInteger(a.quantity) || a.quantity <= 0) throw new Error('Invalid auction quantity');
  const price = a.unit_price ?? (a.buyout === undefined ? null : a.buyout / a.quantity);
  if (price !== null && (!Number.isFinite(price) || price < 0)) throw new Error('Invalid auction price');
  return {id:String(a.id), itemId:a.item.id, name:MISSING_CHINESE_NAME, english:'', category:'未分類', quantity:a.quantity, unitPrice:price, bid:a.bid ?? null,timeLeft:a.time_left,auctionType:a.unit_price!==undefined?'commodity':'item',variantKey:JSON.stringify([a.item.id,a.item.context??0,[...(a.item.bonus_lists??[])].sort((a,b)=>a-b),[...(a.item.modifiers??[])].sort((a,b)=>a.type-b.type||a.value-b.value)])};
}
export function money(value: number) { const copper = Math.ceil(value); return `${Math.floor(copper / 10000).toLocaleString()} 金 ${Math.floor(copper % 10000 / 100)} 銀 ${copper % 100} 銅`; }

export type TradePeriod={marketId:string;itemId:number;auctionType:'commodity'|'item';windowStart:string;windowEnd:string;quantity:number;value:number;avgUnitPrice:number;minUnitPrice:number;maxUnitPrice:number;quantityDecreaseUnits:number;algorithm:string};

export type TradeAverage=Pick<TradePeriod,'avgUnitPrice'|'quantity'|'value'|'windowStart'|'windowEnd'>&{activeHours?:number};
