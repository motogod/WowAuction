import type {Faction,Market,ServerType} from './model';
export const serverTypeNames:Record<ServerType,string>={pvp:'PvP',pve:'PvE',hardcore:'專家模式',rp:'RP',rppvp:'RP-PvP',unknown:'尚未分類'};
export const factionNames:Record<Faction,string>={alliance:'聯盟',horde:'部落',neutral:'中立（黑水灣）'};
// Community identification of the client auction-house IDs, not the ruleset request URL.
// https://us.forums.blizzard.com/en/blizzard/t/60822/2
const groups:{ids:number[];type:ServerType}[]=[{ids:[110,113,116],type:'pvp'},{ids:[111,114,117],type:'pve'},{ids:[112,115,118],type:'hardcore'},{ids:[119,120,121],type:'rp'},{ids:[123,124,125],type:'rppvp'}];
export function classifyMarket(market:Market):Market{
 const match=/^([a-z]{2})-house-(\d+)$/.exec(market.id);
 if(!match)return {...market,serverType:market.serverType??'unknown'};
 const group=groups.find(g=>g.ids.includes(Number(match[2])));
 const serverType=group?.type??'unknown';
 const faction=group?(['alliance','horde','neutral'] as const)[group.ids.indexOf(Number(match[2]))]:market.faction;
 const region=({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'} as Record<string,string>)[match[1]]??match[1].toUpperCase();
 return {...market,serverType,faction,label:`${region}・${serverTypeNames[serverType]}・${factionNames[faction]}`};
}
export function switchMarket(markets:Market[],current:Market|undefined,change:{serverType?:ServerType;faction?:Faction}):Market|undefined{
 const region=current?.id.split('-')[0]??'tw';
 markets=markets.filter(m=>m.id.startsWith(`${region}-`)&&supportedServerTypes(region).includes(m.serverType??'unknown'));
 const serverType=change.serverType??current?.serverType;
 const faction=change.faction??current?.faction;
 return markets.find(m=>m.serverType===serverType&&m.faction===faction)??markets.find(m=>m.serverType===serverType);
}
export function selectableMarkets(markets:Market[],current?:Market):Market[]{
 const region=current?.id.split('-')[0];
 return markets.filter(m=>(!region||m.id.split('-')[0]===region)&&supportedServerTypes(m.id.split('-')[0]).includes(m.serverType??'unknown'));
}

export const regions=['tw','us','eu','kr'] as const;
export type Region=typeof regions[number];
export function supportedServerTypes(region:string):ServerType[]{return region==='us'||region==='eu'?['pvp','pve','rp','rppvp']:['pvp','pve'];}
export function switchRegion(markets:Market[],current:Market|undefined,region:Region):Market{
 const type=current?.serverType&&supportedServerTypes(region).includes(current.serverType)?current.serverType:'pvp';
 const faction=current?.faction??'alliance';
 const found=markets.find(m=>m.id.startsWith(`${region}-`)&&m.serverType===type&&m.faction===faction);
 const group=groups.find(g=>g.type===type)!,id=group.ids[(['alliance','horde','neutral'] as const).indexOf(faction)];
 return found??classifyMarket({id:`${region}-house-${id}`,label:'',faction});
}
/** Normalize old shared URLs/preferences without changing stored watch/alert markets. */
export function normalizeMarketId(id:string):string{
 const match=/^(tw|us|eu|kr)-house-\d+$/.exec(id);if(!match)return id;
 const current=classifyMarket({id,label:'',faction:'alliance'});
 return supportedServerTypes(match[1]).includes(current.serverType??'unknown')?id:switchRegion([],current,match[1] as Region).id;
}
