import {itemDisplayName,type Locale} from './locales';
import type {ItemMetadata} from './storage';
const battlegrounds:Record<string,Record<Locale,string>>={
 'Alterac Valley':{'zh-TW':'奧特蘭克山谷',en:'Alterac Valley',ko:'알터랙 계곡'},
 'Warsong Gulch':{'zh-TW':'戰歌峽谷',en:'Warsong Gulch',ko:'전쟁노래 협곡'},
 'Arathi Basin':{'zh-TW':'阿拉希盆地',en:'Arathi Basin',ko:'아라시 분지'},
};
/** Describe explicit catalog relationships, without inventing kill/turn-in conditions. */
export function reputationEarning(faction:any,metadata:ItemMetadata[],locale:Locale):string[]{
 const lines:string[]=[],text=(zh:string,en:string,ko:string)=>locale==='zh-TW'?zh:locale==='ko'?ko:en;
 const spells=(Array.isArray(faction.spells)?faction.spells:[]).filter((spell:any)=>Number.isFinite(spell.pts)&&spell.pts>0);
 const activities=[...new Set<string>((faction.events??[]).flatMap((event:any)=>typeof event.bg==='string'&&spells.some((spell:any)=>typeof spell.n==='string'&&spell.n.includes(event.bg))?[event.bg]:[]))];
 for(const activity of activities){const name=battlegrounds[activity]?.[locale]??activity;
  lines.push(text(`參與「${name}」相關戰場活動可提升聲望；各項活動的條件與獎勵以遊戲內為準。`,`Reputation gains are recorded for activities in ${name}; conditions and rewards depend on the activity.`,`「${name}」 관련 전장 활동으로 평판을 올릴 수 있습니다. 조건과 보상은 게임에서 확인하세요.`));
 }
 const count=Number.isSafeInteger(faction.quests?.count)&&faction.quests.count>0?faction.quests.count:0;
 const confirmed=Math.min(count,Math.max(0,Number.isSafeInteger(faction.quests?.fv)?faction.quests.fv:0));
 if(count)lines.push(text(`完成相關任務可提升聲望：已收錄 ${count} 個任務，其中 ${confirmed} 個已於永恆確認，其餘為經典版參考。`,`Related quests grant reputation: ${count} recorded, ${confirmed} confirmed in Forever; the remainder are Classic references.`,`관련 퀘스트로 평판을 올릴 수 있습니다. 수록 ${count}개 중 ${confirmed}개는 Forever에서 확인되었으며, 나머지는 클래식 참고 자료입니다.`));
 const items=new Map(metadata.map(item=>[item.id,item])),seen=new Set<number>();
 for(const spell of spells)for(const item of spell.items??[]){
  if(!Number.isSafeInteger(item.id)||seen.has(item.id)||!item.n)continue;seen.add(item.id);
  const saved=items.get(item.id),name=saved?itemDisplayName(saved,locale):item.n;
  lines.push(text(`「${name}」關聯的聲望增益為 +${spell.pts}；使用條件以遊戲內為準。`,`「${name}」 is linked to a +${spell.pts} reputation effect; check its conditions in game.`,`「${name}」 관련 평판 증가 효과: +${spell.pts}. 사용 조건은 게임에서 확인하세요.`));
 }
 if(!lines.length)lines.push(spells.length?text('已收錄聲望增益效果，但具體觸發方式尚未確認。','Reputation effects are recorded, but their triggers have not been confirmed.','평판 증가 효과는 수록되어 있으나 발동 조건은 아직 확인되지 않았습니다.'):text('目前尚未收錄可確認的聲望提升方式。','No verified reputation earning methods are currently recorded.','현재 확인 가능한 평판 획득 방법이 수록되어 있지 않습니다.'));
 return lines;
}
