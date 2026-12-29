import {equipmentIconColor,equipmentSpec} from './equipment-classes';
export function equipmentPurposeInfo(purpose:'battleground'|'dungeon',classId?:number|null,spec?:string|null){
 const role=classId&&spec?equipmentSpec(classId,spec)?.role:undefined;
 const name=purpose==='battleground'?'戰場':'副本';
 const targetNote=role==='healer'?'治療配裝不設命中門檻。':purpose==='battleground'?'命中預設以同級目標估算。':'下一步選擇團本首領或一般副本，系統自動估算命中需求。';
 const direction=purpose==='battleground'?{focus:'生存優先',description:'提高耐力與護甲的評分比重，偏向承受傷害與生存。'}:role==='healer'?{focus:'治療續航',description:'重視治療加成、智力、精神與每五秒回魔，兼顧治療量和續航。'}:role==='tank'?{focus:'坦度優先',description:'重視耐力、護甲與防禦屬性，偏向承受傷害。'}:role?{focus:'輸出優先',description:'重視符合天賦的傷害屬性，並依主要命中目標調整評分。'}:{focus:'依天賦職能推薦',description:'輸出偏重傷害、治療偏重治療與續航、坦克偏重防禦。'};
 const icon=purpose==='battleground'?'ability_warrior_charge':'ability_warrior_shieldwall';
 return {name,icon,color:equipmentIconColor(icon),...direction,targetNote,badge:`${name}・${direction.focus}`};
}
