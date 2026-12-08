import type {ReputationReward} from './reputation';
const normalize=(value:string)=>value.normalize('NFKC').trim().toLocaleLowerCase();
export function matchesReputationReward(item:Pick<ReputationReward,'id'|'name'|'english'>,query:string):boolean{
 const value=normalize(query);return !value||[item.name,item.english,String(item.id)].some(field=>normalize(field).includes(value));
}
/** Counts are per faction: a shared reward can legitimately match several factions. */
export function reputationSearchCounts(factions:{id:number;rewards:Pick<ReputationReward,'id'|'name'|'english'>[]}[],query:string){
 return new Map(factions.map(faction=>[faction.id,faction.rewards.filter(item=>matchesReputationReward(item,query)).length]));
}
