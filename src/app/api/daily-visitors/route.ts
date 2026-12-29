import {dailyVisitors,eligibleVisitor} from '@/lib/daily-visitors';

export async function POST(request:Request){
 if(!eligibleVisitor(request.headers))return new Response(null,{status:403});
 const id=request.headers.get('x-visitor-id');
 if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return new Response(null,{status:400});
 try{
  await dailyVisitors(id);
  return new Response(null,{status:204});
 }catch{return new Response(null,{status:503});}
}
export async function GET(){
 try{
  return Response.json({count:await dailyVisitors()},{headers:{'Cache-Control':'private, no-store'}});
 }catch{return new Response(null,{status:503});}
}
