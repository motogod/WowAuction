import {readFile,writeFile,copyFile} from 'node:fs/promises';
const file='.data/growth/dungeon-art.json',art=JSON.parse(await readFile(file,'utf8')),catalog=JSON.parse(await readFile('.data/growth/catalog.json','utf8'));
await copyFile(file,'.migration-runtime/dungeon-art-before-headshots.json');
const names=new Set<string>();for(const d of catalog.dungeons)if(art.instances[d.id])for(const name of d.bosses??[])names.add(name);
const portraits=new Map<string,{file:string;url:string}>();
const rows=[...names];
for(let i=0;i<rows.length;i+=6)await Promise.all(rows.slice(i,i+6).map(async name=>{
 const slug=name.toLowerCase().replace(/[^a-z0-9]/g,'');if(!slug)return;
 const url=`https://wow.zamimg.com/images/wow/journal/ui-ej-boss-${slug}.png`;
 try{const head=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(12000)});if(!head.ok||!head.headers.get('content-type')?.startsWith('image/'))return;
 const response=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!response.ok)return;const buffer=Buffer.from(await response.arrayBuffer());if(buffer.length>1500000)return;
 const file=`/dungeons/headshot-${slug}.png`;await writeFile(`public${file}`,buffer);portraits.set(name,{file,url});
 }catch(error){console.warn(name,error instanceof Error?error.message:String(error));}
}));
for(const d of catalog.dungeons){const entry=art.instances[d.id];if(!entry)continue;entry.portraitSources??={};for(const name of d.bosses??[]){const portrait=portraits.get(name);if(portrait){entry.portraits[name]=portrait.file;entry.portraitSources[name]={url:portrait.url,type:'journal-headshot',checkedAt:new Date().toISOString()};}}}
art.checkedAt=new Date().toISOString();await writeFile(file,JSON.stringify(art));console.log(JSON.stringify({checked:rows.length,headshots:portraits.size,allPortraits:Object.values(art.instances).reduce((n:any,e:any)=>n+Object.keys(e.portraits).length,0)}));
