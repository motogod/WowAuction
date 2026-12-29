import reference from '../data/reputation-item-names.json';
import type {Locale} from './locales';
type Names=Partial<Record<Locale,string>>;
const names=reference.items as Record<string,{names:Names}>;
/** Only accept names in the requested script before falling back to English. */
export function reputationItemName(id:number,locale:Locale,candidates:(string|undefined)[],english:string){
 const valid=(value:string|undefined):value is string=>!!value?.trim()&&value!=='中文名稱待補齊'&&!/^(物品|Item)\s*#/.test(value)&&(locale==='zh-TW'?/[\u3400-\u9fff]/.test(value):locale==='ko'?/[\uac00-\ud7af]/.test(value):/[a-z]/i.test(value));
 return [...candidates,names[id]?.names[locale]].find(valid)??names[id]?.names.en??english;
}
