import type {GrowthRoute} from './growth';
export function equipmentRouteAvailable(route:GrowthRoute,faction?:string){
 const side=route.side?.toLowerCase();
 return (!faction||faction==='neutral'||!side||!['alliance','horde','a','h'].includes(side)||side===faction||side===(faction==='horde'?'h':'a'))
 &&(route.confirmed||route.kind==='reputation'&&route.documented===true&&!!route.rep&&route.rep.rank>=0&&route.rep.rank<=7)
 &&!!route.name.trim()&&(route.kind!=='craft'||!!route.recipe);
}
