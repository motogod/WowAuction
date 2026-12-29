import {growthSlots,type GrowthItem,type GrowthSlot} from './growth';
import {equipmentEligible,equipmentSetScore,equipmentSwapSelection,summarizeEquipmentSelection,type EquipmentResult} from './equipment-recommender';
export function orderEquipmentCandidates(items:GrowthItem[],scores:Record<number,number>,manual:GrowthItem[]=[]):GrowthItem[]{
 const byId=new Map(items.map(item=>[item.id,item]));
 const pinned=manual.flatMap(item=>{const found=byId.get(item.id);if(!found)return [];byId.delete(item.id);return [found];});
 return [...pinned,...[...byId.values()].sort((a,b)=>(scores[b.id]??-Infinity)-(scores[a.id]??-Infinity)||a.id-b.id)];
}
/** Keep user-added search results when a fresh recommendation replaces the ranked list. */
export function carrySearchedCandidates(fresh:EquipmentResult,previous:EquipmentResult|null):EquipmentResult{
 if(!previous?.manualCandidates)return fresh;
 const candidates={...fresh.candidates},candidateScores={...fresh.candidateScores};
 const manualCandidates:NonNullable<EquipmentResult['manualCandidates']>={};
 for(const part of growthSlots){
  const eligible=(previous.manualCandidates[part.id]??[]).filter(item=>equipmentEligible(item,part.id,fresh.prices,fresh.options,fresh.weights)&&equipmentSwapSelection(fresh.selected,part.id,item,fresh.options.faction));
  if(!eligible.length)continue;
  manualCandidates[part.id]=eligible;
  candidates[part.id]=[...(fresh.candidates[part.id]??[]),...eligible.filter(item=>!fresh.candidates[part.id]?.some(candidate=>candidate.id===item.id))];
  candidateScores[part.id]={...fresh.candidateScores[part.id],...Object.fromEntries(eligible.map(item=>[item.id,equipmentSetScore(equipmentSwapSelection(fresh.selected,part.id,item,fresh.options.faction)!,fresh.weights,fresh.options)]))};
  candidates[part.id]=orderEquipmentCandidates(candidates[part.id]!,candidateScores[part.id]!,eligible);
 }
 return {...fresh,candidates,candidateScores,manualCandidates,prices:{...fresh.prices,...Object.fromEntries(Object.values(manualCandidates).flat().map(item=>[item.id,fresh.prices[item.id]??previous.prices[item.id]??0]))}};
}
/** Use only the candidate data and prices from the completed analysis; never fetch or re-optimise other slots. */
export function applyEquipmentSwap(result:EquipmentResult,slot:GrowthSlot,itemId:number,locks:Partial<Record<GrowthSlot,number>>){
 const item=result.candidates[slot]?.find(candidate=>candidate.id===itemId);
 if(!item||!equipmentEligible(item,slot,result.prices,result.options,result.weights))return null;
 const selected=equipmentSwapSelection(result.selected,slot,item,result.options.faction);if(!selected)return null;
 const nextLocks={...locks};delete nextLocks[slot];for(const key of Object.keys(nextLocks) as GrowthSlot[])if(!selected[key])delete nextLocks[key];
 const options={...result.options,locks:nextLocks},replacementPool:Partial<Record<GrowthSlot,GrowthItem[]>>={};
 const candidates:EquipmentResult['candidates']={},candidateScores:EquipmentResult['candidateScores']={};
 for(const part of growthSlots){
  // Current visible/selected records win over older reserves, including names resolved by the modal cache.
  const pool=[...new Map([...(result.replacementPool?.[part.id]??[]),...(result.candidates[part.id]??[]),...(result.manualCandidates?.[part.id]??[]),...Object.values(result.selected)].filter(candidate=>(part.inventory as readonly number[]).includes(candidate.inventory)).map(candidate=>[candidate.id,candidate])).values()];
  replacementPool[part.id]=pool;
  const scored=pool.filter(candidate=>equipmentEligible(candidate,part.id,result.prices,options,result.weights)).flatMap(candidate=>{const trial=equipmentSwapSelection(selected,part.id,candidate,options.faction);return trial?[{item:candidate,score:equipmentSetScore(trial,result.weights,options)}]:[];}).sort((a,b)=>b.score-a.score||a.item.id-b.item.id);
  const chosen=selected[part.id];if(chosen&&!scored.slice(0,12).some(row=>row.item.id===chosen.id))scored.splice(11,0,{item:chosen,score:equipmentSetScore(selected,result.weights,options)});
  const visible=scored.slice(0,12);
  for(const manual of result.manualCandidates?.[part.id]??[]){const row=scored.find(candidate=>candidate.item.id===manual.id);if(row&&!visible.some(candidate=>candidate.item.id===manual.id))visible.push(row);}
  candidateScores[part.id]=Object.fromEntries(visible.map(row=>[row.item.id,row.score]));candidates[part.id]=orderEquipmentCandidates(visible.map(row=>row.item),candidateScores[part.id]!,result.manualCandidates?.[part.id]);
 }
 const updated:EquipmentResult={...result,selected,candidates,candidateScores,replacementPool,options,...summarizeEquipmentSelection(selected,result.prices,options,result.weights)};
 return {result:updated,locks:nextLocks};
}
