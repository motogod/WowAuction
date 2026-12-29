import {parseLocale} from '@/lib/locales';
import {loadItemDetail} from '@/lib/item-detail-repository';
import {supplementForeverItemDetail} from '@/lib/forever-item-detail-overlay';
import {BlizzardError} from '@/lib/blizzard';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id:raw}=await params,id=Number(raw);
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(id)||id<=0)return Response.json({error:'無效的物品編號。'},{status:400});
 try{const locale=parseLocale(new URL(_request.url).searchParams.get('locale'));return Response.json(await supplementForeverItemDetail(await loadItemDetail(id,locale),locale),{headers:{'Cache-Control':'private, max-age=3600'}});}catch(e){const missing=e instanceof BlizzardError&&e.status===404;return Response.json({error:missing?'官方目前沒有此物品的詳細資料。':'物品介紹暫時無法載入，請稍後重試。'},{status:missing?404:503});}
}
