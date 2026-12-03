export const itemQualityNames={POOR:'粗糙',COMMON:'普通',UNCOMMON:'優良',RARE:'精良',EPIC:'史詩',LEGENDARY:'傳說',ARTIFACT:'神器',HEIRLOOM:'傳家寶'} as const;
export type ItemQuality=keyof typeof itemQualityNames;
export function parseItemQuality(value:unknown):ItemQuality|null{return typeof value==='string'&&Object.hasOwn(itemQualityNames,value)?value as ItemQuality:null;}
// Game colors on dark surfaces; deeper equivalents keep colored text readable on light surfaces.
export const itemQualityColors:Record<ItemQuality,{light:string;dark:string}>={
 POOR:{light:'#62676d',dark:'#9d9d9d'},COMMON:{light:'#ffffff',dark:'#ffffff'},
 UNCOMMON:{light:'#157a29',dark:'#1eff00'},RARE:{light:'#0763c4',dark:'#0070dd'},
 EPIC:{light:'#9232cf',dark:'#a335ee'},LEGENDARY:{light:'#ad5000',dark:'#ff8000'},
 ARTIFACT:{light:'#8e642c',dark:'#e6cc80'},HEIRLOOM:{light:'#087797',dark:'#00ccff'}
};
