import {readFile,stat,readdir} from 'node:fs/promises';
import path from 'node:path';
import type {CatalogAcquisitionSource,SourcePlace} from './acquisition';
import type {Locale} from './locales';
import {loadItems,type ItemMetadata} from './storage';
let cached:{mtime:number;names:Map<number,SourcePlace['names']>}|undefined;
let pending:Promise<Map<number,SourcePlace['names']>>|undefined;
/** Exact, unambiguous translations of object/container display names from item metadata.
 * Does not turn a matching item into a new acquisition relationship. */
export function localizeItemSourceNames(sources:CatalogAcquisitionSource[],locale:Locale,items:ItemMetadata[]){
 const names=new Map<string,Set<string>>();
 for(const item of items){
  const english=item.english?.trim();
  const translated=item.localized?.[locale]?.name||(locale==='zh-TW'?item.name:locale==='en'?english:undefined);
  if(!english||!translated)continue;
  const key=english.normalize('NFKC').toLowerCase();
  const values=names.get(key)??new Set<string>();values.add(translated);names.set(key,values);
 }
 return sources.map(source=>{
  if((source.kind!=='object'&&source.kind!=='container')||!source.name)return source;
  const values=names.get(source.name.normalize('NFKC').toLowerCase());
  return values?.size===1?{...source,name:[...values][0]}:source;
 });
}
/** Reuse the importer's audited NPC identity translations, never match names heuristically. */
export async function localizeCatalogSourceNames(sources:CatalogAcquisitionSource[],locale:Locale){
 if(sources.some(source=>source.kind==='object'||source.kind==='container'))sources=localizeItemSourceNames(sources,locale,await loadItems());
 if(!sources.some(source=>(source.kind==='drop'||source.kind==='vendor')&&source.id))return sources;
 const file=path.join(process.cwd(),'.data/source-import/extracted.json');
 try{
  const info=await stat(file);
  if(!cached||cached.mtime!==info.mtimeMs){
   pending??=(async()=>{
    const payload=JSON.parse(await readFile(file,'utf8')),names=new Map<number,SourcePlace['names']>();
    for(const entry of Object.values(payload) as any[])for(const npc of [...(entry.creatures??[]),...(entry.vendors??[])])if(Number.isSafeInteger(npc.id)&&npc.names)names.set(npc.id,npc.names);
    // Some Forever catalog NPCs never occur in the classic item-drop payload.
    // The same audited locale import still contains their ID-based translations.
    const directory=path.dirname(file);
    const imports=(await readdir(directory)).filter(name=>name.startsWith('names-')).sort();
    if(imports.length){
     const sql=await readFile(path.join(directory,imports[0],'creature_template_locale.sql'),'utf8');
     for(const match of sql.matchAll(/^\((\d+),'(zhTW|koKR)','((?:[^'\\]|\\.|'')*)'/gm)){
      const id=Number(match[1]),locale=match[2]==='zhTW'?'zh-TW':'ko';
      const name=match[3].replace(/''/g,"'").replace(/\\(['\\])/g,'$1');
      if(name)names.set(id,{...names.get(id),[locale]:name});
     }
    }
    cached={mtime:info.mtimeMs,names};return names;
   })().finally(()=>{pending=undefined;});
   await pending;
  }
  return sources.map(source=>({...source,name:(source.kind==='drop'||source.kind==='vendor')&&source.id?cached!.names.get(source.id)?.[locale]??source.name:source.name}));
 }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return sources;throw error;}
}
