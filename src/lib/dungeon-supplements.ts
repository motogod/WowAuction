import type {GrowthCatalog} from './growth-catalog';
export type DungeonSupplement={version:1;checkedAt:string;dungeons:{id:number;n:string;players:number;range:number[];bosses:string[];bossEntries:{name:string;id?:number;encounterId?:number}[];sourceUrl:string;checkedAt:string;[key:string]:unknown}[]};
/** Fill missing information without replacing a target's newer or populated instance records. */
export function mergeDungeonSupplements(catalog:GrowthCatalog,supplement:DungeonSupplement):GrowthCatalog{
 const dungeons=[...catalog.dungeons];
 for(const row of supplement.dungeons){
  const index=dungeons.findIndex(d=>d.id===row.id),current=index>=0?dungeons[index]:undefined;
  const newer=!!current&&Date.parse(catalog.checkedAt)>Date.parse(row.checkedAt);
  const useRoster=!current?.bosses?.length||!newer;
  const value={...row,...current,players:current?.players>0?current.players:row.players,range:Array.isArray(current?.range)&&current.range.length===2?current.range:row.range,bosses:useRoster?row.bosses:current.bosses,bossEntries:useRoster?row.bossEntries:current.bossEntries,...(useRoster?{bossEntries:row.bossEntries,rosterReference:row.rosterReference??'achievement',sourceUrl:row.sourceUrl}:{})};
  if(index>=0)dungeons[index]=value;else dungeons.push(value);
 }
 return {...catalog,dungeons};
}
