import {db} from '../src/lib/db';
import {loadSnapshots} from '../src/lib/storage';
import {FEATURED_ITEMS} from '../src/lib/price-series';
import {ensureDemoSeries} from '../src/lib/chart-repository';
const sql=db();
try{
 let count=0;
 for(const snapshot of await loadSnapshots()){
 const present=new Set(snapshot.listings.filter(l=>l.unitPrice!==null&&l.unitPrice>0).map(l=>l.itemId));
 for(const id of FEATURED_ITEMS.filter(id=>present.has(id))){const points=await ensureDemoSeries(snapshot.market.id,id);count++;console.log(`${snapshot.market.id} / ${id}: ${points.length} synthetic hourly points`);}
 }
 console.log(`Seeded ${count} synthetic item-market series. Real trade tables untouched.`);
}finally{await sql.end({timeout:2});}
