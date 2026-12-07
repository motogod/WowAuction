import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import type {CatalogAcquisitionSource,SourcePlace} from './acquisition';
import type {Locale} from './locales';
let cached:{mtime:number;names:Map<number,SourcePlace['names']>}|undefined;
let pending:Promise<Map<number,SourcePlace['names']>>|undefined;
/** Reuse the importer's audited NPC identity translations, never match names heuristically. */
export async function localizeCatalogSourceNames(sources:CatalogAcquisitionSource[],locale:Locale){
 if(!sources.some(source=>(source.kind==='drop'||source.kind==='vendor')&&source.id))return sources;
 const file=path.join(process.cwd(),'.data/source-import/extracted.json');
 try{
  const info=await stat(file);
  if(!cached||cached.mtime!==info.mtimeMs){
   pending??=(async()=>{
    const payload=JSON.parse(await readFile(file,'utf8')),names=new Map<number,SourcePlace['names']>();
    for(const entry of Object.values(payload) as any[])for(const npc of [...(entry.creatures??[]),...(entry.vendors??[])])if(Number.isSafeInteger(npc.id)&&npc.names)names.set(npc.id,npc.names);
    cached={mtime:info.mtimeMs,names};return names;
   })().finally(()=>{pending=undefined;});
   await pending;
  }
  return sources.map(source=>({...source,name:(source.kind==='drop'||source.kind==='vendor')&&source.id?cached!.names.get(source.id)?.[locale]??source.name:source.name}));
 }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return sources;throw error;}
}
