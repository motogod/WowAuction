import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import type {ReputationQuestRows} from './reputation-quest-rows';

let cached:{mtime:number;rows:ReputationQuestRows}|undefined;
export async function loadReputationQuests():Promise<ReputationQuestRows|undefined>{
 try{const file=path.join(process.cwd(),'.data/growth/reputation-quests.json'),info=await stat(file);if(!cached||cached.mtime!==info.mtimeMs){const value=JSON.parse(await readFile(file,'utf8'));if(value.version!==1||!value.factions)throw Error('Invalid reputation quests');cached={mtime:info.mtimeMs,rows:value.factions};}return cached.rows;}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return;throw error;}
}
