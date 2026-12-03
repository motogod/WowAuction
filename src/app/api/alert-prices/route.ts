import {parseAlertTargets} from '@/lib/in-app-alerts';
import {loadAlertPrices} from '@/lib/alert-prices';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 let body;try{body=await request.json();}catch{return Response.json({error:'Invalid request'},{status:400});}
 const targets=parseAlertTargets(body);if(!targets)return Response.json({error:'Invalid alert targets (maximum 200 per request)'},{status:400});
 try{return Response.json({quotes:await loadAlertPrices(targets),checkedAt:new Date().toISOString()},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Alert prices are temporarily unavailable'},{status:503});}
}
