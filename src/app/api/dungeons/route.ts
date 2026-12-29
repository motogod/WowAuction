import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {supplementDungeons} from '@/lib/dungeon-supplements-repository';
import {dungeonItemNames} from '@/lib/dungeon-item-names';
import {loadGrowthCatalog} from '@/lib/growth-catalog';
import {loadItems} from '@/lib/storage';
import {parseLocale} from '@/lib/locales';
import {buildDungeons} from '@/lib/dungeons';
import {localizeCatalogSourceNames} from '@/lib/acquisition-names';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 try{
  const original=await loadGrowthCatalog();if(!original)return Response.json({error:'副本資料尚未同步。'},{status:503});
  const catalog=await supplementDungeons(original);
  let art={};try{art=JSON.parse(await readFile(path.join(process.cwd(),'.data/growth/dungeon-art.json'),'utf8')).instances??{};}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
  const locale=parseLocale(new URL(request.url).searchParams.get('locale')),npcs=new Map<number,string>();
  for(const rows of Object.values(catalog.sources))for(const row of rows)if(row.t==='drop'&&row.inst&&row.npc&&row.n)npcs.set(row.npc,row.n);
  const localized=await localizeCatalogSourceNames([...npcs].map(([id,name])=>({kind:'drop' as const,label:'',id,name,confirmed:false,reference:false})),locale);
  const metadata=await loadItems().catch(()=>[]),names=await dungeonItemNames(catalog,metadata,locale),result=buildDungeons(catalog,metadata,locale,new Map(localized.filter(n=>n.id&&n.name).map(n=>[n.id!,n.name!])),art);
  for(const dungeon of result.dungeons)for(const boss of dungeon.bosses)for(const item of boss.items){const name=names.get(item.id);if(name){item.name=name;item.nameTranslated=false;}}
  return Response.json(result,{headers:{'Cache-Control':'private, max-age=300'}});
 }catch{return Response.json({error:'副本資料暫時無法載入，請稍後重試。'},{status:503});}
}
