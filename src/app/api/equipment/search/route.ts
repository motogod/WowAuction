import {equipmentClass,equipmentSpec} from '@/lib/equipment-classes';
import {equipmentEligible,equipmentWeights,type EquipmentOptions} from '@/lib/equipment-recommender';
import {growthData} from '@/lib/growth-catalog';
import {growthSlots,type GrowthSlot} from '@/lib/growth';
import {parseLocale} from '@/lib/locales';
import {classifyMarket} from '@/lib/markets';

export async function GET(request:Request){
 const p=new URL(request.url).searchParams;
 const query=(p.get('q')??'').trim(),slot=p.get('slot') as GrowthSlot,market=p.get('market')??'';
 const classId=Number(p.get('class')),level=Number(p.get('level')),spec=p.get('spec')??'',purpose=p.get('purpose')??'';
 if(query.length<2||query.length>80||!growthSlots.some(part=>part.id===slot)||!/^(tw|us|eu|kr)-house-\d+$/.test(market)||!equipmentClass(classId)||!Number.isInteger(level)||level<1||level>60||!equipmentSpec(classId,spec)||!['dungeon','battleground'].includes(purpose))return Response.json({error:'搜尋條件不正確。'},{status:400});
 const faction=classifyMarket({id:market,label:'',faction:'alliance'}).faction;
 const options:EquipmentOptions={classId,level,minLevel:1,spec,purpose:purpose as EquipmentOptions['purpose'],faction,onlyBuyable:false,budget:null,locks:{}};
 const data=await growthData(parseLocale(p.get('locale')),market,{includePrices:false});
 if(!data)return Response.json({items:[]},{headers:{'Cache-Control':'no-store'}});
 const term=query.toLocaleLowerCase();
 const items=data.items.filter(item=>equipmentEligible(item,slot,{},options,equipmentWeights(options))&&(item.name.toLocaleLowerCase().includes(term)||item.english.toLocaleLowerCase().includes(term))).sort((a,b)=>{
  const aStart=a.name.toLocaleLowerCase().startsWith(term)||a.english.toLocaleLowerCase().startsWith(term);
  const bStart=b.name.toLocaleLowerCase().startsWith(term)||b.english.toLocaleLowerCase().startsWith(term);
  return Number(bStart)-Number(aStart)||a.name.localeCompare(b.name)||a.id-b.id;
 }).slice(0,8);
 return Response.json({items},{headers:{'Cache-Control':'no-store'}});
}
