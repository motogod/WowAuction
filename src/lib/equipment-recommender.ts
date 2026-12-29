import {equipmentRelicAssessment,specializationSchoolWeights,type SpecializationContext} from './equipment-specialization';
import {equipmentRouteAvailable} from './equipment-source-policy';
import {normalizeEquipment,equipmentBenefits} from './equipment-stats';
import {equipmentHitReport,equipmentHitTarget,type HitOptions} from './equipment-hit';
import {equipmentSpec} from './equipment-classes';
import {defaultGrowthWeights,growthEligible,growthSlots,type GrowthItem,type GrowthSlot,type GrowthWeights} from './growth';
export type WarriorSpec='arms'|'fury'|'protection';
export type EquipmentOptions={hit?:HitOptions;classId?:number;level:number;minLevel:number;spec:string;purpose:'dungeon'|'battleground';faction:string;onlyBuyable:boolean;budget:number|null;locks:Partial<Record<GrowthSlot,number>>};
export type EquipmentSelection=Partial<Record<GrowthSlot,GrowthItem>>;
export const equipmentWeights=(o:EquipmentOptions):GrowthWeights=>{
 const classId=o.classId??1;
 if(classId===1)return o.spec==='protection'||o.purpose==='battleground'?{'7':1,'4':.5,'3':.35,'12':1.2,'13':1,'14':1,'15':.8,'48':.4,'armor':.025,'dps':2,'38':.2,'16':1,'31':1}:{'4':1,'3':.65,'7':.3,'38':.5,'16':1.5,'19':1.2,'31':1.5,'32':1.2,'dps':o.spec==='arms'?5:4};
 const role=equipmentSpec(classId,o.spec)?.role??'melee',weights:GrowthWeights={...defaultGrowthWeights(role),...specializationSchoolWeights({classId,spec:o.spec})};
 if(o.purpose==='battleground'){weights['7']=(weights['7']??0)+.7;weights.armor=(weights.armor??0)+.015;}
 if(classId===3){weights.rangedDps=weights.dps??4;weights.dps=0;}
 if(classId===11||['caster','healer'].includes(role))weights.dps=0;
 return weights;
};
function hitWeight(weights:GrowthWeights){return Math.max(weights['31']??0,weights['16']??0,weights['17']??0,weights['18']??0);}
export function equipmentScore(item:GrowthItem,slot:GrowthSlot,weights:GrowthWeights,context?:SpecializationContext){
 const n=normalizeEquipment(item),dpsWeight=slot==='ranged'?weights.rangedDps??0:slot==='mainhand'?weights.dps??0:slot==='offhand'&&item.classId===2?(weights.dps??0)*.5:0;
 return (context?equipmentRelicAssessment(item,context).score:0)+Object.entries(n.flat).reduce((sum,[id,value])=>sum+value*(weights[id]??0),0)+item.dps*dpsWeight+item.armor*(weights.armor??0)+n.percent.hit*10*hitWeight(weights)+n.percent.crit*14*(weights['32']??0)+n.percent.spellCrit*14*(weights['21']??0)+n.percent.dodge*12*(weights['13']??0)+n.percent.parry*15*(weights['14']??0)+n.percent.block*5*(weights['15']??0)+n.percent.expertise*10*(weights['37']??0)+n.percent.haste*10*(weights['36']??0);
}
export function equipmentSetScore(selected:EquipmentSelection,weights:GrowthWeights,o:EquipmentOptions){
 let score=0,hit=0;for(const [slot,item]of Object.entries(selected) as [GrowthSlot,GrowthItem][]){score+=equipmentScore(item,slot,weights,{classId:o.classId??1,spec:o.spec});hit+=normalizeEquipment(item).percent.hit;}
 const weight=hitWeight(weights)*10,target=equipmentHitTarget(selected,o).requiredFromGear;
 if(target===null)return score-hit*weight;
 return score-hit*weight+weight*(Math.min(hit,target)*4+Math.max(0,hit-target)*.05);
}
export function hasConfirmedEquipmentSource(item:GrowthItem,faction?:string){return item.routes.some(route=>equipmentRouteAvailable(route,faction));}
export function equipmentEligible(item:GrowthItem,slot:GrowthSlot,prices:Record<number,number>,o:EquipmentOptions,weights=equipmentWeights(o)){
 if(!hasConfirmedEquipmentSource(item,o.faction))return false;
 if(['shirt','tabard'].includes(slot)||item.requiredLevel<o.minLevel||!growthEligible(item,o.classId??1,o.level,slot,o.faction))return false;
 const classId=o.classId??1;
 if(classId===1){
 if(slot==='mainhand'&&(o.spec==='arms'?item.inventory!==17:item.inventory===17))return false;
 if(slot==='offhand'){
 if(o.spec==='arms')return false;
 if(o.spec==='protection'||o.level<20){if(item.classId!==4||item.subclass!==6)return false;}
 else if(item.classId!==2||![13,22].includes(item.inventory))return false;
 }
 }else{
 if(classId===4&&slot==='mainhand'&&item.inventory===17)return false;
 if(classId===2&&o.spec==='paladin-protection'&&slot==='mainhand'&&item.inventory===17)return false;
 if(slot==='offhand'){
 if(classId===4&&(o.level<10||item.classId!==2))return false;
 if(classId===3&&(o.level<20||item.classId!==2))return false;
 if(classId===7&&item.classId===2)return false;
 if(classId===2&&o.spec==='paladin-protection'&&item.subclass!==6)return false;
 }
 }
 const price=prices[item.id];
 if(o.onlyBuyable&&!(price>0))return false;
 if(o.budget!==null&&price>o.budget)return false;
 return equipmentScore(item,slot,weights,{classId:o.classId??1,spec:o.spec})>0;
}
export function summarizeEquipmentSelection(selected:EquipmentSelection,prices:Record<number,number>,o:EquipmentOptions,weights=equipmentWeights(o)){
 const equipped=Object.entries(selected) as [GrowthSlot,GrowthItem][];
 const totals:Record<string,number>={};for(const [,item]of equipped){for(const [id,value]of Object.entries(normalizeEquipment(item).flat))totals[id]=(totals[id]??0)+value;totals.armor=(totals.armor??0)+item.armor;}
 const relic=selected.ranged?equipmentRelicAssessment(selected.ranged,{classId:o.classId??1,spec:o.spec}):null;
 const benefits=equipmentBenefits(selected,o.classId??1,o.level);if(relic?.score)benefits.notes.push('聖物技能效果以天賦適配分納入推薦；適配分不是 DPS、治療量或角色面板數值，未模擬完整技能循環。');
 const purchasable=equipped.filter(([,i])=>prices[i.id]>0);
 return {totals,hit:equipmentHitReport(selected,o),benefits,score:equipmentSetScore(selected,weights,o),buyableCount:purchasable.length,totalPrice:purchasable.reduce((sum,[,i])=>sum+prices[i.id],0),sourceCounts:{dungeon:equipped.filter(([,i])=>i.routes.some(r=>r.kind==='dungeon')).length,quest:equipped.filter(([,i])=>i.routes.some(r=>r.kind==='quest')).length}};
}
// Only count acquisition routes actually available to this character.
function soleQuest(item:GrowthItem,faction?:string){
 const routes=item.routes.filter(route=>equipmentRouteAvailable(route,faction));
 const route=routes[0];
 return routes.length===1&&route.kind==='quest'&&!route.repeatable?route:undefined;
}
function rewardConflict(item:GrowthItem,other:GrowthItem,faction?:string){
 if(item.id===other.id)return item.unique||other.unique||!!soleQuest(item,faction);
 if(!item.routes.some(r=>r.choice)||!other.routes.some(r=>r.choice))return false;
 const a=soleQuest(item,faction),b=soleQuest(other,faction);
 return a?.choice&&b?.choice&&a.key===b.key&&/^quest:[1-9]\d*$/.test(a.key);
}
/** A manual choice changes only that slot and dependencies that cannot coexist with it. */
export function equipmentSwapSelection(selected:EquipmentSelection,slot:GrowthSlot,item:GrowthItem,faction?:string):EquipmentSelection|null{
 if(Object.entries(selected).some(([other,current])=>other!==slot&&current&&rewardConflict(item,current,faction)))return null;
 if(slot==='offhand'&&selected.mainhand?.inventory===17)return null;
 const trial={...selected,[slot]:item};if(slot==='mainhand'&&item.inventory===17)delete trial.offhand;
 return trial;
}
export function recommendEquipment(items:GrowthItem[],prices:Record<number,number>,o:EquipmentOptions){
 const weights=equipmentWeights(o),selected:EquipmentSelection={},candidates:Partial<Record<GrowthSlot,GrowthItem[]>>={},warnings:string[]=[];

 const pools=new Map<GrowthSlot,GrowthItem[]>();
 for(const slot of growthSlots){
 const pool=items.filter(item=>equipmentEligible(item,slot.id,prices,o,weights)).sort((a,b)=>equipmentScore(b,slot.id,weights,{classId:o.classId??1,spec:o.spec})-equipmentScore(a,slot.id,weights,{classId:o.classId??1,spec:o.spec})||a.id-b.id);pools.set(slot.id,pool);
 }
 const compatible=(item:GrowthItem,slot:GrowthSlot)=>{
 if(Object.entries(selected).some(([s,v])=>s!==slot&&v&&rewardConflict(item,v,o.faction)))return false;
 if(slot==='offhand'&&selected.mainhand?.inventory===17)return false;
 if(slot==='mainhand'&&item.inventory===17&&selected.offhand)return false;
 return true;
 };
 // Locks are validated first so duplicate unique rings and weapon conflicts cannot slip through.
 for(const slot of growthSlots){const id=o.locks[slot.id];if(!id)continue;const item=pools.get(slot.id)?.find(i=>i.id===id);if(item&&compatible(item,slot.id))selected[slot.id]=item;else warnings.push(`${slot.name}的鎖定已失效，已重新推薦。`);}
 for(const slot of growthSlots){if(selected[slot.id])continue;const item=pools.get(slot.id)?.find(i=>compatible(i,slot.id));if(item)selected[slot.id]=item;}
 // Coordinate improvement considers the whole set, including saturation of the shared hit bonus.
 const searchPools=new Map<GrowthSlot,GrowthItem[]>();
 for(const slot of growthSlots){const pool=pools.get(slot.id)??[];searchPools.set(slot.id,[...new Map([...pool.slice(0,60),...pool.filter(i=>normalizeEquipment(i).percent.hit>0).slice(0,60)].map(i=>[i.id,i])).values()]);}
 let bestScore=equipmentSetScore(selected,weights,o);
 for(let pass=0;pass<5;pass++){
  let improved=false;
  for(const slot of growthSlots){if(o.locks[slot.id]&&selected[slot.id]?.id===o.locks[slot.id])continue;
   let best=selected[slot.id];
   for(const candidate of searchPools.get(slot.id)??[]){if(!compatible(candidate,slot.id))continue;const score=equipmentSetScore({...selected,[slot.id]:candidate},weights,o);if(score>bestScore+1e-7){bestScore=score;best=candidate;improved=true;}}
   if(best)selected[slot.id]=best;
  }
  if(!improved)break;
 }
 // Evaluate weapon pairs together: a two-hander must be compared against both occupied hands.
 const mainLocked=!!selected.mainhand&&o.locks.mainhand===selected.mainhand.id,offLocked=!!selected.offhand&&o.locks.offhand===selected.offhand.id;
 const mains=mainLocked?[selected.mainhand!]:searchPools.get('mainhand')??[];
 const offs=offLocked?[selected.offhand!]:[undefined,...searchPools.get('offhand')??[]];
 for(const main of mains)for(const off of offs){
  if(main.inventory===17&&off)continue;
  const trial={...selected,mainhand:main};delete trial.offhand;if(off)trial.offhand=off;
  const entries=Object.values(trial);if(entries.some((i,index)=>entries.some((j,other)=>index<other&&rewardConflict(i,j,o.faction))))continue;
  const score=equipmentSetScore(trial,weights,o);if(score>bestScore+1e-7){bestScore=score;selected.mainhand=main;delete selected.offhand;if(off)selected.offhand=off;}
 }
 const candidateScores:Partial<Record<GrowthSlot,Record<number,number>>>={};
 for(const slot of growthSlots){
  const scored=(searchPools.get(slot.id)??[]).flatMap(item=>{const trial=equipmentSwapSelection(selected,slot.id,item,o.faction);return trial?[{item,score:equipmentSetScore(trial,weights,o)}]:[];}).sort((a,b)=>b.score-a.score||a.item.id-b.item.id);
  const chosen=selected[slot.id];if(chosen&&!scored.slice(0,12).some(row=>row.item.id===chosen.id)){scored.splice(11,0,{item:chosen,score:equipmentSetScore(selected,weights,o)});}
  candidates[slot.id]=scored.slice(0,12).map(row=>row.item);candidateScores[slot.id]=Object.fromEntries(scored.slice(0,12).map(row=>[row.item.id,row.score]));
 }
 // Keep a small reserve of weapon options so manual changes can unlock the other hand locally.
 const replacementPool:Partial<Record<GrowthSlot,GrowthItem[]>>=Object.fromEntries((['mainhand','offhand'] as const).map(slot=>[slot,[...new Map([...(searchPools.get(slot)??[]).slice(0,24),...candidates[slot]??[],...(selected[slot]?[selected[slot]!]:[])].map(item=>[item.id,item])).values()]]));
 return {selected,candidates,candidateScores,weights,warnings,excludedUnknownSources:items.filter(item=>!hasConfirmedEquipmentSource(item)).length,...summarizeEquipmentSelection(selected,prices,o,weights),replacementPool,options:o};
}
export type EquipmentResult=Omit<ReturnType<typeof recommendEquipment>,'replacementPool'>&{replacementPool?:Partial<Record<GrowthSlot,GrowthItem[]>>;manualCandidates?:Partial<Record<GrowthSlot,GrowthItem[]>>;prices:Record<number,number>;updatedAt:string|null;catalogAt:string;classEligibilityVersion?:3};
