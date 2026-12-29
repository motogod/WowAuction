import {equipmentSpec} from './equipment-classes';
import {normalizeEquipment} from './equipment-stats';
import type {GrowthItem,GrowthSlot} from './growth';
export type HitOptions={targetDifference?:number;weaponSkill?:number;externalHitPercent?:number;targetPercent?:number};
export type HitContext={classId?:number;spec:string;level:number;purpose:'dungeon'|'battleground';hit?:HitOptions};
export const equipmentHitNotes=['基礎命中目標假設對手沒有額外防禦、抗性或特殊減益','未自動加入種族、完整天賦、附魔及增益的命中加成；裝備加成不是實際戰鬥總命中率','雙持普通攻擊另列目標；技能達標不代表白字或法術也達標'];
const skillStats:Record<number,number>={0:93,1:90,2:94,3:99,4:100,5:91,6:101,7:103,8:92,10:102,13:98,15:96,16:104,18:95,19:105};
const limit=(n:number)=>Math.max(0,Math.min(100,n));
/** Baseline miss model, independently implemented from the pinned Forever reference cases. */
export function physicalHitTarget(targetLevel:number,weaponSkill:number,pvp=false){
 const difference=targetLevel*5-weaponSkill;
 return limit(pvp?5+difference*.04:5+difference*(difference>10?.2:.1));
}
export function spellHitTarget(levelDifference:number){return limit(levelDifference>=3?17:4+levelDifference);}
export function equipmentHitTarget(selected:Partial<Record<GrowthSlot,GrowthItem>>,o:HitContext){
 const classId=o.classId??1,role=equipmentSpec(classId,o.spec)?.role??'melee';
 const difference=o.purpose==='battleground'?0:o.hit?.targetDifference??2,targetLevel=Math.min(63,o.level+difference),external=o.hit?.externalHitPercent??0,baseSkill=o.hit?.weaponSkill??o.level*5;
 const flats=Object.values(selected).map(i=>normalizeEquipment(i).flat);
 const forWeapon=(item:GrowthItem|undefined)=>{const id=classId===11?undefined:skillStats[item?.subclass??-1];const bonus=id?flats.reduce((n,stats)=>n+(stats[id]??0),0):0;return {skill:baseSkill+bonus,target:physicalHitTarget(targetLevel,baseSkill+bonus,o.purpose==='battleground')};};
 const main=forWeapon(selected.mainhand),off=forWeapon(selected.offhand),ranged=forWeapon(selected.ranged),dual=selected.mainhand?.classId===2&&selected.offhand?.classId===2;
 const spell=spellHitTarget(targetLevel-o.level),physical=classId===3?ranged.target:dual?Math.max(main.target,off.target):main.target;
 const kind=role==='healer'?'none':role==='caster'?'spell':classId===3?'ranged':'physical';
 const baseline=kind==='none'?null:kind==='spell'?spell:physical,target=baseline===null?null:o.hit?.targetPercent??baseline;
 return {kind,target,targetLevel,targetDifference:targetLevel-o.level,external,requiredFromGear:target===null?null:Math.max(0,target-external),physicalTarget:physical,spellTarget:spell,whiteTarget:dual?limit(physical+19):null,mainSkill:main.skill,offSkill:off.skill,rangedSkill:ranged.skill,customTarget:o.hit?.targetPercent!==undefined};
}
export function equipmentHitReport(selected:Partial<Record<GrowthSlot,GrowthItem>>,o:HitContext){
 const target=equipmentHitTarget(selected,o),gear=Object.values(selected).reduce((sum,item)=>sum+normalizeEquipment(item).percent.hit,0),total=gear+target.external;
 return {...target,gear,total,remaining:target.target===null?null:Math.max(0,target.target-total),excess:target.target===null?null:Math.max(0,total-target.target),status:target.target===null?'not-applicable':total+1e-8>=target.target?'reached':'short',notes:[...equipmentHitNotes]};
}
