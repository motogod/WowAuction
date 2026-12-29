import {supplementBlackmawHold} from './blackmaw-hold';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import type {GrowthCatalog} from './growth-catalog';
import {mergeDungeonSupplements,type DungeonSupplement} from './dungeon-supplements';
export async function supplementDungeons(catalog:GrowthCatalog){
 try{const value=JSON.parse(await readFile(path.join(process.cwd(),'.data/growth/dungeon-supplements.json'),'utf8')) as DungeonSupplement;
  if(value.version!==1||!Array.isArray(value.dungeons)||!value.dungeons.every(d=>Number.isSafeInteger(d.id)&&d.id>0&&typeof d.n==='string'&&Number.isFinite(d.players)&&d.players>0&&Array.isArray(d.range)&&d.range.length===2&&d.range.every(Number.isFinite)&&Array.isArray(d.bosses)&&d.bosses.every(n=>typeof n==='string')&&Array.isArray(d.bossEntries)&&d.bossEntries.every(b=>typeof b.name==='string'&&(!b.id||Number.isSafeInteger(b.id)))))throw Error('Invalid dungeon supplement');
  return supplementBlackmawHold(mergeDungeonSupplements(catalog,value));
 }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return supplementBlackmawHold(catalog);throw error;}
}
