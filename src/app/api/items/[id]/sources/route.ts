import {parseLocale} from '@/lib/locales';
import {loadAcquisition} from '@/lib/acquisition-repository';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id:raw}=await params,id=Number(raw);
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(id)||id<=0)return Response.json({error:'無效的物品。'},{status:400});
 try{const result=await loadAcquisition(id,parseLocale(new URL(_request.url).searchParams.get('locale')));return Response.json(result,{headers:{'Cache-Control':'private, max-age=300'}});}catch{return Response.json({error:'取得來源暫時無法載入。'},{status:503});}
}
