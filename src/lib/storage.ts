import type {LocalizedItem} from './locales';
import type {ItemClassification} from './item-categories';
import type {ItemQuality} from './item-quality';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inferTrades} from './inference';
import {db} from './db';
import type {Listing,Market,TradePeriod,TradeAverage} from './model';
export type StoredSnapshot={market:Market;capturedAt:string;sourceUpdatedAt:string|null;sourceTimes?:Partial<Record<'item'|'commodity',string>>;listings:Listing[]};
export type ItemMetadata={localized?:LocalizedItem;id:number;name:string;english:string;category:string;icon:string|null;checkedAt:string;quality?:ItemQuality|null;qualityCheckedAt?:string;classification?:ItemClassification|null;classificationCheckedAt?:string;nameSource?:'forever'|'classic1x'|'missing'};
const root=path.join(process.cwd(),'.data');
export const fileStorage=()=>process.env.STORAGE_DRIVER==='file';
async function read<T>(file:string,fallback:T):Promise<T>{try{return JSON.parse(await readFile(path.join(root,file),'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return fallback;throw e;}}
async function write(file:string,value:unknown){await mkdir(root,{recursive:true});const temp=path.join(root,`${file}.${process.pid}.tmp`);await writeFile(temp,JSON.stringify(value));await rename(temp,path.join(root,file));}
export async function loadSnapshots(marketId?:string):Promise<StoredSnapshot[]>{if(fileStorage()){const state=await read<LocalState|null>('market-state.json',null);const snapshots=state?.snapshots??await read<StoredSnapshot[]>('snapshots.json',[]);return marketId?snapshots.filter(s=>s.market.id===marketId):snapshots;}const rows=await db()`SELECT DISTINCT ON (m.id) m.id,m.label,m.faction,s.captured_at,s.source_updated_at,s.source_times,s.listings FROM markets m JOIN snapshots s ON s.market_id=m.id WHERE (${marketId??null}::text IS NULL OR m.id=${marketId??null}) ORDER BY m.id,s.captured_at DESC,s.id DESC`;return rows.map(r=>({market:{id:r.id,label:r.label,faction:r.faction},capturedAt:r.captured_at.toISOString(),sourceUpdatedAt:r.source_updated_at?.toISOString()??null,sourceTimes:r.source_times??undefined,listings:r.listings}));}
type LocalState={snapshots:StoredSnapshot[];periods:TradePeriod[];catalog?:Record<string,Listing[]>};
function snapshotKey(s:StoredSnapshot){return createHash('sha256').update(JSON.stringify([s.sourceTimes?.item??null,s.sourceTimes?.commodity??null,s.sourceUpdatedAt,[...s.listings].sort((a,b)=>a.id.localeCompare(b.id)).map(l=>[l.id,l.itemId,l.quantity,l.unitPrice,l.timeLeft,l.auctionType,l.variantKey])])).digest('hex');}
function isOlder(old:StoredSnapshot,current:StoredSnapshot){return (['item','commodity'] as const).some(t=>old.sourceTimes?.[t]&&current.sourceTimes?.[t]&&Date.parse(current.sourceTimes[t]!)<Date.parse(old.sourceTimes[t]!));}
export async function saveSnapshots(snapshots:StoredSnapshot[]){
 if(fileStorage()){
 const state=await read<LocalState>('market-state.json',{snapshots:await loadSnapshots(),periods:[]});
 for(const s of snapshots){const old=state.snapshots.find(p=>p.market.id===s.market.id);if(old&&(snapshotKey(old)===snapshotKey(s)||isOlder(old,s)))continue;
 state.catalog??={};const catalog=new Map((state.catalog[s.market.id]??old?.listings??[]).map(l=>[l.itemId,l]));for(const l of s.listings)catalog.set(l.itemId,l);state.catalog[s.market.id]=[...catalog.values()];
 if(old)state.periods.push(...inferTrades(old,s).periods);
 state.snapshots=state.snapshots.filter(p=>p.market.id!==s.market.id);state.snapshots.push(s);}
 // Latest baselines and history advance atomically in one local file.
 await write('market-state.json',state);return;
 }
 await db().begin(async tx=>{
 await tx`SELECT pg_advisory_xact_lock(824712)`;
 for(const s of snapshots){
 const rows=await tx`SELECT * FROM snapshots WHERE market_id=${s.market.id} ORDER BY captured_at DESC,id DESC LIMIT 1`;
 const r=rows[0];
 const old:StoredSnapshot|undefined=r?{market:s.market,capturedAt:r.captured_at.toISOString(),sourceUpdatedAt:r.source_updated_at?.toISOString()??null,sourceTimes:r.source_times??undefined,listings:r.listings}:undefined;
 if(old&&isOlder(old,s))continue;
 await tx`INSERT INTO markets(id,label,faction) VALUES(${s.market.id},${s.market.label},${s.market.faction}) ON CONFLICT(id) DO UPDATE SET label=excluded.label,faction=excluded.faction`;
 const inserted=await tx`INSERT INTO snapshots(market_id,captured_at,source_updated_at,source_times,snapshot_key,listings) VALUES(${s.market.id},${s.capturedAt},${s.sourceUpdatedAt},${s.sourceTimes?tx.json(s.sourceTimes):null},${snapshotKey(s)},${tx.json(s.listings)}) ON CONFLICT DO NOTHING RETURNING id`;
 if(inserted.length){
 const unique=[...new Map(s.listings.map(l=>[l.itemId,l])).values()];
 for(let i=0;i<unique.length;i+=500){const batch=unique.slice(i,i+500).map(l=>({market_id:s.market.id,item_id:l.itemId,item:l,last_seen_at:s.capturedAt}));await tx`INSERT INTO market_item_catalog ${tx(batch)} ON CONFLICT(market_id,item_id) DO UPDATE SET item=excluded.item,last_seen_at=excluded.last_seen_at WHERE market_item_catalog.last_seen_at<=excluded.last_seen_at`;}
 }
 if(!inserted.length||!old)continue;
 const result=inferTrades(old,s),snapshotId=inserted[0].id;
 for(let i=0;i<result.trades.length;i+=500){const batch=result.trades.slice(i,i+500).map(t=>({market_id:s.market.id,item_id:t.itemId,previous_snapshot_id:r.id,snapshot_id:snapshotId,auction_id:t.auctionId,auction_type:t.auctionType,window_start:t.windowStart,window_end:t.windowEnd,quantity:t.quantity,unit_price:t.unitPrice,evidence:t.evidence,variant_key:t.variantKey,algorithm:t.algorithm}));await tx`INSERT INTO inferred_trades ${tx(batch)}`;}
 for(let i=0;i<result.periods.length;i+=500){const batch=result.periods.slice(i,i+500).map(p=>({market_id:p.marketId,item_id:p.itemId,snapshot_id:snapshotId,auction_type:p.auctionType,window_start:p.windowStart,window_end:p.windowEnd,quantity:p.quantity,value:p.value,avg_unit_price:p.avgUnitPrice,min_unit_price:p.minUnitPrice,max_unit_price:p.maxUnitPrice,quantity_decrease_units:p.quantityDecreaseUnits,algorithm:p.algorithm}));await tx`INSERT INTO inferred_trade_periods ${tx(batch)}`;}
 }
 });
}
function periodRow(r:Record<string,any>):TradePeriod{return {marketId:r.market_id,itemId:Number(r.item_id),auctionType:r.auction_type,windowStart:r.window_start.toISOString(),windowEnd:r.window_end.toISOString(),quantity:Number(r.quantity),value:Number(r.value),avgUnitPrice:Number(r.avg_unit_price),minUnitPrice:Number(r.min_unit_price),maxUnitPrice:Number(r.max_unit_price),quantityDecreaseUnits:Number(r.quantity_decrease_units),algorithm:r.algorithm};}
export async function loadLatestEstimates(marketId:string):Promise<Record<string,TradePeriod>>{
 const periods=fileStorage()?(await read<LocalState>('market-state.json',{snapshots:[],periods:[]})).periods.filter(p=>p.marketId===marketId).sort((a,b)=>Date.parse(a.windowEnd)-Date.parse(b.windowEnd)):(await db()`SELECT DISTINCT ON (item_id) * FROM inferred_trade_periods WHERE market_id=${marketId} ORDER BY item_id,window_end DESC,snapshot_id DESC`).map(periodRow);
 const result:Record<string,TradePeriod>={};for(const p of periods)result[p.itemId]=p;return result;
}
export async function loadTradeHistory(marketId:string,itemId:number,from:string,to:string):Promise<TradePeriod[]>{
 if(fileStorage())return (await read<LocalState>('market-state.json',{snapshots:[],periods:[]})).periods.filter(p=>p.marketId===marketId&&p.itemId===itemId&&p.windowEnd>=from&&p.windowEnd<=to).sort((a,b)=>Date.parse(b.windowEnd)-Date.parse(a.windowEnd)).slice(0,1000).reverse();
 return (await db()`SELECT * FROM inferred_trade_periods WHERE market_id=${marketId} AND item_id=${itemId} AND window_end>=${from} AND window_end<=${to} ORDER BY window_end DESC,snapshot_id DESC LIMIT 1000`).map(periodRow).reverse();
}
export async function loadItems():Promise<ItemMetadata[]>{if(fileStorage())return (await read<ItemMetadata[]>('items.json',[])).filter(i=>typeof i.name==='string');return (await db()`SELECT id,name,english,category,icon,checked_at,name_source,quality,quality_checked_at,classification,classification_checked_at,localized FROM items`).map(r=>({localized:r.localized??{},id:Number(r.id),name:r.name,english:r.english,category:r.category,icon:r.icon,checkedAt:r.checked_at.toISOString(),nameSource:r.name_source,quality:r.quality,qualityCheckedAt:r.quality_checked_at?.toISOString(),classification:r.classification,classificationCheckedAt:r.classification_checked_at?.toISOString()}));}
export async function saveItems(items:ItemMetadata[]){
 if(fileStorage()){await write('items.json',items);return;}
 await db().begin(async tx=>{
 for(let start=0;start<items.length;start+=500){
 const batch=items.slice(start,start+500).map(i=>({localized:i.localized??{},id:i.id,name:i.name,english:i.english,category:i.category,icon:i.icon,checked_at:i.checkedAt,name_source:i.nameSource??'forever',quality:i.quality??null,quality_checked_at:i.qualityCheckedAt??null,classification:i.classification??null,classification_checked_at:i.classificationCheckedAt??null}));
 await tx`INSERT INTO items ${tx(batch,'id','name','english','category','icon','checked_at','name_source','quality','quality_checked_at','classification','classification_checked_at','localized')} ON CONFLICT(id) DO UPDATE SET localized=CASE WHEN excluded.localized='{}'::jsonb THEN items.localized ELSE excluded.localized END,name=excluded.name,english=excluded.english,category=excluded.category,icon=excluded.icon,checked_at=excluded.checked_at,name_source=excluded.name_source,quality=COALESCE(excluded.quality,items.quality),quality_checked_at=COALESCE(excluded.quality_checked_at,items.quality_checked_at)  ,classification=COALESCE(excluded.classification,items.classification),classification_checked_at=COALESCE(excluded.classification_checked_at,items.classification_checked_at) WHERE items.checked_at IS DISTINCT FROM excluded.checked_at`;
 }
 });
}

export async function saveQualities(qualities:{id:number;quality:ItemQuality|null;checkedAt:string}[]){
 if(!qualities.length)return;
 if(fileStorage()){const lookup=new Map(qualities.map(q=>[q.id,q]));const items=await loadItems();await write('items.json',items.map(i=>{const q=lookup.get(i.id);return q?{...i,quality:q.quality,qualityCheckedAt:q.checkedAt}:i;}));return;}
 await db().begin(async tx=>{for(let i=0;i<qualities.length;i+=500){const batch=qualities.slice(i,i+500).map(q=>({id:q.id,quality:q.quality,checked_at:q.checkedAt}));await tx`UPDATE items SET quality=v.quality,quality_checked_at=v.checked_at::timestamptz FROM (SELECT (x->>'id')::bigint AS id,x->>'quality' AS quality,x->>'checked_at' AS checked_at FROM jsonb_array_elements(${tx.json(batch)}) AS x) AS v WHERE items.id=v.id`;}});
}

export async function saveClassifications(values:{id:number;classification:ItemClassification|null;checkedAt:string}[]){
 if(!values.length)return;
 if(fileStorage()){const lookup=new Map(values.map(v=>[v.id,v]));await write('items.json',(await loadItems()).map(i=>{const v=lookup.get(i.id);return v?{...i,classification:v.classification,classificationCheckedAt:v.checkedAt}:i;}));return;}
 await db().begin(async tx=>{const batch=values.map(v=>({id:v.id,classification:v.classification,checked_at:v.checkedAt}));await tx`UPDATE items SET classification=v.classification,classification_checked_at=v.checked_at::timestamptz FROM (SELECT (x->>'id')::bigint AS id,NULLIF(x->'classification','null'::jsonb) AS classification,x->>'checked_at' AS checked_at FROM jsonb_array_elements(${tx.json(batch)}) x) v WHERE items.id=v.id`;});
}

export async function loadMarketCatalog(marketId:string):Promise<Listing[]>{
 if(fileStorage()){const state=await read<LocalState>('market-state.json',{snapshots:[],periods:[]});return state.catalog?.[marketId]??state.snapshots.find(s=>s.market.id===marketId)?.listings??[];}
 return (await db()`SELECT item FROM market_item_catalog WHERE market_id=${marketId}`).map(r=>r.item as Listing);
}

export async function load24hAverages(marketId:string,end=Date.now()):Promise<Record<string,TradeAverage>>{
 const from=new Date(end-86400000).toISOString(),to=new Date(end).toISOString();
 if(fileStorage()){
 const periods=(await read<LocalState>('market-state.json',{snapshots:[],periods:[]})).periods.filter(p=>p.marketId===marketId&&p.windowEnd>from&&p.windowEnd<=to);
 const result:Record<string,TradeAverage>={},hours=new Map<number,Set<string>>();
 for(const p of periods){const a=result[p.itemId]??={windowStart:from,windowEnd:to,quantity:0,value:0,avgUnitPrice:0};a.quantity+=p.quantity;a.value+=p.value;if(p.quantity>0){const set=hours.get(p.itemId)??new Set<string>();set.add(String(Math.floor((Date.parse(p.windowEnd)-1)/3600000)));hours.set(p.itemId,set);}}
 for(const [id,a] of Object.entries(result)){a.avgUnitPrice=a.value/a.quantity;a.activeHours=hours.get(Number(id))?.size??0;}
 return result;
 }
 const rows=await db()`SELECT item_id,sum(quantity) AS quantity,sum(value) AS value,count(DISTINCT date_trunc('hour',window_end-interval '1 millisecond')) FILTER (WHERE quantity>0) AS active_hours FROM inferred_trade_periods WHERE market_id=${marketId} AND window_end>${from} AND window_end<=${to} GROUP BY item_id HAVING sum(quantity)>0`;
 return Object.fromEntries(rows.map(r=>[String(r.item_id),{windowStart:from,windowEnd:to,quantity:Number(r.quantity),value:Number(r.value),activeHours:Number(r.active_hours),avgUnitPrice:Number(r.value)/Number(r.quantity)}]));
}

export async function loadMarketIndex():Promise<Market[]>{
 if(fileStorage())return (await loadSnapshots()).map(s=>s.market);
 return (await db()`SELECT m.id,m.label,m.faction FROM markets m WHERE EXISTS(SELECT 1 FROM snapshots s WHERE s.market_id=m.id) ORDER BY m.id`).map(r=>({id:r.id,label:r.label,faction:r.faction}));
}

export async function loadSnapshotItemIds():Promise<number[]>{
 if(fileStorage())return [...new Set((await loadSnapshots()).flatMap(s=>s.listings.map(l=>l.itemId)))];
 return (await db()`SELECT DISTINCT (item->>'itemId')::bigint AS id FROM (SELECT DISTINCT ON(market_id) listings FROM snapshots ORDER BY market_id,captured_at DESC,id DESC) latest CROSS JOIN LATERAL jsonb_array_elements(latest.listings) item`).map(row=>Number(row.id));
}
