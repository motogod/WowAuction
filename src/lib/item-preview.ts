import type {ItemDetail} from './item-detail';
/** Keep previews short without treating durability or requirement text as stat bonuses. */
export function itemPreviewLines(detail:ItemDetail,limit=7){
 const seen=new Set<string>();
 return detail.lines.filter(line=>{
  const text=line.text.trim();if(!text||seen.has(text)||/^(?:耐久度|耐久性|Durability|需要等級|需要等级|Requires Level|요구 레벨)/.test(text))return false;
  seen.add(text);return true;
 }).slice(0,limit);
}
