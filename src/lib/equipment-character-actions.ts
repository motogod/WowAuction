import assets from '../data/equipment-warrior-actions.json';
import type {EquipmentCharacter} from './equipment-characters';
export type WarriorActionSpec='arms'|'fury'|'protection';
export const warriorActions={
 arms:{label:'雙手斧下劈後收招',duration:3000,cues:[0,.14,.28,.42,.54,.68,.82,.95],finalPose:'雙手持斧待機'},
 fury:{label:'怒吼後左右各揮劍一次',duration:4200,cues:[0,.1,.25,.4,.55,.68,.83,.95],finalPose:'雙劍待機'},
 protection:{label:'舉盾防護',duration:2200,cues:[0,.14,.28,.42,.56,.7,.84,.95],finalPose:'盾牌舉至面前'},
} as const;
export function warriorActionFrame(spec:WarriorActionSpec,elapsed:number){const action=warriorActions[spec],progress=Math.max(0,Math.min(1,elapsed/action.duration));let frame=0;for(let i=0;i<action.cues.length;i++)if(progress>=action.cues[i])frame=i;return frame;}
export function resolveCharacterAction(character:EquipmentCharacter|null,spec:string|null|undefined){
 if(!character||character.classId!==1||!spec||!(spec in warriorActions))return null;
 const entry=(assets as Record<string,{sheet:string;aspect:number}>)[`${character.raceId}-${spec}`];if(!entry)return null;
 return {...entry,spec:spec as WarriorActionSpec,...warriorActions[spec as WarriorActionSpec]};
}
