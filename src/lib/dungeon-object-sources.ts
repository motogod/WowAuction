import reference from '../data/dungeon-source-reference.json';
import type {Locale} from './locales';
/** Existing catalog objects require exact names and item references; generic chests stay unmapped. */
export function dungeonObjectSource(row:{t?:string;n?:string;inst?:number},locale:Locale,itemId?:number){
 if(row.t!=='object')return null;
 if(row.n!=='Gordok Tribute'){
  const matches=reference.objects.filter(group=>group.english===row.n&&itemId!==undefined&&group.items.includes(itemId)&&(row.inst===undefined||row.inst===group.instanceId));
  if(matches.length!==1)return null;
  const group=matches[0];
  return {instanceId:group.instanceId,key:`object:${group.instanceId}:${group.english}`,english:group.english,name:locale==='zh-TW'?group.zhTW:group.english,reference:reference.source};
 }
 if(row.inst!==undefined&&row.inst!==429)return null;
 return {instanceId:429,key:'object:gordok-tribute',english:'Gordok Tribute',name:locale==='zh-TW'?'戈多克貢品':'Gordok Tribute'};
}
