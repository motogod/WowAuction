import type {Locale} from './locales';
import type {SourcePlace} from './acquisition';
import {db} from './db';
import {ACQUISITION_DATASET,type AcquisitionResult} from './acquisition';
export async function loadAcquisition(id:number,locale:Locale='zh-TW'):Promise<AcquisitionResult>{
 const sql=db();const rows=await sql`SELECT d.*,s.payload FROM acquisition_datasets d LEFT JOIN item_acquisition_sources s ON s.dataset_id=d.id AND s.item_id=${id} WHERE d.id=${ACQUISITION_DATASET}`;
 const row=rows[0];if(!row)return {status:'unavailable',data:null};
 const place=(p:SourcePlace)=>({...p,name:p.names?.[locale]??p.names?.en??p.name});
 const data=row.payload?{...row.payload,vendors:(row.payload.vendors??[]).map((v:any)=>({...v,name:v.names?.[locale]??v.names?.en??v.name,locations:v.locations.map(place)})),locations:row.payload.locations.map(place),creatures:row.payload.creatures.map((c:any)=>({...c,name:c.names?.[locale]??c.names?.en??c.name,locations:c.locations.map(place)}))}:null;
 return {status:'ready',data,dataset:{name:row.source_name,url:row.source_url,revision:row.source_revision,gameVersion:row.game_version,mapBuild:row.map_build,importedAt:row.imported_at.toISOString(),nameSource:row.stats?.nameSource}};
}
