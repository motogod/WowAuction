import {readFile} from 'node:fs/promises';
import path from 'node:path';
import type {CraftRecipe} from './crafting';
/** Both sync jobs request the same official item endpoint; reuse their newest matching response. */
export async function cachedRecipeBookItem(id:number,region:string,source:CraftRecipe['source'],maxAge=Infinity):Promise<Record<string,any>|null>{
 const files=[path.join(process.cwd(),'.data','multilang-cache',`${source}-_data_wow_item_${id}.json`),path.join(process.cwd(),'.data','recipe-cache',region,`${source}-_data_wow_item_${id}.json`)];
 let newest:{at:number;data:Record<string,any>}|undefined;
 for(const file of files){
  try{const value=JSON.parse(await readFile(file,'utf8'));if(value.data?.id===id&&Number.isFinite(value.at)&&Date.now()-value.at<maxAge&&(!newest||value.at>newest.at))newest=value;}
  catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;}
 }
 return newest?.data??null;
}
