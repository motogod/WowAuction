import reference from '../data/dungeon-source-reference.json';
/** Item/NPC pairs corroborate existing drops; names alone never assign an instance. */
type DropSource={t?:string;npc?:number;inst?:number;boss?:boolean;n?:string;[key:string]:unknown};
const creatures=new Map<string,typeof reference.creatures>();
for(const group of reference.creatures)for(const id of group.items){
 const key=`${id}:${group.npc}`,entries=creatures.get(key)??[];
 entries.push(group);creatures.set(key,entries);
}
export function resolveDungeonCreatureSource(row:DropSource,itemId:number){
 if(row.t!=='drop'||!Number.isSafeInteger(row.npc))return null;
 const candidates=creatures.get(`${itemId}:${row.npc}`)??[];
 const matches=candidates.filter(group=>row.inst===undefined||row.inst===group.instanceId);
 if(new Set(matches.map(group=>group.instanceId)).size!==1)return null;
 const group=matches[0];
 return {instanceId:group.instanceId,english:group.english,zhTW:group.zhTW,reference:reference.source};
}
