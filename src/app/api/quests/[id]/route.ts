import {parseLocale} from '@/lib/locales';
import {loadQuestDetail} from '@/lib/quest-detail-repository';
import {BlizzardError} from '@/lib/blizzard';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id:raw}=await params,id=Number(raw);
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(id)||id<=0)return Response.json({error:'無效的任務。'},{status:400});
 try{return Response.json(await loadQuestDetail(id,parseLocale(new URL(request.url).searchParams.get('locale'))),{headers:{'Cache-Control':'private, max-age=300'}});}
 catch(error){return Response.json({error:'任務詳情暫時無法載入。'},{status:error instanceof BlizzardError&&error.status===404?404:503});}
}
