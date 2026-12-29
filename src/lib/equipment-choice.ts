import {equipmentClass,equipmentSpec,validEquipmentLevel} from './equipment-classes';
export type EquipmentPurpose='dungeon'|'battleground';
export type EquipmentEncounter='raid'|'normal';
export type EquipmentChoice={level:string;classId:number|null;spec:string|null;purpose:EquipmentPurpose|null;encounter?:EquipmentEncounter|null};
export type EquipmentChoiceStage='class'|'spec'|'purpose'|'encounter'|'ready';
export const initialEquipmentChoice:EquipmentChoice={level:'60',classId:null,spec:null,purpose:null,encounter:null};
export function equipmentChoiceStage(value:EquipmentChoice):EquipmentChoiceStage{
 if(!value.classId||!equipmentClass(value.classId))return 'class';
 if(!value.spec||!equipmentSpec(value.classId,value.spec))return 'spec';
 if(!value.purpose)return 'purpose';
 if(value.purpose==='dungeon'&&!['raid','normal'].includes(value.encounter??''))return 'encounter';
 return 'ready';
}
export function chooseEquipmentClass(value:EquipmentChoice,classId:number):EquipmentChoice{
 return equipmentClass(classId)?{...value,classId,spec:null}:value;
}
export function chooseEquipmentSpec(value:EquipmentChoice,spec:string):EquipmentChoice{
 return value.classId&&equipmentSpec(value.classId,spec)?{...value,spec}:value;
}
export function editEquipmentChoice(value:EquipmentChoice,stage:EquipmentChoiceStage):EquipmentChoice{
 if(stage==='class')return {...value,classId:null,spec:null};
 if(stage==='spec')return {...value,spec:null};
 if(stage==='purpose')return {...value,purpose:null,encounter:null};
 if(stage==='encounter')return {...value,encounter:null};
 return value;
}
export function equipmentChoiceReady(value:EquipmentChoice){return validEquipmentLevel(value.level)&&equipmentChoiceStage(value)==='ready';}

export function chooseEquipmentPurpose(value:EquipmentChoice,purpose:EquipmentPurpose):EquipmentChoice{return value.purpose===purpose?value:{...value,purpose,encounter:null};}
export function chooseEquipmentEncounter(value:EquipmentChoice,encounter:EquipmentEncounter):EquipmentChoice{return value.purpose==='dungeon'?{...value,encounter}:value;}
