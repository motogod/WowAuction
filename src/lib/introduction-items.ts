import type {Listing} from './model';
/** Real item identities and the Arcanite recipe, taken from the existing local catalogue. No prices. */
export const introductionItems:Record<'titans'|'arcanite'|'thorium'|'crystal',Listing>={
 titans:{id:'13510',itemId:13510,name:'泰坦精煉藥水',english:'Flask of the Titans',category:'精煉藥劑',quality:'COMMON',icon:'https://render.worldofwarcraft.com/forever-tw/icons/56/134842.jpg',localized:{en:{name:'Flask of the Titans'},ko:{name:'티탄의 영약'}},quantity:0,unitPrice:null,bid:null},
 arcanite:{id:'12360',itemId:12360,name:'奧金錠',english:'Arcanite Bar',category:'金屬與石頭',quality:'UNCOMMON',icon:'https://render.worldofwarcraft.com/forever-tw/icons/56/134459.jpg',localized:{en:{name:'Arcanite Bar'},ko:{name:'아케이나이트 주괴'}},quantity:0,unitPrice:null,bid:null},
 thorium:{id:'12359',itemId:12359,name:'瑟銀錠',english:'Thorium Bar',category:'金屬與石頭',quality:'COMMON',icon:'https://render.worldofwarcraft.com/forever-tw/icons/56/133221.jpg',localized:{en:{name:'Thorium Bar'},ko:{name:'토륨 주괴'}},quantity:0,unitPrice:null,bid:null},
 crystal:{id:'12363',itemId:12363,name:'秘法水晶',english:'Arcane Crystal',category:'其他',quality:'UNCOMMON',icon:'https://render.worldofwarcraft.com/forever-tw/icons/56/134135.jpg',localized:{en:{name:'Arcane Crystal'},ko:{name:'신비한 수정'}},quantity:0,unitPrice:null,bid:null},
};
