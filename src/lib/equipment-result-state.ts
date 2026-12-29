import {equipmentChoiceReady,type EquipmentChoice} from './equipment-choice';
import type {EquipmentResult} from './equipment-recommender';
/** A completed result has its own context, independent of the editable next query. */
export function equipmentResultChoice(result:EquipmentResult):EquipmentChoice{
 return {level:String(result.options.level),classId:result.options.classId??1,spec:result.options.spec,purpose:result.options.purpose,encounter:result.options.purpose==='dungeon'?((result.options.hit?.targetDifference??2)===3?'raid':'normal'):null};
}
export function equipmentResultMatchesDraft(result:EquipmentResult|null,choice:EquipmentChoice,market:string,resultMarket:string){
 if(!result||market!==resultMarket||!equipmentChoiceReady(choice))return false;
 const previous=equipmentResultChoice(result);
 return previous.level===choice.level&&previous.classId===choice.classId&&previous.spec===choice.spec&&previous.purpose===choice.purpose&&(choice.purpose!=='dungeon'||previous.encounter===choice.encounter);
}
