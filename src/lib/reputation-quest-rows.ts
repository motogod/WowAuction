export type ReputationQuestRows=Record<string,{id:number;t:string;v:number;lv:number;side?:string;repeatableTurnIn?:boolean;fv?:number|boolean}[]>;
/** Top rows retain their evidence; additional explicit Classic relationships remain references. */
export function mergeReputationQuests(top:ReputationQuestRows[string],extra:ReputationQuestRows[string]){
 const rows=new Map<number,ReputationQuestRows[string][number]>();
 for(const quest of [...top,...extra])if(Number.isSafeInteger(quest.id)&&quest.id>0&&Number.isFinite(quest.v)&&quest.v>0&&!rows.has(quest.id))rows.set(quest.id,quest);
 // Only reuse Classic repeatability when both the ID and English identity match.
 for(const quest of extra){const current=rows.get(quest.id);if(current&&current.t.trim().toLowerCase()===quest.t.trim().toLowerCase()&&quest.repeatableTurnIn===true)rows.set(quest.id,{...current,repeatableTurnIn:true});}
 const level=(value:number)=>Number.isInteger(value)&&value>0?value:-1;
 return [...rows.values()].sort((a,b)=>level(b.lv)-level(a.lv)||b.v-a.v||a.id-b.id);
}
