import {createBlizzardClient} from '../src/lib/blizzard';
try {
 const client=await createBlizzardClient();console.log('OAuth OK; region:',client.region);
 const {data:index}=await client.get('/data/wow/ruleset/index');
 for(const rule of index.rulesets){
 const {data}=await client.get(`/data/wow/ruleset/${rule.id}`);console.log('Ruleset',JSON.stringify(data));
 const {data:houses}=await client.get(`/data/wow/ruleset/${rule.id}/auctions/`);
 console.log('Houses',JSON.stringify(houses.auctions));
 for(const house of houses.auctions.filter((h:{id:number})=>[110,113,116].includes(h.id))){
 const base=`/data/wow/ruleset/${rule.id}/auctions/${house.id}`;
 for(const path of [base,`${base}/commodities`]){const {data,modified}=await client.get(path);console.log(JSON.stringify({path,modified,keys:Object.keys(data),count:data.auctions?.length,sample:data.auctions?.slice(0,1)}));}
 }
 }
 for(const locale of ['zh_TW','en_US']){try{console.log('Item',locale,JSON.stringify((await client.get('/data/wow/item/2770','static',locale)).data));}catch(e){console.log(e instanceof Error?e.message:'Item failed');}}
} catch(e) {console.error(e instanceof Error?e.message:'Request failed');process.exitCode=1;}
