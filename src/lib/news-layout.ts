export type NewsCopy={type:string;title:string;lead:string;sections:readonly (readonly [string,string])[];note:string};
export type NewsDetail={source:string;title:string;blocks:{heading:string;lines:string[]}[]};
export type Issue={details?:NewsDetail[];date:string;source:string;copy:Record<'en'|'zh-TW'|'ko',NewsCopy>};

const art={
 headline:'/themes/sky-auction/night-fortress.webp',
 raid:'/dungeons/instance-533.webp',
 market:'/dungeons/instance-309.webp',
 hotfix:'/dungeons/instance-289.webp',
 balance:'/dungeons/instance-33.webp',
 general:'/themes/sky-auction/night-fortress.webp',
};
const layouts={
 headline:['dispatch','feature'],raid:['feature','column'],market:['column','ledger'],
 hotfix:['ledger','dispatch'],balance:['folio','column'],general:['folio','dispatch'],
};
const signals=[
 ['headline',/重大|上市|新版本|開發團隊|launch|expansion|letter from|release date|출시/i],
 ['market',/草藥|採集|市場|交易|製造|拍賣|herb|profession|auction|crafting|market|약초|경매/i],
 ['raid',/副本|首領|獸穴|團隊戰|raid|dungeon|boss|barrow deeps|던전|공격대/i],
 ['balance',/職業|法師|治療|增傷|平衡|class|\bmages?\b|healing|tuning|paladin|warrior|priest|shaman|직업|마법사/i],
 ['hotfix',/熱修|修正|hotfix|bug fix|핫픽스/i],
] as const;

export function classify(copy:NewsCopy):keyof typeof art{
 const match=(text:string)=>signals.find(([,pattern])=>pattern.test(text))?.[0];
 const title=match(copy.title)??match(copy.type);
 // A dated digest may cover one specialty or several unrelated fixes.
 if(title==='hotfix'){
  const subjects=new Set([copy.lead,...copy.sections.map(pair=>pair.join(' '))]
   .map(match).filter(topic=>topic&&topic!=='hotfix'));
  if(subjects.size===1)return [...subjects][0]??'hotfix';
 }
 return title??match(copy.lead)??match(copy.sections.flat().join(' '))??'general';
}

export function planIssues(issues:readonly Issue[],language:keyof Issue['copy']){
 let previous='';
 return issues.map(issue=>{
  const copy=issue.copy[language],topic=classify(issue.copy.en);
  const size=copy.lead.length+copy.sections.reduce((n,[h,p])=>n+h.length+p.length,0);
  const density=size>(language==='zh-TW'?380:800)||copy.sections.length>=6?'long':
   copy.sections.length<=3&&size<(language==='zh-TW'?200:450)?'short':'normal';
  const [primary,secondary]=layouts[topic];
  const preferred=topic==='hotfix'&&copy.sections.length<4?'dispatch':primary;
  const layout=preferred!==previous?preferred:preferred===primary?secondary:primary;
  previous=layout;
  return {layout,density,image:art[topic]};
 });
}
