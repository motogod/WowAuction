import type {EquipmentChoice} from './equipment-choice';
import type {EquipmentResult} from './equipment-recommender';
import {equipmentIconColor,equipmentSpec} from './equipment-classes';
import {defaultHitSettings} from './equipment-hit-presets';
export const equipmentEncounters=([
 {id:'raid',name:'團本首領',icon:'ability_warrior_savageblow',difference:3,description:'準備挑戰團隊副本，通常需要更多命中。'},
 {id:'normal',name:'一般副本',icon:'ability_warrior_shieldwall',difference:2,description:'一般地下城配裝；不確定時，先選這個即可。'},
] as const).map(option=>({...option,color:equipmentIconColor(option.icon)}));
export function encounterNote(value:EquipmentChoice,difference:number){return value.classId&&value.spec&&equipmentSpec(value.classId,value.spec)?.role==='healer'?'治療配裝不設命中門檻。':`以比你高 ${difference} 級的敵人估算，系統自動搭配命中。`;}
export function automaticHitSettings(choice:EquipmentChoice){return {...defaultHitSettings,targetDifference:choice.purpose==='dungeon'&&choice.encounter?String(choice.encounter==='raid'?3:2):''};}
/** Older completed presets retain their encounter; drafts still ask explicitly. */
export function restoreEquipmentEncounter(choice:EquipmentChoice,result:EquipmentResult|null):EquipmentChoice{return {...choice,encounter:choice.purpose==='dungeon'?(choice.encounter!==undefined?choice.encounter:(result?(result.hit.targetDifference===3?'raid':'normal'):null)):null};}
export function isAutomaticEquipmentResult(result:EquipmentResult|null,choice:EquipmentChoice){
 if(!result)return false;
 const hit=result.options.hit;
 return (hit?.targetDifference??(choice.purpose==='dungeon'?2:0))===(choice.purpose==='dungeon'?(choice.encounter==='raid'?3:2):0)
 &&(hit?.externalHitPercent??0)===0&&hit?.targetPercent===undefined&&(hit?.weaponSkill===undefined||hit.weaponSkill===result.options.level*5);
}
