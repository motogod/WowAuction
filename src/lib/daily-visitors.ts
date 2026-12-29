import {createHash} from 'node:crypto';
import {mkdir,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {db} from './db';

export function visitorDay(now=Date.now()){
 return new Date(now+8*3600000).toISOString().slice(0,10);
}
export function eligibleVisitor(headers:Headers){
 const ua=headers.get('user-agent')??'';
 return headers.get('sec-fetch-site')==='same-origin' &&
  /Mozilla\/5\.0/i.test(ua) &&
  !/bot|crawl|spider|slurp|scrap|headless|selenium|playwright|puppeteer|lighthouse|preview|monitor|facebookexternalhit|openai|chatgpt|anthropic|claude|perplexity|gpt-user|google-extended|bytespider|amazonagent|ai2bot|cohere|duckassist|gemini|mistral|deepseek/i.test(ua) &&
  !/prefetch|prerender/i.test([headers.get('purpose'),headers.get('sec-purpose')].join(' '));
}
export async function dailyVisitors(browserId?:string){
 const day=visitorDay();
 const key=browserId?createHash('sha256').update(day+browserId.toLowerCase()).digest('hex'):null;
 if(process.env.STORAGE_DRIVER==='file'||(process.env.NODE_ENV==='development'&&process.env.DEV_REMOTE_API_ORIGIN)){
  const dir=path.join(process.cwd(),'.data','daily-visitors',day);
  await mkdir(dir,{recursive:true});
  if(key)await writeFile(path.join(dir,key),'',{flag:'wx'}).catch(error=>{if(error.code!=='EEXIST')throw error;});
  else return (await readdir(dir)).filter(name=>/^[a-f0-9]{64}$/.test(name)).length;
 }else{
  const sql=db();
  if(key)await sql`INSERT INTO daily_visitors(visit_day,visitor_hash) VALUES(${day},${key}) ON CONFLICT DO NOTHING`;
  else return (await sql`SELECT count(*)::int AS total FROM daily_visitors WHERE visit_day=${day}`)[0].total as number;
 }
}
