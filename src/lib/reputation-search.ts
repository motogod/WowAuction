import type {ReputationReward} from './reputation';
import {matchesItemSearch} from './item-search';
export function matchesReputationReward(item:Pick<ReputationReward,'id'|'name'|'english'>,query:string):boolean{
 return matchesItemSearch({name:item.name,english:item.english,itemId:item.id},query);
}
/** Counts are per faction: a shared reward can legitimately match several factions. */
export function reputationSearchCounts(factions:{id:number;rewards:Pick<ReputationReward,'id'|'name'|'english'>[]}[],query:string){
 return new Map(factions.map(faction=>[faction.id,faction.rewards.filter(item=>matchesReputationReward(item,query)).length]));
}
