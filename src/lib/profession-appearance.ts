/** Blizzard game artwork; local assets and attribution in public/professions. */
const appearances:Record<string,{color:string;icon:string}>={
 '鍊金術':{color:'#386c45',icon:'alchemy'},
 '鍛造':{color:'#805038',icon:'blacksmithing'},
 '工程學':{color:'#7c6226',icon:'engineering'},
 '裁縫':{color:'#65518b',icon:'tailoring'},
 '製皮':{color:'#855b34',icon:'leatherworking'},
 '附魔':{color:'#77458c',icon:'enchanting'},
 '烹飪':{color:'#944c30',icon:'cooking'},
 '急救':{color:'#8b3e4f',icon:'first-aid'},
 '採礦':{color:'#596677',icon:'mining'},
 '草藥學':{color:'#35704e',icon:'herbalism'},
 '剝皮':{color:'#785c42',icon:'skinning'},
 '釣魚':{color:'#32677c',icon:'fishing'},
 '其他技能書':{color:'#555a81',icon:'books'},
};
export function professionAppearance(profession:string){
 const value=appearances[profession]??appearances['其他技能書'];
 return {color:value.color,icon:`/professions/${value.icon}.jpg`};
}
