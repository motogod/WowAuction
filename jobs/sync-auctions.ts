import {acquireJobLock} from '../src/lib/job-lock';
import {parseAuctionHouseIds} from '../src/lib/auction-house-config';
import {classifyMarket} from '../src/lib/markets';
import {createBlizzardClient} from '../src/lib/blizzard';
import {normalize,type Faction,type RawAuction} from '../src/lib/model';
import {saveSnapshots,type StoredSnapshot} from '../src/lib/storage';
import {db} from '../src/lib/db';
import {flushDiscordOutbox} from '../src/lib/discord-delivery';
import {evaluateAllAnonymousAlerts} from '../src/lib/anonymous-alerts';
const lock=await acquireJobLock('.data/sync.lock');
try {
 const regions=(process.env.BLIZZARD_REGIONS??'tw,us,eu,kr').split(',').map(s=>s.trim());
 if(!regions.length||regions.some(region=>!['tw','us','eu','kr'].includes(region)))throw Error('Invalid BLIZZARD_REGIONS');
 let failures=0;
 for(const region of [...new Set(regions)]){try{
 const client=await createBlizzardClient(region);
 const rule=process.env.BLIZZARD_RULESET_ID??'1';
 if(!/^\d+$/.test(rule))throw Error('Invalid ruleset');
 const base=`/data/wow/ruleset/${rule}/auctions/`;
 const {data:index}=await client.get(base,'dynamic','en_US');
 if(!Array.isArray(index.auctions))throw Error('Invalid auction index');
 const requested=parseAuctionHouseIds(process.env.BLIZZARD_HOUSE_IDS);
 const houses=index.auctions.filter((h:{id:number})=>!requested?.length||requested.includes(h.id));
 if(!houses.length||requested?.some(id=>!houses.some((h:{id:number})=>h.id===id)))throw Error('Requested house absent from index');
 const snapshots:StoredSnapshot[]=[];
 for(const house of houses.filter((h:{id:number})=>![112,115,118].includes(h.id)&&(!['tw','kr'].includes(region)||[110,111,113,114,116,117].includes(h.id)))){
 const faction:Faction|undefined=/Alliance|聯盟/i.test(house.name)?'alliance':/Horde|部落/i.test(house.name)?'horde':/Blackwater|黑水/i.test(house.name)?'neutral':undefined;
 if(!faction)throw Error(`Unrecognized faction for house ${house.id}`);
 const [normal,commodities]=await Promise.all([client.get(`${base}${house.id}`),client.get(`${base}${house.id}/commodities`)]);
 // Empty houses in the verified API omit the auctions field. A valid house envelope is still required.
 if(normal.data.id!==house.id||!normal.data._links||!commodities.data._links)throw Error(`Invalid house envelope ${house.id}`);
 for(const data of [normal.data,commodities.data])if(data.auctions!==undefined&&!Array.isArray(data.auctions))throw Error('Malformed auction array');
 const listings=[...(normal.data.auctions??[]),...(commodities.data.auctions??[])].map((a:RawAuction)=>normalize(a));
 const times=[normal.modified,commodities.modified].filter((t):t is string=>Boolean(t)).map(t=>new Date(t).getTime()).filter(Number.isFinite);
 snapshots.push({market:classifyMarket({id:`${client.region}-house-${house.id}`,label:`${client.region.toUpperCase()}・拍賣場 #${house.id}`,faction}),capturedAt:new Date().toISOString(),sourceTimes:{...(normal.modified?{item:new Date(normal.modified).toISOString()}:{}),...(commodities.modified?{commodity:new Date(commodities.modified).toISOString()}: {})},sourceUpdatedAt:times.length?new Date(Math.min(...times)).toISOString():null,listings});
 console.log(`House ${house.id} (${house.name}): ${listings.length} listings`);
 }
 // Publish the full selected set together only after every upstream request succeeds.
 await saveSnapshots(snapshots);console.log(`Published ${snapshots.length} market snapshots. Region ${region}; ruleset ${rule} is a retrieval route, not a separate market.`);
 }catch(error){failures++;console.error(`Region ${region} failed: ${error instanceof Error?error.message:error}`);}}
 if(process.env.STORAGE_DRIVER!=='file'){console.log(`Checked reminders for ${await evaluateAllAnonymousAlerts()} anonymous browsers.`);console.log(`Sent ${await flushDiscordOutbox(50)} Discord reminders.`);}
 if(failures)process.exitCode=1;
} catch(e){console.error(e instanceof Error?e.message:'Sync failed');process.exitCode=1;}
finally {await lock.release();await dbIfUsed();}
async function dbIfUsed(){if(process.env.STORAGE_DRIVER!=='file')await db().end({timeout:2});}
