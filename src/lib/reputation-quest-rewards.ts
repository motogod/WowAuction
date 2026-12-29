import type {CraftItem} from './crafting';
import type {ReputationReward} from './reputation';
export type QuestRewardRow={id:number;title:string;factionId:number;minValue:number;maxValue:number|null;minimumLevel:number;level:number;repeatable:boolean;classMask:number;raceMask:number;skillId:number;skillValue:number;previousQuestId:number;conditionId:number;costItems:{id:number;quantity:number}[];fixedRewards:{id:number;quantity:number}[];choiceRewards:{id:number;quantity:number}[];starters:{id:number;name:string;zhTW?:string}[];enders:{id:number;name:string;zhTW?:string}[];confirmed:boolean};
export type ReputationQuestRewardReference={version:number;source:{name:string;url:string;revision:string};quests:QuestRewardRow[];itemNames?:Record<string,Partial<Record<'zh-TW'|'en'|'ko',string>>>};
export type ReputationRewardQuest=Omit<QuestRewardRow,'costItems'|'fixedRewards'|'choiceRewards'|'starters'|'enders'>&{minRank:number;maxRank:number;choice:boolean;quantity:number;costItems:{item:CraftItem;quantity:number}[];starters:{id:number;name:string}[];enders:{id:number;name:string}[];sourceUrl:string;questUrl:string};
const thresholds=[-42000,-6000,-3000,0,3000,9000,21000,42000];
export function rankForReputation(value:number){let result=0;for(let rank=0;rank<thresholds.length;rank++)if(value>=thresholds[rank])result=rank;return result;}
export function questRewardAvailableRanks(routes:ReputationRewardQuest[]){return [...new Set(routes.flatMap(route=>Array.from({length:Math.max(0,route.maxRank-route.minRank+1)},(_,i)=>route.minRank+i)))].sort((a,b)=>a-b);}
export type ReputationRewardSource='all'|'vendor'|'quest';
export function rewardHasSource(item:ReputationReward,source:ReputationRewardSource){if(source==='all')return true;return source==='quest'?!!item.questRewards?.length:!!item.vendorOffer;}
export function rewardAtRank(item:ReputationReward,rank:number){return item.rank===rank||!!item.questRewards?.some(route=>rank>=route.minRank&&rank<=route.maxRank);}
export function visibleReputationFactions<T extends {rewards:ReputationReward[]}>(factions:T[],includeReferences:boolean){return factions.map(faction=>({...faction,rewards:faction.rewards.filter(item=>includeReferences||!item.questReferenceOnly)})).filter(faction=>faction.rewards.length>0);}
