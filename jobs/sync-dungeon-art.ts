import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
// Public game artwork and exact roster/portrait associations from ForeverDB's instance pages.
const root=process.cwd(),catalog=JSON.parse(await readFile(path.join(root,'.data/growth/catalog.json'),'utf8'));
const previous=JSON.parse(await readFile(path.join(root,'.data/growth/dungeon-art.json'),'utf8').catch(()=>'{"instances":{}}'));
const output:Record<string,{background?:string;portraits:Record<string,string>;source:string}>={};
const decode=(s:string)=>s.replace(/&#(?:x([a-f0-9]+)|(\d+));/gi,(_,hex,dec)=>String.fromCodePoint(parseInt(hex??dec,hex?16:10))).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'");
await mkdir(path.join(root,'public/dungeons'),{recursive:true});
async function download(url:string,file:string){const response=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))return false;const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>3000000)throw Error('Artwork exceeds size limit');await writeFile(path.join(root,'public',file),bytes);return true;}
const dungeons=catalog.dungeons.filter((d:any)=>['classic','forever'].includes(d.status));
for(let i=0;i<dungeons.length;i+=4)await Promise.all(dungeons.slice(i,i+4).map(async(d:any)=>{
 const source=`https://foreverdb.net/dungeon/${d.id}`,entry:{background?:string;portraits:Record<string,string>;source:string;portraitSources?:Record<string,unknown>}={...previous.instances?.[d.id],portraits:{...previous.instances?.[d.id]?.portraits},source};
 if(Number.isSafeInteger(d.img)){const file=`dungeons/instance-${d.id}.webp`;if(await download(`https://foreverdb.net/img/loading/${d.img}-sm.webp`,file))entry.background=`/${file}`;}
 const response=await fetch(source,{signal:AbortSignal.timeout(25000)});if(response.ok){const html=await response.text();for(const match of html.matchAll(/<img\s+[^>]*src="(\/img\/npcs\/(\d+)\.webp)"[^>]*alt="([^"]+)"/g)){
  const name=decode(match[3]);if(!d.bosses?.includes(name))continue;
  const file=`dungeons/portrait-${match[2]}.webp`;if(await download(`https://foreverdb.net${match[1]}`,file))if(!entry.portraits[name]?.includes('/headshot-'))entry.portraits[name]=`/${file}`;
 }}
 output[d.id]=entry;console.log(d.id,d.n,!!entry.background,Object.keys(entry.portraits).length);
}));
await writeFile(path.join(root,'.data/growth/dungeon-art.json'),JSON.stringify({version:1,checkedAt:new Date().toISOString(),source:'https://foreverdb.net/dungeons',instances:output}));
await writeFile(path.join(root,'public/dungeons/NOTICE.txt'),'Game artwork: Blizzard Entertainment. Source: ForeverDB.net dungeon pages and loading/NPC images.\nhttps://foreverdb.net/about#data-sources-and-licences\nParsed roster-to-portrait associations retain ForeverDB attribution (GPL-3.0). See .data/growth/dungeon-art.json for source URLs.\n');
