import type {Locale} from './locales';
export type QuestDetail={id:number;title:string;description:string;area:string;side:'alliance'|'horde'|null;minimumLevel:number|null;checkedAt:string;source:'forever';locale:Locale};
/** Only official quest fields; text is rendered as plain text, never upstream HTML. */
export function parseQuestDetail(raw:any,locale:Locale):QuestDetail{
 if(!Number.isSafeInteger(raw?.id)||raw.id<=0||typeof raw.title!=='string'||!raw.title.trim())throw Error('Invalid quest data');
 return {id:raw.id,title:raw.title.trim(),description:typeof raw.description==='string'?raw.description.replaceAll('\r\n','\n').trim():'',area:typeof raw.area?.name==='string'?raw.area.name:'',side:raw.requirements?.faction?.type==='HORDE'?'horde':raw.requirements?.faction?.type==='ALLIANCE'?'alliance':null,minimumLevel:Number.isInteger(raw.requirements?.min_character_level)&&raw.requirements.min_character_level>0?raw.requirements.min_character_level:null,checkedAt:new Date().toISOString(),source:'forever',locale};
}
