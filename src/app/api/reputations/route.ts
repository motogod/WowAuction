import {reputationQuestRewards} from '@/lib/reputation-quest-rewards-repository';
import {loadReputationQuests} from '@/lib/reputation-quests';
import {loadGrowthCatalog} from '@/lib/growth-catalog';
import {buildReputations} from '@/lib/reputation';
import {loadReputationReference} from '@/lib/reputation-reference';
import {loadItems} from '@/lib/storage';
import {parseLocale} from '@/lib/locales';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 try{
  const catalog=await loadGrowthCatalog();
  if(!catalog)return Response.json({error:'聲望資料尚未準備，請先執行 npm run sync:growth'},{status:503});
  const locale=parseLocale(new URL(request.url).searchParams.get('locale'));
  return Response.json(buildReputations(catalog,await loadItems().catch(()=>[]),locale,await loadReputationReference(),await loadReputationQuests(),reputationQuestRewards),{headers:{'Cache-Control':'private, max-age=300'}});
 }catch{return Response.json({error:'聲望資料暫時無法載入，請稍後重試'},{status:503});}
}
