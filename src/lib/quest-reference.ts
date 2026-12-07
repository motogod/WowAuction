import type {Locale} from './locales';
// Supplemental facts absent from the official quest endpoint. Keep their provenance visible.
export const questReferences:Record<number,{minimumLevel:number;starter:string;ender:string;location:string;coordinates:string;prerequisite:{id:number;name:string};source:{name:string;url:string};localized?:Partial<Record<Locale,{starter:string;ender:string;location:string;prerequisite:string}>>}>={
 96622:{
  // NPC short names come from the official localized quest description (96622).
  // Area and prerequisite titles: Blizzard quest 96616, static-forever-tw, locale omitted.
  localized:{'zh-TW':{starter:'歐塔克',ender:'歐塔克',location:'海加爾山',prerequisite:'傷患與疲累之人的草藥'},ko:{starter:'오르탁',ender:'오르탁',location:'하이잘 산',prerequisite:'멍들고 지친 이들을 위한 약초'}},
  minimumLevel:54,starter:'Ortak Lomgok',ender:'Ortak Lomgok',location:'Mount Hyjal',coordinates:'13.0, 52.9',prerequisite:{id:96616,name:'Herbs for the Bruised and Weary'},source:{name:'Icy Veins',url:'https://db.icy-veins.com/wow-forever/quests/96622'}},
};

export function questReference(id:number,locale:Locale){
 const reference=questReferences[id];if(!reference)return undefined;
 const localized=reference.localized?.[locale];
 return {...reference,starter:localized?.starter??reference.starter,ender:localized?.ender??reference.ender,location:localized?.location??reference.location,prerequisite:{...reference.prerequisite,name:localized?.prerequisite??reference.prerequisite.name}};
}
