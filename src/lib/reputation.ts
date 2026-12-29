import {reputationItemName} from './reputation-item-name';
import {rankForReputation,questRewardAvailableRanks,type ReputationQuestRewardReference,type ReputationRewardQuest} from './reputation-quest-rewards';
import vendorReference from '../data/reputation-vendor-reference.json';
import {equipmentType} from './equipment-types';
import {mergeReputationQuests,type ReputationQuestRows} from './reputation-quest-rows';
import {questSources,type QuestSource} from './acquisition';
import {reputationEarning} from './reputation-earning';
import type {Locale} from './locales';
import {itemDisplayName} from './locales';
import type {ItemMetadata} from './storage';
import type {GrowthCatalog} from './growth-catalog';
import type {ItemQuality} from './item-quality';
export const reputationRanks=['Hated','Hostile','Unfriendly','Neutral','Friendly','Honored','Revered','Exalted'] as const;
export const reputationRankNames=['仇恨','敵對','不友善','中立','友善','尊敬','崇敬','崇拜'];
const factionNames:Record<number,string>={2747:'樹皮地穴',2799:'塞拉摩遠征軍',2798:'暗矛劫掠者',2758:'夜爪德魯伊',2819:'看守者',2827:'火線',2765:'海加爾守護者',2586:'艾澤拉斯貿易協會',2587:'杜洛塔物資流通',69:'達納蘇斯',54:'諾姆瑞根流亡者',47:'鐵爐堡',72:'暴風城',890:'銀翼哨兵',730:'雷矛衛隊',509:'阿拉索聯軍',530:'暗矛食人妖',76:'奧格瑪',81:'雷霆崖',68:'幽暗城',729:'霜狼氏族',510:'污染者',889:'戰歌先遣隊',21:'藏寶海灣',577:'永望鎮',369:'加基森',470:'棘齒城',469:'聯盟',529:'銀色黎明',87:'血帆海盜',910:'諾茲多姆的子嗣',609:'塞納里奧議會',909:'暗月馬戲團',2787:'陶土議會',92:'吉爾吉斯半人馬',67:'部落',749:'海達希亞水元素',2740:'祈倫托',93:'瑪格拉姆半人馬',349:'拉文霍德',809:'辛德拉',70:'辛迪加',59:'瑟銀兄弟會',576:'木喉要塞',471:'蠻錘部族',589:'冬刃豹訓練師',270:'贊達拉部族'};
// Main-city racial reputations are outside the current item-reward browsing scope.
// Keep the upstream records intact; this policy is independent of reward count and locale.
const hiddenRacialReputations=new Set([69,54,47,72,530,76,81,68]);
const qualityKeys:ItemQuality[]=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'];
export type ReputationReference={version:1;relatedRewards?:{factionId:number;itemId:number;vendorId:number;currencyId:number;quantity:number;source:string;checkedAt:string}[];reviewIds?:number[];source:{name:string;url:string;revision:string};rewards:{factionId:number;itemId:number;rank:number;vendorIds:number[];price:number;priceQuantity:number;conditionIds:number[]}[];vendors:{id:number;name:string;localized?:Record<string,string>;zone:string;coordinates:string;confirmed:boolean}[];official:Record<string,{source:'forever'|'classic1x';checkedAt:number;purchasePrice?:number;purchaseQuantity?:number;localized?:Record<string,string>}>};
export type ReputationReward={questRewards?:ReputationRewardQuest[];questReferenceOnly?:boolean;availableRanks?:number[];bagSlots?:number;vendorOffer?:boolean;vendorIds?:number[];vendorNames?:string[];vendorReference?:boolean;standingReference?:boolean;exchange?:{name:string;quantity:number};equipmentType?:{id:string;label:string};id:number;name:string;english:string;icon:string;fallbackIcon:string;quality:ItemQuality;level:number|null;requiredLevel:number|null;rank:number;category:'equipment'|'recipe'|'other';categoryName:string;origin:'reward'|'requirement'|'vendor'|'quest';confirmed:boolean;rankReference:boolean;needsReview:boolean;purchasePrice:number|null;purchaseQuantity:number;priceReference:boolean};
export type ReputationQuest=QuestSource&{points:number|null;repeatableTurnIn?:boolean};
export type ReputationFaction={quests?:ReputationQuest[];questCount?:number;earning?:string[];id:number;name:string;english:string;side:'alliance'|'horde'|'neutral';rewards:ReputationReward[];vendors:{id:number;name:string;zone:string;coordinates:string;confirmed:boolean}[]};
export type ReputationData={factions:ReputationFaction[];checkedAt:string;build:string};
export function buildReputations(catalog:GrowthCatalog,metadata:ItemMetadata[],locale:Locale,reference?:ReputationReference,questCatalog?:ReputationQuestRows,questReference?:ReputationQuestRewardReference):ReputationData{
 const local=new Map(metadata.map(item=>[item.id,item])),raw=new Map(catalog.items.map(item=>[item.id,item]));
 const factions:ReputationFaction[]=catalog.reputations.filter(faction=>!hiddenRacialReputations.has(faction.id)).map(faction=>{
  const rewards=new Map<number,ReputationReward>();
  const add=(id:number,rank:number,reward:any,origin:'reward'|'requirement'|'vendor'|'quest',variant=false)=>{
   if(!Number.isSafeInteger(id)||id<=0||rank< -1||rank>7)return;
   const item=raw.get(id),saved=local.get(id);if(item?.spec?.length||item?.ev||/DEPRECATED|^OLD\b/i.test(item?.n??reward?.n??''))return;
   const existing=rewards.get(id);if(existing&&existing.origin==='reward'&&origin==='requirement')return;
   const english=item?.n??reward?.n??saved?.english??`Item #${id}`;
   const official=reference?.official[id];
   const display=reputationItemName(id,locale,[saved?.localized?.[locale]?.name,official?.localized?.[({'zh-TW':'zh_TW',en:'en_US',ko:'ko_KR'} as const)[locale]],questReference?.itemNames?.[id]?.[locale],saved?itemDisplayName(saved,locale):undefined],english);
   const vendor=reference?.rewards.find(r=>r.itemId===id&&r.factionId===faction.id);
   const confirmed=(catalog.sources[id]??[]).some(row=>['vendor','quest','drop'].includes(row.t)&&row.fv===true);
   const officialPrice=Number.isFinite(official?.purchasePrice)&&official!.purchasePrice!>0?official!.purchasePrice!:null;
   const name=display&&display!=='中文名稱待補齊'&&!/^物品\s*#/.test(display)?display:english;
   const category=item?.c===9?'recipe':[2,4].includes(item?.c)?'equipment':item?.c===undefined&&/^(Recipe|Pattern|Plans|Formula|Schematic|Design):/i.test(english)?'recipe':'other';
   const classification=saved?.classification??(item&&[2,4].includes(item.c)&&Number.isInteger(item.sc)?{classId:item.c,subclassId:item.sc,className:'',subclassName:'未分類',inventoryType:({2:'NECK',4:'BODY',11:'FINGER',12:'TRINKET',16:'CLOAK',19:'TABARD',23:'HOLDABLE'} as Record<number,string>)[item.inv],source:'forever' as const}:null);
   rewards.set(id,{...(category==='equipment'?{equipmentType:equipmentType(classification)}:{}),id,name,english,rankReference:origin==='vendor'&&!existing,needsReview:!confirmed&&(reference?.reviewIds?.includes(id)??(variant&&!!(item?.hf||item?.rv||item?.chg))),purchasePrice:officialPrice??(vendor&&vendor.price>0?vendor.price:null),purchaseQuantity:officialPrice!==null?Math.max(1,official?.purchaseQuantity??1):vendor?.priceQuantity??1,priceReference:officialPrice===null?!!vendor:official?.source!=='forever',icon:saved?.icon||`https://foreverdb.net/icons/${Number(item?.ic??reward?.ic)||134400}.webp`,fallbackIcon:`https://foreverdb.net/icons/${Number(item?.ic??reward?.ic)||134400}.webp`,quality:saved?.quality??qualityKeys[item?.q??reward?.q]??'COMMON',level:item?.il??reward?.il??null,requiredLevel:item?.rl??null,rank:existing?Math.min(existing.rank,rank):rank,category,categoryName:saved?.localized?.[locale]?.category||saved?.category||'',origin:existing?.origin??origin,confirmed});
  };
  for(const [rank,entries]of Object.entries(faction.ranks??{})){
   const index=reputationRanks.indexOf(rank as typeof reputationRanks[number]);if(index<0||!Array.isArray(entries))continue;
   for(const reward of entries)for(const id of new Set([reward.id,...(reward.ids??[])]))add(id as number,index,reward,'reward',id!==reward.id);
  }
  // Explicit item reputation gates supplement factions whose reward list is incomplete.
  for(const item of catalog.items)if(Array.isArray(item.rep)&&item.rep[0]===faction.id&&Number.isInteger(item.rep[1]))add(item.id,item.rep[1],item,'requirement');
  for(const row of reference?.rewards??[])if(row.factionId===faction.id&&!rewards.has(row.itemId)&&raw.has(row.itemId))add(row.itemId,row.rank,raw.get(row.itemId),'vendor');
  // Recorded barter stock is a relationship, not proof of a standing requirement.
  for(const row of reference?.relatedRewards??[])if(row.factionId===faction.id&&raw.has(row.itemId)){
   if(!rewards.has(row.itemId))add(row.itemId,-1,raw.get(row.itemId),'reward');
   const reward=rewards.get(row.itemId)!;
   const currency=local.get(row.currencyId),officialCurrency=reference?.official[row.currencyId];
   reward.exchange={name:currency?itemDisplayName(currency,locale):officialCurrency?.localized?.[({'zh-TW':'zh_TW',en:'en_US',ko:'ko_KR'} as const)[locale]]??raw.get(row.currencyId)?.n??String(row.currencyId),quantity:row.quantity};
   reward.confirmed=true;
  }
  // Buying requirements live on vendor offers, not necessarily on the item itself.
  // Keep this supplemental reference separate from the synchronized catalog and Classic importer.
  const offers=vendorReference.offers.filter(row=>row.factionId===faction.id&&raw.has(row.itemId));
  for(const row of offers){
   const existing=rewards.get(row.itemId);
   if(!existing)add(row.itemId,row.rank,raw.get(row.itemId),'vendor');
   const reward=rewards.get(row.itemId);if(!reward)continue;
   if(!existing){
    reward.rankReference=false;reward.standingReference=row.rank>=0;
    reward.confirmed=(catalog.sources[row.itemId]??[]).some(source=>source.t==='vendor'&&(source.npc===row.vendorId||source.id===row.vendorId)&&source.fv===true);
    reward.vendorReference=true;
   }
   // An explicit existing gate wins; a known offer can fill only an unknown gate.
   if(reward.rank<0&&row.rank>=0){reward.rank=row.rank;reward.standingReference=true;}
   const fallback=(vendorReference.names as Record<string,Record<string,string>>)[row.itemId]?.[locale];
   if(fallback&&reward.name===reward.english)reward.name=fallback;
   reward.vendorIds=[...new Set([...(reward.vendorIds??[]),row.vendorId])];
   reward.vendorNames=reward.vendorIds.map(id=>{const vendor=vendorReference.vendors.find(v=>v.id===id);return locale==='zh-TW'?vendor?.zhTW||vendor?.name||String(id):vendor?.name||String(id);});
   if(!existing?.exchange){
    const currency=(vendorReference.currencies as Record<string,Partial<Record<Locale,string>>>)[row.currencyId];
    if(row.quantity>0&&currency)reward.exchange={name:currency[locale]??currency.en??String(row.currencyId),quantity:row.quantity};
   }
   // Favor is a currency, not an item ID or a gold purchase_price from the item API.
   if(reward.vendorReference||row.currencyId>0){reward.purchasePrice=row.price>0?row.price:null;reward.purchaseQuantity=Math.max(1,row.bundleSize);reward.priceReference=false;}
  }
  // Quest availability belongs to the quest offer, not to an item's own reputation requirement.
  for(const reward of rewards.values())reward.vendorOffer=!!reward.vendorIds?.length||!!reference?.rewards.some(row=>row.itemId===reward.id&&row.factionId===faction.id)||(catalog.sources[reward.id]??[]).some(row=>row.t==='vendor');
  const rewardItem=(id:number)=>{const saved=local.get(id),item=raw.get(id);const name=reputationItemName(id,locale,[saved?.localized?.[locale]?.name,questReference?.itemNames?.[id]?.[locale],saved?itemDisplayName(saved,locale):undefined],item?.n??saved?.english??`Item #${id}`);return {id,name,english:item?.n,localized:{...saved?.localized,[locale]:{...saved?.localized?.[locale],name}},icon:saved?.icon??(item?.ic?`https://foreverdb.net/icons/${item.ic}.webp`:undefined),quality:saved?.quality??qualityKeys[item?.q]};};
  for(const quest of questReference?.quests??[]){
   if(quest.factionId!==faction.id)continue;
   for(const entry of [...quest.fixedRewards,...quest.choiceRewards]){
    if(!raw.has(entry.id)||entry.quantity<=0)continue;
    const existing=rewards.get(entry.id),minRank=rankForReputation(quest.minValue),maxRank=quest.maxValue===null?7:rankForReputation(quest.maxValue);
    if(maxRank<minRank)continue;
    if(!existing)add(entry.id,minRank,raw.get(entry.id),'quest');
    const reward=rewards.get(entry.id);if(!reward)continue;
    const confirmed=(catalog.sources[entry.id]??[]).some(row=>row.t==='quest'&&row.q===quest.id&&row.fv===true);
    const route:ReputationRewardQuest={...quest,minRank,maxRank,confirmed,choice:quest.choiceRewards.some(item=>item.id===entry.id),quantity:entry.quantity,costItems:quest.costItems.map(item=>({item:rewardItem(item.id),quantity:item.quantity})),starters:quest.starters.map(npc=>({id:npc.id,name:locale==='zh-TW'?npc.zhTW??npc.name:npc.name})),enders:quest.enders.map(npc=>({id:npc.id,name:locale==='zh-TW'?npc.zhTW??npc.name:npc.name})),sourceUrl:questReference!.source.url,questUrl:`https://foreverdb.net/quest/${quest.id}`};
    reward.questRewards??=[];if(!reward.questRewards.some(row=>row.id===quest.id))reward.questRewards.push(route);
    reward.availableRanks=questRewardAvailableRanks(reward.questRewards);
    if(!existing){reward.questReferenceOnly=!confirmed;reward.rankReference=true;reward.confirmed=confirmed;reward.needsReview=!confirmed;reward.purchasePrice=null;reward.priceReference=false;reward.requiredLevel=quest.minimumLevel;}
    if(reward.origin==='quest'){reward.rank=Math.min(...reward.questRewards.map(row=>row.minRank));reward.questReferenceOnly=reward.questRewards.every(row=>!row.confirmed);reward.confirmed=!reward.questReferenceOnly;}
    const fallback=questReference?.itemNames?.[entry.id]?.[locale];if(fallback&&reward.name===reward.english)reward.name=fallback;
    const slots=raw.get(entry.id)?.slots;if(Number.isSafeInteger(slots)&&slots>0)reward.bagSlots=slots;
   }
  }
  const vendors=(faction.vendors??[]).map((v:any)=>({id:v.npc,name:v.n,zone:v.zone??'',coordinates:Number.isFinite(v.x)&&Number.isFinite(v.y)?`${v.x}, ${v.y}`:'',confirmed:v.fv===1}));
  const referencedIds=new Set((reference?.rewards??[]).filter(r=>r.factionId===faction.id).flatMap(r=>r.vendorIds));
  for(const v of reference?.vendors??[])if(referencedIds.has(v.id)&&!vendors.some((old:any)=>old.id===v.id))vendors.push({...v,name:v.localized?.[locale]??v.name});
  for(const id of new Set(offers.map(row=>row.vendorId))){
   const vendor=vendorReference.vendors.find(v=>v.id===id);if(!vendor)continue;
   if(!vendors.some((old:any)=>old.id===id))vendors.push({id,name:locale==='zh-TW'?vendor.zhTW||vendor.name:vendor.name,zone:locale==='zh-TW'?vendor.zhTWZone||vendor.zone:vendor.zone,coordinates:vendor.coordinates,confirmed:false});
  }
  const questRows=mergeReputationQuests(Array.isArray(faction.quests?.top)?faction.quests.top:[],questCatalog?.[faction.id]??[]);
  const quests=questSources(questRows.map((quest:any)=>({t:'quest',q:quest.id,n:quest.t,lv:quest.lv,side:quest.side==='a'?'Alliance':quest.side==='h'?'Horde':undefined,fv:quest.fv===1||quest.fv===true}))).map(quest=>({...quest,points:questRows.find((row:any)=>row.id===quest.id)?.v??null,repeatableTurnIn:questRows.find((row:any)=>row.id===quest.id)?.repeatableTurnIn===true}));
  return {quests,questCount:questCatalog?quests.length:faction.quests?.count??quests.length,earning:reputationEarning(questCatalog?{...faction,quests:{count:quests.length,fv:quests.filter(quest=>quest.confirmed).length}}:faction,metadata,locale),id:faction.id,name:locale==='zh-TW'?factionNames[faction.id]??faction.n:faction.n,english:faction.n,side:faction.side==='Alliance'?'alliance':faction.side==='Horde'?'horde':'neutral',rewards:[...rewards.values()].sort((a,b)=>a.rank-b.rank||(b.level??0)-(a.level??0)||a.id-b.id),vendors};
 });
 return {factions,checkedAt:catalog.checkedAt,build:catalog.build};
}
