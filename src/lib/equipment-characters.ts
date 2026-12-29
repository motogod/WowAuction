import races from '../data/equipment-character-races.json';
import completed from '../data/equipment-character-assets.json';
export type EquipmentCharacter={id:string;raceId:string;raceName:string;classId:number;gender:'male'|'female';sheet:string;inkSheet:string;layout:'paired4'|'legacy8'};
export const equipmentCharacterRaces=races;
export function availableEquipmentCharacters(classId:number,faction?:string):EquipmentCharacter[]{
 return races.filter(race=>race.classes.includes(classId)&&(!faction||faction==='neutral'||race.faction===faction)).flatMap(race=>{
  const sheet=(completed as Record<string,string>)[`${race.id}-${classId}`];
  const result:EquipmentCharacter[]=sheet?(['male','female'] as const).map(gender=>({id:`${race.id}-${classId}-${gender}`,raceId:race.id,raceName:race.name,classId,gender,sheet,inkSheet:sheet,layout:'paired4'})):[];
  if(race.id==='human'&&classId===1){const old:EquipmentCharacter={id:'human-1-female',raceId:'human',raceName:'人類',classId:1,gender:'female',sheet:'/equipment/warrior-walk-atlas.png',inkSheet:'/equipment/warrior-walk-ink-atlas.png',layout:'legacy8'};return [...result.filter(item=>item.gender!=='female'),old];}
  return result;
 });
}
export function pickEquipmentCharacter(classId:number,faction?:string,random:()=>number=Math.random):EquipmentCharacter|null{
 const pool=availableEquipmentCharacters(classId,faction);if(!pool.length)return null;
 return pool[Math.max(0,Math.min(pool.length-1,Math.floor(random()*pool.length)))];
}
