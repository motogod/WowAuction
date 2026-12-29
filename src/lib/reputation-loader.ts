import type {ReputationData} from './reputation';

const entries=new Map<string,{data:ReputationData;expires:number}>();
const pending=new Map<string,Promise<ReputationData>>();
export function peekReputations(locale:string){return entries.get(locale)?.data??null;}
export function loadReputations(locale:string):Promise<ReputationData>{
 const cached=entries.get(locale);
 if(cached&&cached.expires>Date.now())return Promise.resolve(cached.data);
 const existing=pending.get(locale);
 if(existing)return existing;
 // Shared requests survive page unmounts so rapid navigation does not restart them.
 const request=fetch(`/api/reputations?locale=${encodeURIComponent(locale)}&v=reward-locales-20261216`)
  .then(async response=>{
   const body=await response.json();
   if(!response.ok)throw Error(body.error||'資料暫時無法載入');
   const value=body as ReputationData;
   const data={...value,factions:value.factions.filter(faction=>faction.rewards.length>0)};
   entries.set(locale,{data,expires:Date.now()+300_000});
   return data;
  }).finally(()=>pending.delete(locale));
 pending.set(locale,request);
 return request;
}
