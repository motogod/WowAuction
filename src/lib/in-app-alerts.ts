import type {Listing,Market,PriceAlertRule} from './model';
import {parsePriceAlert,parseWatchlist,watchKey,watchMetadata} from './watchlist';
export const ALERT_RUNTIME_KEY='wow-auction-alert-runtime-v1';
export const ALERT_RUNTIME_EVENT='wow-auction-alert-runtime-changed';
export const ALERT_NOTICE_LIMIT=3;
export const ALERT_POLL_MS=60000;
export const ALERT_MAX_AGE_MS=2*60*60*1000;
export type AlertQuote={marketId:string;itemId:number;price:number|null;quantity:number;sourceUpdatedAt:string|null;capturedAt:string|null};
export type AlertLatch={notifiedAt?:string;signature:string;matched:boolean;observedAt:string};
export type AlertNotice={demo?:boolean;id:string;item:Listing;market:Market;price:number;rule:PriceAlertRule;createdAt:string;sourceUpdatedAt:string;read:boolean};
export type AlertRuntime={version:1;states:Record<string,AlertLatch>;notices:AlertNotice[]};
export const emptyAlertRuntime=():AlertRuntime=>({version:1,states:{},notices:[]});
export function ruleSignature(rule:PriceAlertRule){return `${rule.condition}:${rule.price}:${rule.updatedAt}`;}
export function alertWasNotified(states:AlertRuntime['states'],key:string,rule:PriceAlertRule|undefined){
 const state=states[key];return !!rule&&state?.signature===ruleSignature(rule)&&!!state.notifiedAt;
}
export function activeAlertItems(items:Listing[]){return items.filter(item=>item.watchMarket&&item.priceAlert);}
export function conditionMatches(price:number,rule:PriceAlertRule){return Number.isFinite(price)&&price>=0&&(rule.condition==='below'?price<rule.price:price>rule.price);}
export function evaluateAlerts(items:Listing[],quotes:AlertQuote[],previous:AlertRuntime,now=Date.now()):{runtime:AlertRuntime;added:AlertNotice[]}{
 const states:AlertRuntime['states']={},added:AlertNotice[]=[],lookup=new Map(quotes.map(q=>[`${q.marketId}:${q.itemId}`,q]));
 for(const item of activeAlertItems(items)){
  const key=watchKey(item),rule=item.priceAlert!,signature=ruleSignature(rule),quote=lookup.get(key);
  const old=previous.states[key]?.signature===signature?previous.states[key]:undefined;
  if(old)states[key]=old;
  if(!quote||quote.price===null||!Number.isFinite(quote.price)||quote.price<0||!Number.isFinite(quote.quantity)||quote.quantity<=0)continue;
  const sourceAt=Date.parse(quote.sourceUpdatedAt??''),capturedAt=Date.parse(quote.capturedAt??'');
  // Fresh collection does not make an old upstream snapshot current. Invalid/missing data cannot re-arm an alert.
  if(!Number.isFinite(sourceAt)||now-sourceAt>ALERT_MAX_AGE_MS||sourceAt>now+5*60000||!Number.isFinite(capturedAt))continue;
  if(old&&capturedAt<Date.parse(old.observedAt))continue;
  const price=Math.ceil(quote.price),matched=conditionMatches(price,rule);
  states[key]={signature,matched,observedAt:quote.capturedAt!,...(old?.notifiedAt?{notifiedAt:old.notifiedAt}:matched?{notifiedAt:new Date(now).toISOString()}:{})};
  if(matched&&!old?.matched){
   const id=`${key}:${signature}:${quote.capturedAt}`;
   if(!previous.notices.some(notice=>notice.id===id))added.push({id,item:watchMetadata(item),market:item.watchMarket!,price,rule:{...rule},createdAt:new Date(now).toISOString(),sourceUpdatedAt:quote.sourceUpdatedAt!,read:false});
  }
 }
 return {runtime:{version:1,states,notices:[...added.reverse(),...previous.notices].slice(0,ALERT_NOTICE_LIMIT)},added};
}
export function parseAlertRuntime(raw:string|null):AlertRuntime{
 try{
  const data=JSON.parse(raw??'null');if(data?.version!==1||!data.states||typeof data.states!=='object'||!Array.isArray(data.notices))return emptyAlertRuntime();
  const states:AlertRuntime['states']={};
  for(const [key,value] of Object.entries(data.states) as [string,any][]){if(/^(tw|us|eu|kr)-house-\d+:\d+$/.test(key)&&typeof value?.signature==='string'&&value.signature.length<150&&typeof value.matched==='boolean'&&Number.isFinite(Date.parse(value.observedAt)))states[key]={signature:value.signature,matched:value.matched,observedAt:value.observedAt,...(typeof value.notifiedAt==='string'&&Number.isFinite(Date.parse(value.notifiedAt))?{notifiedAt:value.notifiedAt}:value.matched?{notifiedAt:value.observedAt}:{})};}
  const notices:AlertNotice[]=[];
  for(const n of data.notices.slice(0,ALERT_NOTICE_LIMIT)){
   const item=parseWatchlist(JSON.stringify({version:2,items:[{...n?.item,watchMarket:n?.market}]}))[0],rule=parsePriceAlert(n?.rule);
   if(!item?.watchMarket||!rule||typeof n.id!=='string'||n.id.length>500||!Number.isSafeInteger(n.price)||n.price<0||!Number.isFinite(Date.parse(n.createdAt))||!Number.isFinite(Date.parse(n.sourceUpdatedAt)))continue;
   notices.push({id:n.id,item,market:item.watchMarket,price:n.price,rule,createdAt:n.createdAt,sourceUpdatedAt:n.sourceUpdatedAt,read:n.read===true,...(n.demo===true?{demo:true}:{})});
  }
  return {version:1,states,notices};
 }catch{return emptyAlertRuntime();}
}
export type AlertTarget={marketId:string;itemId:number};
export function parseAlertTargets(body:unknown):AlertTarget[]|null{
 if(!body||typeof body!=='object'||!Array.isArray((body as any).targets))return null;
 const values=(body as any).targets;if(!values.length||values.length>200)return null;
 const targets=new Map<string,AlertTarget>();
 for(const value of values){if(!/^(tw|us|eu|kr)-house-\d+$/.test(value?.marketId)||!Number.isSafeInteger(value?.itemId)||value.itemId<=0)return null;targets.set(`${value.marketId}:${value.itemId}`,{marketId:value.marketId,itemId:value.itemId});}
 return [...targets.values()];
}
