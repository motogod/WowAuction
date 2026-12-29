import {readFile,readdir,writeFile,rename} from 'node:fs/promises';
import sharp from 'sharp';
const races=JSON.parse(await readFile('src/data/equipment-character-races.json','utf8'));
const valid=new Set(races.filter(r=>r.classes.includes(1)).flatMap(r=>['arms','fury','protection'].map(spec=>`${r.id}-${spec}`)));
const assets={};
for(const file of (await readdir('public/equipment/actions')).sort()){
 if(!file.endsWith('.png'))continue;const id=file.slice(0,-4);if(!valid.has(id))throw Error(`Invalid action: ${id}`);
 const metadata=await sharp(`public/equipment/actions/${file}`).metadata();
 assets[id]={sheet:`/equipment/actions/${file}`,aspect:metadata.width/(metadata.height*2)};
}
const target='src/data/equipment-warrior-actions.json',temporary=`${target}.${process.pid}.tmp`;
await writeFile(temporary,JSON.stringify(assets,null,2)+'\n');await rename(temporary,target);
console.log(JSON.stringify({completed:Object.keys(assets).length,expected:valid.size}));
