import {readFile,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const growth=JSON.parse(await readFile(path.join(root,'.data/growth/catalog.json'),'utf8'));
const recipeDir=path.join(root,'.data/recipe-cache/tw');
const itemDir=path.join(root,'.data/multilang-cache');
const output=path.join(root,'src/data/recipe-book-reagents.json');
const recipesByName=new Map();
for(const file of await readdir(recipeDir)){
 if(!/^forever-_data_wow_recipe_\d+\.json$/.test(file))continue;
 const recipe=JSON.parse(await readFile(path.join(recipeDir,file),'utf8')).data;
 if(recipe.crafted_item||!recipe.reagents?.length||!recipe.name)continue;
 const list=recipesByName.get(recipe.name)??[];
 list.push(recipe);recipesByName.set(recipe.name,list);
}
const result={};let ambiguous=0,missing=0;
for(const book of growth.items.filter(item=>item.c===9&&item.sc===8)){
 let item,multilang=false;
 try{item=JSON.parse(await readFile(path.join(itemDir,`forever-_data_wow_item_${book.id}.json`),'utf8')).data;multilang=true;}
 catch(error){
  if(error.code!=='ENOENT')throw error;
  try{item=JSON.parse(await readFile(path.join(recipeDir,`forever-_data_wow_item_${book.id}.json`),'utf8')).data;}
  catch(inner){if(inner.code==='ENOENT'){missing++;continue;}throw inner;}
 }
 const names=item.preview_item?.spells?.map(entry=>multilang?entry.spell?.name?.zh_TW:entry.spell?.name).filter(Boolean)??[];
 const matches=[...new Set(names.flatMap(name=>recipesByName.get(name)??[]))];
 if(matches.length!==1){if(matches.length>1)ambiguous++;else missing++;continue;}
 const recipe=matches[0];
 if(!recipe.reagents.every(entry=>Number.isSafeInteger(entry.reagent?.id)&&Number.isSafeInteger(entry.quantity)&&entry.quantity>0))continue;
 result[book.id]={recipeId:recipe.id,reagents:recipe.reagents.map(entry=>({id:entry.reagent.id,name:entry.reagent.name,quantity:entry.quantity}))};
}
await writeFile(output,`${JSON.stringify(Object.fromEntries(Object.entries(result).sort(([a],[b])=>Number(a)-Number(b))),null,2)}\n`);
console.log(JSON.stringify({matched:Object.keys(result).length,ambiguous,missing,output},null,2));
