import postgres from 'postgres';
// Next development hot reload can reevaluate this module while old pools remain alive.
// Share one pool across route bundles and module reloads in this Node process.
const shared=globalThis as typeof globalThis&{__wowAuctionPostgres?:ReturnType<typeof postgres>};
export function db(){
 if(!process.env.DATABASE_URL)throw new Error('尚未設定 DATABASE_URL');
 return shared.__wowAuctionPostgres??=postgres(process.env.DATABASE_URL,{
  max:5,connect_timeout:5,idle_timeout:30,max_lifetime:1800,
  connection:{application_name:'wowauction'},
 });
}
