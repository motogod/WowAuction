export type HitSettings={targetDifference:string;weaponSkill:string;externalHit:string;targetPercent:string};
export const defaultHitSettings:HitSettings={targetDifference:'',weaponSkill:'',externalHit:'',targetPercent:''};
export function hitEncounter(value:HitSettings,purpose:'dungeon'|'battleground'|null){
 const raw=Number(value.targetDifference||2),difference=purpose==='battleground'?0:Number.isInteger(raw)&&raw>=0&&raw<=3?raw:2;
 const name=purpose==='battleground'?'戰場玩家':difference===2?'一般副本':difference===3?'團本首領':difference===0?'自訂對手：與我同級':'自訂對手：比我高 1 級';
 return {difference,name,custom:purpose!=='battleground'&&difference<2};
}
/** A preset restores automatic target estimation; real character bonuses remain intact. */
export function selectHitEncounter(value:HitSettings,difference:2|3):HitSettings{return {...value,targetDifference:String(difference),targetPercent:''};}
export function clearHitAdvanced(value:HitSettings,purpose:'dungeon'|'battleground'|null):HitSettings{return {...defaultHitSettings,targetDifference:purpose!=='battleground'&&hitEncounter(value,purpose).difference===3?'3':''};}
