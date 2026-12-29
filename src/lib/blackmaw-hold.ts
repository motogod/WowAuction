import reference from '../data/blackmaw-hold-reference.json';
import {mergeDungeonSupplements} from './dungeon-supplements';
import type {GrowthCatalog} from './growth-catalog';
import type {Locale} from './locales';
const dungeon=reference.dungeons[0];
const creatures=new Map<number,{name:string;boss:boolean}>([...dungeon.bossEntries.map(b=>[b.id,{name:b.name,boss:true}] as const),...reference.otherCreatures.map(b=>[b.id,{name:b.name,boss:false}] as const)]);
/** Link recorded drops only; missing items or plugin-only loot never become evidence. */
export function supplementBlackmawHold(catalog:GrowthCatalog):GrowthCatalog{
 const supplemented=mergeDungeonSupplements(catalog,{...reference,version:1});
 const sources=Object.fromEntries(Object.entries(catalog.sources).map(([id,rows])=>[id,rows.map(row=>{
  const creature=row.t==='drop'?creatures.get(row.npc):undefined;
  if(!creature||row.inst!==undefined&&row.inst!==dungeon.id)return row;
  return {...row,instanceReference:'DungeonsForever 2.2.48 Blackmaw Hold NPC reference',inst:row.inst??dungeon.id,boss:row.boss??creature.boss,n:!row.n||/^NPC \d+$/.test(row.n)?creature.name:row.n};
 })]));
 return {...supplemented,sources};
}
export function blackmawBossName(instanceId:number,npcId:number,locale:Locale){
 if(instanceId!==dungeon.id||locale!=='zh-TW')return;
 return dungeon.bossEntries.find(b=>b.id===npcId)?.zhTW;
}
