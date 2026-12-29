import {readFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
const races=JSON.parse(await readFile('src/data/equipment-character-races.json','utf8'));
const actionMode=process.argv.includes('--warrior-actions');
const assets=JSON.parse(await readFile(actionMode?'src/data/equipment-warrior-actions.json':'src/data/equipment-character-assets.json','utf8'));
const wanted=actionMode?races.filter(r=>r.classes.includes(1)).flatMap(r=>['arms','fury','protection'].map(spec=>`${r.id}-${spec}`)):races.flatMap(r=>r.classes.map(c=>`${r.id}-${c}`));
const missing=wanted.filter(key=>!assets[key]);
const errors=[];
for(const [key,entry]of Object.entries(assets)){
 const src=typeof entry==='string'?entry:entry.sheet;
 if(!wanted.includes(key)){errors.push(`${key}: invalid race/class`);continue;}
 try{
  const image=sharp(`public${src}`),meta=await image.metadata();
  if(!meta.width||!meta.height||Math.abs(meta.width/meta.height-(actionMode?entry.aspect*2:2/3))>.01)errors.push(`${key}: incorrect cell aspect ratio`);
  if(!actionMode&&(meta.width%4||meta.height%4))errors.push(`${key}: unequal grid dimensions`);
  if(!meta.hasAlpha)errors.push(`${key}: no transparency`);
  const stats=await image.stats();if(stats.channels.at(-1).min!==0)errors.push(`${key}: no fully transparent pixels`);
  const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const rowChroma=[0,0,0,0],rowPixels=[0,0,0,0];
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const offset=(y*info.width+x)*4;if(data[offset+3]<200)continue;
   const row=Math.min(3,Math.floor(y/(info.height/4))),rgb=[data[offset],data[offset+1],data[offset+2]];
   rowChroma[row]+=Math.max(...rgb)-Math.min(...rgb);rowPixels[row]++;
  }
  for(let row=0;row<4;row++)if(rowPixels[row]<info.width*info.height*.01)errors.push(`${key}: empty character row ${row+1}`);
  for(const row of [2,3])if(rowChroma[row]/Math.max(1,rowPixels[row])>8)errors.push(`${key}: ink row ${row+1} contains color`);
 }catch(e){errors.push(`${key}: ${e.message}`);}
}
console.log(JSON.stringify({expected:wanted.length,completed:Object.keys(assets).length,missing,errors},null,2));
if(errors.length||missing.length)process.exitCode=1;
