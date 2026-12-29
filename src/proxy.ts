import {raidLootItemDetail, supplementRaidLoot} from './lib/raid-loot-reference';
import {buildDungeons,type DungeonData} from './lib/dungeons';
import {supplementCatalogSnapshot} from './lib/auction-catalog-fallback';
import {applyForeverAlchemyRecipeHotfix} from './lib/forever-alchemy-hotfix';
import type {CraftRecipe} from './lib/crafting';
import {craftingItemDetailFallback} from './lib/crafting-item-detail-fallback';
import {parseLocale} from './lib/locales';
import {supplementForeverItemDetail} from './lib/forever-item-detail-overlay';
import type {ItemDetail} from './lib/item-detail';
import {NextResponse,type NextRequest} from 'next/server';
import {supplementRecipeBookReagents} from './lib/recipe-book-reagents';
import type {RecipeList} from './lib/recipe-list';

// Local UI development against the public production API; no database credentials.
const publicDataPath=/^\/api\/(?:auctions(?:\/availability)?|price-chart|day-trends|trade-history|alert-prices|popular-searches|recipes|dungeons|growth|reputations|quests\/\d+|items\/\d+(?:\/(?:sources|crafting))?)$/;

export async function proxy(request:NextRequest){
 const origin=process.env.DEV_REMOTE_API_ORIGIN?.trim();
 if(process.env.NODE_ENV!=='development'||!origin)return NextResponse.next();
 if(request.nextUrl.pathname==='/api/daily-visitors')return NextResponse.next();
 if(request.method!=='GET'&&request.method!=='HEAD')return Response.json({error:'遠端資料開發模式僅提供讀取；請切回本機模式測試寫入功能。'},{status:403});
 if(!publicDataPath.test(request.nextUrl.pathname))return NextResponse.next();
 try{
  const base=new URL(origin);
  if(!['http:','https:'].includes(base.protocol)||base.username||base.password||base.pathname!=='/'||base.search||base.hash||base.origin===request.nextUrl.origin)throw Error('Invalid remote API origin');
  const url=new URL(request.nextUrl.pathname+request.nextUrl.search,base);
  // Deliberately omit local cookies, authorization and browser identifiers.
  const upstream=await fetch(url,{method:request.method,headers:{Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
  const headers=new Headers({'Cache-Control':'no-store','X-Dev-Data-Source':base.origin});
  headers.set('Content-Type',upstream.headers.get('Content-Type')??'application/json');
  if(upstream.ok&&request.method==='GET'&&request.nextUrl.pathname==='/api/dungeons'){
   const data=await upstream.json() as DungeonData;
   const locale=parseLocale(request.nextUrl.searchParams.get('locale'));
   const overlay=buildDungeons(supplementRaidLoot({version:1,build:'',checkedAt:'',items:[],sources:{},stats:{},reputations:[],dungeons:[]}),[],locale);
   for(const raid of overlay.dungeons.filter(d=>d.id===2981||d.id===3052)){
    const target=data.dungeons.find(d=>d.id===raid.id);
    if(!target)continue;
    for(const boss of raid.bosses){
     const current=target.bosses.find(b=>b.key===boss.key||b.english===boss.english);
     if(!current){target.bosses.push(boss);continue;}
     for(const item of boss.items){
      const existing=current.items.find(i=>i.id===item.id);
      if(!existing)current.items.push(item);
      else if(!existing.confirmed&&existing.sources?.[0]&&item.sources?.[0]?.referenceNotes){
       existing.sources[0].referenceNotes=item.sources[0].referenceNotes;
      }
     }
    }
   }
   return Response.json(data,{headers});
  }
  if(upstream.ok&&request.method==='GET'&&request.nextUrl.pathname==='/api/auctions'){
   return Response.json(await supplementCatalogSnapshot(await upstream.json()),{status:upstream.status,headers});
  }
  if(upstream.ok&&request.method==='GET'&&request.nextUrl.pathname==='/api/recipes'){
   return Response.json(supplementRecipeBookReagents(await upstream.json() as RecipeList),{status:upstream.status,headers});
  }
  if(upstream.ok&&request.method==='GET'&&/^\/api\/items\/\d+\/crafting$/.test(request.nextUrl.pathname)){
   const data=await upstream.json() as {recipes?:CraftRecipe[];usedIn?:CraftRecipe[]};
   return Response.json({...data,recipes:Array.isArray(data.recipes)?applyForeverAlchemyRecipeHotfix(data.recipes):data.recipes,usedIn:Array.isArray(data.usedIn)?applyForeverAlchemyRecipeHotfix(data.usedIn):data.usedIn},{status:upstream.status,headers});
  }
  const itemDetailId=request.nextUrl.pathname.match(/^\/api\/items\/(\d+)$/)?.[1];
  if(upstream.ok&&request.method==='GET'&&itemDetailId){
   const locale=parseLocale(request.nextUrl.searchParams.get('locale'));
   return Response.json(await supplementForeverItemDetail(await upstream.json() as ItemDetail,locale),{status:upstream.status,headers});
  }
  if(upstream.status===404&&request.method==='GET'&&itemDetailId){
   const fallback=raidLootItemDetail(Number(itemDetailId),parseLocale(request.nextUrl.searchParams.get('locale')))??await craftingItemDetailFallback(Number(itemDetailId),parseLocale(request.nextUrl.searchParams.get('locale')));
   if(fallback)return Response.json(fallback,{headers});
  }
  return new Response(upstream.body,{status:upstream.status,headers});
 }catch{
  return Response.json({error:'無法讀取遠端 API，請確認 DEV_REMOTE_API_ORIGIN 與正式站連線。'},{status:502,headers:{'Cache-Control':'no-store'}});
 }
}

export const config={matcher:'/api/:path*'};
