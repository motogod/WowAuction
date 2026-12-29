import dungeonReferences from '../data/boss-image-reference.json';
import raidReferences from '../data/raid-boss-image-reference.json';
const references=[...dungeonReferences,...raidReferences];
const imageHosts=new Set(['wow.gg','mmonster.co','www.mmonster.co','urgametips.com','www.urgametips.com','cdn.mobalytics.gg','www.warcrafttavern.com','warcrafttavern.com']);
const instanceNames:Record<string,string[]>={
 "Ahn'Qiraj Temple":["Temple of Ahn'Qiraj"],
 'The Hall of Thanes':['Hall of Thanes'],
 'Deadmines':['The Deadmines'],
 'The Stockade':['Stormwind Stockade'],
 'Sunken Temple':["Temple of Atal'Hakkar"],
 'Scarlet Monastery':['Scarlet Monastery - Graveyard','Scarlet Monastery - Library','Scarlet Monastery - Armory','Scarlet Monastery - Cathedral'],
 'Dire Maul':['Dire Maul - East','Dire Maul - West','Dire Maul - North'],
 'Blackrock Spire':['Lower Blackrock Spire','Upper Blackrock Spire'],
};
const newInstances=new Set(['Hall of Thanes','Ruins of Lordaeron','Excavation Site: Wetlands','City of Dalaran','The Drowned City',"Krol'dok Stronghold",'Alcaz Prison','Blackmaw Hold',"Shaper's Terrace"]);
const inInstance=(row:{dungeon_en:string},english:string)=>(instanceNames[english]??[english]).includes(row.dungeon_en);
const bossNames:Record<string,string>={"C'thun":"C'Thun",'Magmatus':'Infurnus','The Baron':'The Butcher','Arcanic Enigma':'Mana Elemental','Deathless Marrow':'Deathless Guardians','Overlord Mugg':'Overseer Mugg','War Handler Ashka':'Handler Ashka'};
/** Match within the same instance. An explicit NPC ID takes priority over a display name. */
export function supplementalBossImage(dungeonEnglish:string,bossEnglish:string,key:string){
 const name=bossNames[bossEnglish]??bossEnglish;
 const npc=/^npc:(\d+)$/.exec(key);
 const matches=references.filter(row=>inInstance(row,dungeonEnglish)&&(npc?row.npc_id===Number(npc[1]):row.boss_en===name));
 if(matches.length!==1)return;
 const row=matches[0];if(!row.verified||!row.imageUrl)return;
 try{const url=new URL(row.imageUrl);if(url.protocol!=='https:'||!imageHosts.has(url.hostname)||url.username||url.password)return;}catch{return;}
 return row.imageUrl;
}

/** Join an existing named roster entry to its corroborated NPC drop card; never create a boss. */
export function matchesReferencedBoss(dungeonEnglish:string,bossEnglish:string,npcId:number){
 const name=bossNames[bossEnglish]??bossEnglish;
 return references.some(row=>newInstances.has(row.dungeon_en)&&inInstance(row,dungeonEnglish)&&row.boss_en===name&&row.npc_id===npcId);
}
