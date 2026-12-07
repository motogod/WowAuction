import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import type {ReputationReference} from './reputation';
let cached:{mtime:number;value:ReputationReference}|undefined;
export async function loadReputationReference():Promise<ReputationReference|undefined>{
 const file=path.join(process.cwd(),'.data/growth/reputation-reference.json');
 try{const info=await stat(file);if(!cached||cached.mtime!==info.mtimeMs){const value=JSON.parse(await readFile(file,'utf8'));if(value.version!==1||!Array.isArray(value.rewards)||!Array.isArray(value.vendors)||!value.official||typeof value.official!=='object')throw Error('Invalid reputation reference');cached={mtime:info.mtimeMs,value};}return cached.value;}
 catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return undefined;throw error;}
}
