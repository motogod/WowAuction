import {db} from '@/lib/db';
import {getSnapshot} from '@/lib/repository';
import {normalizeSearch} from '@/lib/popular-search';
import {matchesQuality,type FilterQuality} from '@/lib/quality-filter';
export const dynamic='force-dynamic';
export async function GET(){
 try{const rows=await db()`SELECT term,count(*)::int AS count FROM successful_searches WHERE search_day>=(now() AT TIME ZONE 'Asia/Taipei')::date-6 GROUP BY term ORDER BY count(*) DESC,max(created_at) DESC,term LIMIT 6`;
 return Response.json({terms:rows.map(r=>r.term)},{headers:{'Cache-Control':'private, max-age=60'}});
 }catch{return Response.json({terms:[]},{status:503});}
}
export async function POST(request:Request){
 try{
 const body=await request.json();if(!body||typeof body!=='object')return Response.json({error:'無效的搜尋紀錄。'},{status:400});const term=normalizeSearch(body.term);
 if(!term||typeof body.browserId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.browserId)||typeof body.marketId!=='string'||body.marketId.length>80||!['active','all'].includes(body.scope)||!Array.isArray(body.qualities)||body.qualities.some((q:unknown)=>!['EPIC','RARE','UNCOMMON'].includes(q as string)))return Response.json({error:'無效的搜尋紀錄。'},{status:400});
 const data=await getSnapshot(body.marketId);
 if(data.mode!=='live'||data.marketId!==body.marketId)return Response.json({recorded:false});
 const items=body.scope==='all'?[...data.listings,...(data.catalog??[])]:data.listings;
 if(!items.some(i=>matchesQuality(i.quality,body.qualities as FilterQuality[])&&`${i.name} ${i.english} ${i.itemId}`.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase().includes(term)))return Response.json({recorded:false});
 const rows=await db()`INSERT INTO successful_searches(term,browser_id) VALUES(${term},${body.browserId}) ON CONFLICT DO NOTHING RETURNING term`;
 return Response.json({recorded:rows.length>0});
 }catch(error){if(error instanceof SyntaxError)return Response.json({error:'無效的搜尋紀錄。'},{status:400});return Response.json({error:'搜尋紀錄暫時無法儲存。'},{status:503});}
}
