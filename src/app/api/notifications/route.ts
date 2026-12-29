import {after} from 'next/server';
import {flushDiscordOutbox} from '@/lib/discord-delivery';
import {cookies} from 'next/headers';
import {ANONYMOUS_COOKIE,newAnonymousToken,validAnonymousToken,anonymousTokenHash,parseServerAlertItems,updateAnonymousAlerts,type AlertAction} from '@/lib/anonymous-alerts';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 // Credentials are HttpOnly and same-site; require a same-origin JSON request as well.
 // Behind Caddy, request.url may point to the internal HTTP listener.
 const site=new URL(process.env.APP_URL||request.url);
 const origin=request.headers.get('origin');
 if((origin!==null&&origin!==site.origin)||request.headers.get('sec-fetch-site')==='cross-site')return Response.json({error:'Forbidden'},{status:403});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return Response.json({error:'JSON required'},{status:415});
 let body:any;
 try{const raw=await request.text();if(raw.length>256000)return Response.json({error:'Request too large'},{status:413});body=JSON.parse(raw);}catch{return Response.json({error:'Invalid JSON'},{status:400});}
 let action:AlertAction;
 if(body?.action==='sync'){
  const items=parseServerAlertItems(body.items);if(!items)return Response.json({error:'Invalid reminders (maximum 200)'},{status:400});action={action:'sync',items};
 }else if(body?.action==='check'||body?.action==='clear')action={action:body.action};
 else if(body?.action==='delete'&&typeof body.id==='string'&&body.id.length>0&&body.id.length<=500)action={action:'delete',id:body.id};
 else if(body?.action==='read'&&(body.id===undefined||typeof body.id==='string'&&body.id.length<=500))action={action:'read',id:body.id};
 else return Response.json({error:'Invalid action'},{status:400});
 try{
  const jar=await cookies(),saved=jar.get(ANONYMOUS_COOKIE)?.value;
  const token=validAnonymousToken(saved)?saved:newAnonymousToken();
  const result=await updateAnonymousAlerts(anonymousTokenHash(token),action);
  jar.set(ANONYMOUS_COOKIE,token,{httpOnly:true,sameSite:'lax',secure:site.protocol==='https:',path:'/',maxAge:365*24*60*60});
  after(async()=>{try{await flushDiscordOutbox(3);}catch{console.error('Discord delivery queue unavailable');}});
  return Response.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Notification service temporarily unavailable'},{status:503});}
}
