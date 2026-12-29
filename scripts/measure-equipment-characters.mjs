// Measures where the drawn figure sits inside each sprite cell, so the page can scale every sheet to the same on-screen size.
// Output: src/data/equipment-character-bounds.json, keyed by sheet URL, then by gender row; values are fractions of one cell.
// Re-run after adding or replacing sprite sheets: node scripts/measure-equipment-characters.mjs
import {readFile,writeFile,rename} from 'node:fs/promises';
import sharp from 'sharp';
const walk=JSON.parse(await readFile('src/data/equipment-character-assets.json','utf8'));
const actions=JSON.parse(await readFile('src/data/equipment-warrior-actions.json','utf8'));
// [url, columns, rows, which rows hold the male and female color poses]
const sheets=[
 ...Object.values(walk).map(url=>[url,4,4,{male:[0],female:[1]}]),
 ...Object.values(actions).map(entry=>[entry.sheet,8,4,{male:[0],female:[1]}]),
 ['/equipment/warrior-walk-atlas.png',4,2,{female:[0,1]}],
];
const ALPHA=48,round=n=>Math.round(n*1000)/1000,bounds={};
for(const [url,columns,rows,genders]of sheets){
 const {data,info}=await sharp(`public${url}`).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const cellW=info.width/columns,cellH=info.height/rows;bounds[url]={};
 for(const [gender,gRows]of Object.entries(genders)){
  let top=1,bottom=0,left=1,right=0;
  for(const row of gRows)for(let column=0;column<columns;column++){
   const x0=Math.round(column*cellW),y0=Math.round(row*cellH),x1=Math.round((column+1)*cellW),y1=Math.round((row+1)*cellH);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    if(data[(y*info.width+x)*4+3]<ALPHA)continue;
    const fx=(x-x0)/(x1-x0),fy=(y-y0)/(y1-y0);
    if(fy<top)top=fy;if(fy>bottom)bottom=fy;if(fx<left)left=fx;if(fx>right)right=fx;
   }
  }
  bounds[url][gender]={top:round(top),bottom:round(bottom),left:round(left),right:round(right)};
 }
}
const target='src/data/equipment-character-bounds.json',temporary=`${target}.${process.pid}.tmp`;
await writeFile(temporary,JSON.stringify(bounds,null,1)+'\n');await rename(temporary,target);
const heights=Object.values(bounds).flatMap(g=>Object.values(g).map(b=>b.bottom-b.top));
console.log(JSON.stringify({sheets:Object.keys(bounds).length,minHeight:round(Math.min(...heights)),maxHeight:round(Math.max(...heights))}));
