import {parseLocale} from '@/lib/locales';
import {craftingForItem} from '@/lib/crafting-repository';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id:raw}=await params,id=Number(raw);if(!/^\d+$/.test(raw)||!Number.isSafeInteger(id)||id<=0)return Response.json({error:'無效的物品。'},{status:400});
 try{return Response.json(await craftingForItem(id,parseLocale(new URL(_request.url).searchParams.get('locale'))),{headers:{'Cache-Control':'private, max-age=300'}});}catch{return Response.json({error:'製作資料暫時無法載入。'},{status:503});}
}
