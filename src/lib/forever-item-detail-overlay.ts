import {loadGrowthCatalog,type GrowthCatalog} from './growth-catalog';
import {growthStats} from './growth';
import type {ItemDetail} from './item-detail';
import type {Locale} from './locales';

const localizedSpellEffects:Record<number,Partial<Record<Locale,string>>>= {
 1308917:{'zh-TW':'移除目標友方的一個繳械效果。',ko:'대상 아군의 무장 해제 효과 하나를 제거합니다.'},
 15600:{'zh-TW':'近戰命中時有 1% 機率額外攻擊一次。攻擊矮人時，觸發機率提高為三倍。',ko:'근접 공격 적중 시 1% 확률로 추가 공격을 한 번 합니다. 드워프를 공격할 때 발동 확률이 세 배로 증가합니다.'},
};
const localizedStatLabels:Record<number,Partial<Record<Locale,string>>>= {
 31:{ko:'적중도'},38:{ko:'전투력'},55:{ko:'자연 저항력'},
};
function effectText(id:number,english:string,locale:Locale){
 if(locale==='en')return english;
 return localizedSpellEffects[id]?.[locale]??(locale==='zh-TW'?'此效果暫無中文說明。':'이 효과는 아직 한국어 설명이 없습니다.');
}
/** A Classic tooltip can be stale when the same ID has changed in Forever. */
export function overlayForeverItemDetail(detail:ItemDetail,locale:Locale,catalog:GrowthCatalog|null):ItemDetail{
 if(detail.source!=='classic1x')return detail;
 const item=catalog?.items.find(row=>row.id===detail.id);
 if(!item||item.src!=='f'||!item.chg||!('st' in item.chg)&&!('sp' in item.chg))return detail;
 const lines:ItemDetail['lines']=[];
 if(Number.isFinite(item.ar)&&item.ar>0)lines.push({text:locale==='zh-TW'?`護甲 ${item.ar}`:`${item.ar} Armor`,kind:'normal'});
 for(const stat of item.st??[]){
  if(!Array.isArray(stat)||!Number.isFinite(stat[0])||!Number.isFinite(stat[1]))continue;
  const label=locale==='zh-TW'?growthStats[stat[0]]:locale==='ko'?(localizedStatLabels[stat[0]]?.ko??catalog?.stats[String(stat[0])]):catalog?.stats[String(stat[0])];
  if(label)lines.push({text:`+${stat[1]} ${label}`,kind:'normal'});
 }
 for(const spell of item.sp??[]){
  if(!Array.isArray(spell)||![0,1].includes(spell[0])||typeof spell[2]!=='string'||!spell[2].trim())continue;
  const prefix=locale==='zh-TW'?(spell[0]===0?'使用：':'裝備：'):locale==='ko'?(spell[0]===0?'사용: ':'착용 효과: '):spell[0]===0?'Use: ':'Equip: ';
  lines.push({text:`${prefix}${effectText(spell[1],spell[2],locale)}`,kind:'bonus'});
 }
 return {...detail,source:'forever',partial:'catalog',checkedAt:catalog?.checkedAt??detail.checkedAt,lines,level:Number.isFinite(item.il)?item.il:detail.level,requiredLevel:Number.isFinite(item.rl)?item.rl:detail.requiredLevel};
}

export async function supplementForeverItemDetail(detail:ItemDetail,locale:Locale):Promise<ItemDetail>{
 if(detail.source!=='classic1x')return detail;
 return overlayForeverItemDetail(detail,locale,await loadGrowthCatalog());
}
