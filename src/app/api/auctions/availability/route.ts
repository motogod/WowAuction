import {loadSnapshots} from '@/lib/storage';
import {normalizeMarketId} from '@/lib/markets';
export const dynamic='force-dynamic';
/** Includes bid-only listings; historical catalog entries do not imply availability. */
export async function GET(request:Request){
 const market=normalizeMarketId(new URL(request.url).searchParams.get('market')??'tw-house-110');
 try{
  const snapshot=(await loadSnapshots(market))[0];
  const itemIds=[...new Set((snapshot?.listings??[]).filter(item=>item.quantity>0).map(item=>item.itemId))];
  return Response.json({marketId:market,itemIds},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Auction availability unavailable'},{status:503});}
}
