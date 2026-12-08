import type {QuestItemReference} from './quest-item-reference';
import type {Locale} from './locales';
export type QuestDetail={schemaVersion?:number;itemReference?:QuestItemReference;rewards?:{experience:number|null;money:number|null;reputations:{id:number;name:string;value:number}[]};id:number;title:string;description:string;area:string;side:'alliance'|'horde'|null;minimumLevel:number|null;checkedAt:string;source:'forever';locale:Locale};
/** Only official quest fields; text is rendered as plain text, never upstream HTML. */
export function parseQuestDetail(raw:any,locale:Locale):QuestDetail{
 if(!Number.isSafeInteger(raw?.id)||raw.id<=0||typeof raw.title!=='string'||!raw.title.trim())throw Error('Invalid quest data');
 const positive=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)&&value>0?value:null;
 return {rewards:{experience:positive(raw.rewards?.experience),money:positive(raw.rewards?.money?.value),reputations:(Array.isArray(raw.rewards?.reputations)?raw.rewards.reputations:[]).filter((entry:any)=>Number.isSafeInteger(entry.reward?.id)&&entry.reward.id>0&&typeof entry.reward?.name==='string'&&positive(entry.value)!==null).map((entry:any)=>({id:entry.reward.id,name:entry.reward.name,value:entry.value}))},id:raw.id,title:raw.title.trim(),description:typeof raw.description==='string'?raw.description.replaceAll('\r\n','\n').trim():'',area:typeof raw.area?.name==='string'?raw.area.name:'',side:raw.requirements?.faction?.type==='HORDE'?'horde':raw.requirements?.faction?.type==='ALLIANCE'?'alliance':null,minimumLevel:Number.isInteger(raw.requirements?.min_character_level)&&raw.requirements.min_character_level>0?raw.requirements.min_character_level:null,checkedAt:new Date().toISOString(),source:'forever',locale};
}
