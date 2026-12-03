import type {AlertNotice} from './in-app-alerts';
import {auctionLink} from './auction-link';
import {itemDisplayName,intlLocales,type Locale} from './locales';
import {translate} from './translations';
export const SYSTEM_NOTIFICATION_PREF='wow-auction-system-notifications-v1';
export const SYSTEM_NOTIFICATION_SEEN='wow-auction-system-notifications-seen-v1';
export function parseNotificationSeen(raw:string|null):string[]{
 try{const values=JSON.parse(raw??'[]');return Array.isArray(values)?values.filter(v=>typeof v==='string'&&v.length<=500).slice(-500):[];}catch{return [];}
}
export function unseenSystemNotices(notices:AlertNotice[],seen:string[]){const ids=new Set(seen);return notices.filter(n=>!n.demo&&!n.read&&!ids.has(n.id));}
export function systemNotificationPayload(notice:AlertNotice,locale:Locale){
 const t=(value:string)=>translate(value,locale);
 const price=(value:number)=>{
  const copper=Math.ceil(value),units=[Math.floor(copper/10000),Math.floor(copper%10000/100),copper%100];
  const labels=locale==='zh-TW'?['金','銀','銅']:locale==='ko'?['골드','실버','코퍼']:['g','s','c'];
  return units.flatMap((v,i)=>v?[`${v.toLocaleString(intlLocales[locale])} ${labels[i]}`]:[]).join(' ')||`0 ${labels[2]}`;
 };
 const name=itemDisplayName(notice.item,locale);
 return {title:`${t(notice.demo?'通知預覽（示範）':'到價提醒已達成')} · ${name}`,body:`${t(notice.market.label)}\n${t('現價')} ${price(notice.price)} ${t(notice.rule.condition==='below'?'低於':'高於')} ${t('提醒價')} ${price(notice.rule.price)}\n${t(notice.rule.condition==='below'?'已低於提醒價':'已高於提醒價')}`,url:`${auctionLink(notice.market.id,name)}&alert=1`,id:notice.id};
}
