import {supplementCatalogSnapshot} from '@/lib/auction-catalog-fallback';
import {compactSnapshot} from '@/lib/snapshot-wire';
import {matchesItemSearch,compareSearchMatches} from '@/lib/item-search';
import { getSnapshot } from '@/lib/repository';
export const dynamic='force-dynamic';
export async function GET(request:Request) { try { const params=new URL(request.url).searchParams; const data=await supplementCatalogSnapshot(await getSnapshot(params.get('market') ?? undefined)); const q=(params.get('q')??'').trim().toLocaleLowerCase(); const result={...data,listings:data.listings.filter(l=>matchesItemSearch(l,q)).sort((a,b)=>compareSearchMatches(a,b,q))}; return Response.json(['1','2'].includes(params.get('compact')??'')?compactSnapshot(result,params.get('compact')==='2'):result,{headers:{'Cache-Control':'private, max-age=300'}}); } catch(e) {console.error('Auction repository unavailable');return Response.json({error:'資料讀取失敗，請確認資料庫設定。'},{status:503});} }
