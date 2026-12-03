export const ACQUISITION_DATASET='cmangos-classic-1.12.1';
export type SourcePlace={id:string;name:string;names?:Partial<Record<'zh-TW'|'en'|'ko',string>>;kind:'dungeon'|'zone';approximate:boolean};
export type DropCreature={id:number;name:string;names?:Partial<Record<'zh-TW'|'en'|'ko',string>>;nameLocale:'zh_TW'|'en_US'|'ko_KR';levelMin:number;levelMax:number;rank:number;locations:SourcePlace[]};
export type SourceVendor={id:number;name:string;names?:SourcePlace['names'];locations:SourcePlace[];stock:number;restockSeconds:number;conditionId:number};
export type Acquisition={vendors?:SourceVendor[];kind:'world_drop'|'creature_drop'|'vendor';sourceCount:number;levelMin:number;levelMax:number;locations:SourcePlace[];creatures:DropCreature[]};
export type AcquisitionResult={status:'ready'|'unavailable';data:Acquisition|null;dataset?:{name:string;url:string;revision:string;gameVersion:string;mapBuild:string;importedAt:string;nameSource?:{name:string;revision:string;url:string}}};
