import type {Listing,TradePeriod} from './model';
import type {StoredSnapshot} from './storage';
export const ALGORITHM='cheap-disappearance-v1';
export const MAX_GAP_HOURS=3;
const HOUR=3600000;
const minLeft={SHORT:0,MEDIUM:.5,LONG:2,VERY_LONG:12};
export type InferredTrade={auctionId:string;itemId:number;auctionType:'item'|'commodity';variantKey:string;quantity:number;unitPrice:number;windowStart:string;windowEnd:string;evidence:'quantity_decrease'|'cheap_disappearance'|'below_partial_price';algorithm:string};
export type InferenceResult={trades:InferredTrade[];periods:TradePeriod[];skipped:string[]};
const key=(l:Listing)=>`${l.auctionType}:${l.variantKey??l.itemId}`;
function median(list:Listing[]):number|null{
 const sorted=list.filter(l=>l.unitPrice!==null&&l.unitPrice>0).sort((a,b)=>a.unitPrice!-b.unitPrice!);
 const target=sorted.reduce((s,l)=>s+l.quantity,0)/2;let n=0;
 for(const l of sorted){n+=l.quantity;if(n>=target)return l.unitPrice;}
 return null;
}
export function inferTrades(previous:StoredSnapshot,current:StoredSnapshot):InferenceResult{
 if(previous.market.id!==current.market.id)throw Error('Cannot compare different markets');
 const trades:InferredTrade[]=[],skipped:string[]=[];
 for(const type of ['item','commodity'] as const){
 const start=previous.sourceTimes?.[type],end=current.sourceTimes?.[type];
 const gap=start&&end?(Date.parse(end)-Date.parse(start))/HOUR:NaN;
 if(!Number.isFinite(gap)||gap<=0||gap>MAX_GAP_HOURS){skipped.push(`${type}: missing, unchanged, reversed or excessive source interval`);continue;}
 const old=previous.listings.filter(l=>l.auctionType===type);
 // Legacy snapshots lack expiry and feed identity. Never manufacture historical trades from them.
 if(old.some(l=>!l.timeLeft||!Object.hasOwn(minLeft,l.timeLeft))){skipped.push(`${type}: previous snapshot lacks expiry data`);continue;}
 const currentFeed=current.listings.filter(l=>l.auctionType===type);
 if(old.length&&!currentFeed.length){skipped.push(`${type}: empty response; disappearance inference suppressed`);continue;}
 const now=new Map(currentFeed.map(l=>[l.id,l]));
 const groups=new Map<string,Listing[]>();for(const l of old){const k=key(l);const g=groups.get(k);if(g)g.push(l);else groups.set(k,[l]);}
 for(const [variant,list] of groups){
 const vanished:Listing[]=[];let survivorMin=Infinity,partialMax=-Infinity;
 const add=(l:Listing,quantity:number,evidence:InferredTrade['evidence'])=>trades.push({auctionId:l.id,itemId:l.itemId,auctionType:type,variantKey:variant,quantity,unitPrice:l.unitPrice!,windowStart:start!,windowEnd:end!,evidence,algorithm:ALGORITHM});
 for(const l of list){
 const c=now.get(l.id);if(!c){vanished.push(l);continue;}
 if(key(c)!==variant||c.unitPrice!==l.unitPrice)continue;
 if(l.unitPrice!==null&&l.unitPrice>0){survivorMin=Math.min(survivorMin,l.unitPrice);if(type==='commodity'&&c.quantity<l.quantity){add(l,l.quantity-c.quantity,'quantity_decrease');partialMax=Math.max(partialMax,l.unitPrice);}}
 }
 const ref=median(list);
 for(const l of vanished){
 if(l.unitPrice===null||l.unitPrice<=0||!l.timeLeft||!Object.hasOwn(minLeft,l.timeLeft))continue;
 // Even cheap orders are excluded when their time-left band allows expiry.
 if(minLeft[l.timeLeft]<=gap)continue;
 if(ref!==null&&l.unitPrice>ref*3)continue;
 if(type==='commodity'&&l.unitPrice<=partialMax)add(l,l.quantity,'below_partial_price');
 else if(l.unitPrice<=survivorMin)add(l,l.quantity,'cheap_disappearance');
 }
 }
 }
 const groups=new Map<string,TradePeriod>();
 for(const t of trades){const k=`${t.itemId}:${t.auctionType}`;let p=groups.get(k);if(!p){p={marketId:current.market.id,itemId:t.itemId,auctionType:t.auctionType,windowStart:t.windowStart,windowEnd:t.windowEnd,quantity:0,value:0,avgUnitPrice:0,minUnitPrice:t.unitPrice,maxUnitPrice:t.unitPrice,quantityDecreaseUnits:0,algorithm:ALGORITHM};groups.set(k,p);}p.quantity+=t.quantity;p.value+=t.quantity*t.unitPrice;p.minUnitPrice=Math.min(p.minUnitPrice,t.unitPrice);p.maxUnitPrice=Math.max(p.maxUnitPrice,t.unitPrice);if(t.evidence==='quantity_decrease')p.quantityDecreaseUnits+=t.quantity;}
 for(const p of groups.values())p.avgUnitPrice=p.value/p.quantity;
 return {trades,periods:[...groups.values()],skipped};
}
