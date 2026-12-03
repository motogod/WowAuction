export const locales=['zh-TW','en','ko'] as const;
export type Locale=typeof locales[number];
export const apiLocales:Record<Locale,string>={'zh-TW':'zh_TW',en:'en_US',ko:'ko_KR'};
export const intlLocales:Record<Locale,string>={'zh-TW':'zh-TW',en:'en-US',ko:'ko-KR'};
export type LocalizedItem=Partial<Record<Locale,{name:string;category?:string}>>;
export function parseLocale(value:unknown):Locale{return locales.includes(value as Locale)?value as Locale:'zh-TW';}
/** Flatten Blizzard's localized fields without changing numeric identity or gameplay values. */
export function localizeBlizzard(value:any,locale:Locale):any{
 if(Array.isArray(value))return value.map(v=>localizeBlizzard(v,locale));
 if(!value||typeof value!=='object')return value;
 if(Object.keys(value).some(key=>/^[a-z]{2}_[A-Z]{2}$/.test(key))){return value[apiLocales[locale]]??value.en_US??value.zh_TW??Object.values(value).find(v=>typeof v==='string')??'';}
 return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,localizeBlizzard(v,locale)]));
}
export function itemDisplayName(item:{name:string;english?:string;localized?:LocalizedItem},locale:Locale):string{
 return item.localized?.[locale]?.name||(locale==='zh-TW'?item.name:item.english||item.name);
}
export function localizedItemFields(raw:any):LocalizedItem{
 if(typeof raw?.name!=='object'||!raw.name)return {};
 return Object.fromEntries(locales.flatMap(locale=>{const name=raw.name[apiLocales[locale]];if(typeof name!=='string'||!name.trim())return [];const data=localizeBlizzard(raw,locale);return [[locale,{name,category:data.item_subclass?.name??data.item_class?.name??''}]];}));
}
