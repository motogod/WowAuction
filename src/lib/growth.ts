import type {Locale} from './locales';
export const growthSlots=[
 {id:'head',name:'頭部',inventory:[1],side:'left'},{id:'neck',name:'頸部',inventory:[2],side:'left'},{id:'shoulder',name:'肩部',inventory:[3],side:'left'},{id:'back',name:'背部',inventory:[16],side:'left'},{id:'chest',name:'胸部',inventory:[5,20],side:'left'},{id:'shirt',name:'襯衣',inventory:[4],side:'left'},{id:'tabard',name:'外袍',inventory:[19],side:'left'},{id:'wrist',name:'手腕',inventory:[9],side:'left'},
 {id:'hands',name:'手部',inventory:[10],side:'right'},{id:'waist',name:'腰部',inventory:[6],side:'right'},{id:'legs',name:'腿部',inventory:[7],side:'right'},{id:'feet',name:'腳部',inventory:[8],side:'right'},{id:'ring1',name:'戒指一',inventory:[11],side:'right'},{id:'ring2',name:'戒指二',inventory:[11],side:'right'},{id:'trinket1',name:'飾品一',inventory:[12],side:'right'},{id:'trinket2',name:'飾品二',inventory:[12],side:'right'},
 {id:'mainhand',name:'主手',inventory:[13,17,21],side:'bottom'},{id:'offhand',name:'副手',inventory:[13,14,22,23],side:'bottom'},{id:'ranged',name:'遠程／聖物',inventory:[15,25,26,28],side:'bottom'},
] as const;
export type GrowthSlot=typeof growthSlots[number]['id'];
export const growthClasses=[{id:1,name:'戰士',armor:4,weapons:[0,1,2,3,4,5,6,7,8,10,13,15,16,18],roles:['melee','tank']},{id:2,name:'聖騎士',armor:4,weapons:[0,1,4,5,6,7,8],roles:['melee','tank','healer']},{id:3,name:'獵人',armor:3,weapons:[0,1,2,3,6,7,8,10,13,15,18],roles:['ranged']},{id:4,name:'盜賊',armor:2,weapons:[0,2,3,7,13,15,16,18],roles:['melee']},{id:5,name:'牧師',armor:1,weapons:[4,10,15,19],roles:['caster','healer']},{id:7,name:'薩滿',armor:3,weapons:[0,1,4,5,10,13,15],roles:['melee','caster','healer']},{id:8,name:'法師',armor:1,weapons:[7,10,15,19],roles:['caster']},{id:9,name:'術士',armor:1,weapons:[7,10,15,19],roles:['caster']},{id:11,name:'德魯伊',armor:2,weapons:[4,5,6,10,13,15],roles:['melee','tank','caster','healer']}] as const;
export const growthRoles={melee:'近戰輸出',ranged:'遠程物理',caster:'法術輸出',healer:'治療',tank:'坦克'};
export type GrowthRole=keyof typeof growthRoles;
export const growthRanks=['仇恨','敵對','不友善','中立','友善','尊敬','崇敬','崇拜'];
export const growthStats:Record<number,string>={3:'敏捷',4:'力量',5:'智力',6:'精神',7:'耐力',12:'防禦',13:'閃躲',14:'招架',15:'格擋',16:'近戰命中',17:'遠程命中',18:'法術命中',19:'近戰致命',20:'遠程致命',21:'法術致命',31:'命中等級',32:'致命等級',36:'加速等級',37:'熟練等級',38:'攻擊強度',39:'遠程攻擊強度',41:'治療強度',42:'法術傷害',43:'每五秒回魔',45:'法術強度',48:'格擋值',51:'火焰抗性',52:'冰霜抗性',54:'暗影抗性',55:'自然抗性',56:'秘法抗性',84:'神聖傷害',85:'火焰傷害',86:'自然傷害',87:'冰霜傷害',88:'暗影傷害',89:'秘法傷害'};
export type GrowthWeights=Record<string,number>;
export function defaultGrowthWeights(role:GrowthRole):GrowthWeights{
 const common={'7':.2};return {...common,...({melee:{'4':1,'3':.6,'38':.45,'31':1.3,'32':1,'dps':4},ranged:{'3':1,'39':.5,'38':.25,'31':1.3,'32':1,'dps':4},caster:{'5':.5,'6':.1,'45':1,'42':1,'18':1.3,'31':1,'32':.7},healer:{'5':.6,'6':.6,'41':1,'45':1,'43':2},tank:{'7':1,'4':.3,'12':1.2,'13':1,'14':1,'15':.8,'48':.3,'armor':.02}} as Record<GrowthRole,GrowthWeights>)[role]};
}
export type RepGate={id:number;name:string;rank:number;side?:string};
export type GrowthItem={id:number;name:string;english:string;icon:string;quality:number;level:number;requiredLevel:number;classId:number;subclass:number;inventory:number;classMask?:number;side?:string;unique?:boolean;stats:[number,number][];armor:number;dps:number;effects:string[];rep?:RepGate;routes:GrowthRoute[]};
export type GrowthMaterial={id:number;name:string;icon:string;quantity:number};
export type GrowthRecipe={id:number;name:string;profession:string;skill:number|null;output:number|null;reagents:GrowthMaterial[];book?:{id:number;name:string;icon:string;rep?:RepGate;routes:GrowthRoute[]}};
export type GrowthRoute={choice?:boolean;repeatable?:boolean;key:string;kind:'dungeon'|'reputation'|'craft'|'quest'|'vendor'|'world';name:string;detail?:string;confirmed:boolean;documented?:boolean;reference?:boolean;side?:string;rep?:RepGate;recipe?:GrowthRecipe};
export type GrowthGoal={slot:GrowthSlot;itemId:number;routeKey?:string;done:boolean;craftMode?:'self'|'order'};
export type GrowthPlan={version:1;classId:number;role:GrowthRole;level:number;equipped:Partial<Record<GrowthSlot,number>>;goals:GrowthGoal[];reputations:Record<string,number>;materials:Record<string,number>;learned:number[];weights:GrowthWeights};
export const defaultGrowthPlan=():GrowthPlan=>({version:1,classId:1,role:'melee',level:60,equipped:{},goals:[],reputations:{},materials:{},learned:[],weights:defaultGrowthWeights('melee')});
export function growthScore(item:GrowthItem,weights:GrowthWeights):number{return item.stats.reduce((sum,[id,value])=>sum+value*(weights[id]??0),0)+item.dps*(weights.dps??0)+item.armor*(weights.armor??0);}
export function growthEligible(item:GrowthItem,classId:number,level:number,slot:GrowthSlot,faction:string):boolean{
 const cls=growthClasses.find(c=>c.id===classId),part=growthSlots.find(s=>s.id===slot);if(!cls||!part||!(part.inventory as readonly number[]).includes(item.inventory)||item.requiredLevel>level)return false;
 if(item.classMask&&!(item.classMask&(1<<(classId-1))))return false;
 if(item.side&&faction!=='neutral'&&item.side!==(faction==='horde'?'h':'a'))return false;
 if(item.classId===2)return (cls.weapons as readonly number[]).includes(item.subclass)&&!(slot==='offhand'&&![1,3,4,7].includes(classId));
 if(item.classId!==4)return false;
 if([0,5].includes(item.subclass))return true;
 if(item.subclass===6)return [1,2,7].includes(classId);
 if(item.subclass>=7)return ({7:2,8:11,9:7} as Record<number,number>)[item.subclass]===classId;
 const armor=level<40&&[1,2,3,7].includes(classId)?cls.armor-1:cls.armor;return item.subclass<=armor;
}
export function parseGrowthPlan(value:unknown):GrowthPlan{
 const fallback=defaultGrowthPlan();if(!value||typeof value!=='object')return fallback;const p=value as any;
 const cls=growthClasses.find(c=>c.id===p.classId)??growthClasses[0];const role=(cls.roles as readonly string[]).includes(p.role)?p.role:cls.roles[0];
 const validSlot=(id:string):id is GrowthSlot=>growthSlots.some(s=>s.id===id);const positive=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
 const equipped=Object.fromEntries(Object.entries(p.equipped??{}).filter(([slot,id])=>validSlot(slot)&&positive(id)));
 const goals:GrowthGoal[]=[];for(const goal of Array.isArray(p.goals)?p.goals:[]){if(!goal||!validSlot(goal.slot)||!positive(goal.itemId)||goals.some(g=>g.slot===goal.slot))continue;goals.push({slot:goal.slot,itemId:goal.itemId,done:goal.done===true,...(typeof goal.routeKey==='string'?{routeKey:goal.routeKey.slice(0,160)}:{}),craftMode:goal.craftMode==='order'?'order':'self'});}
 const numeric=(raw:any,max:number)=>Object.fromEntries(Object.entries(raw&&typeof raw==='object'?raw:{}).filter(([key,v])=>/^\d+$/.test(key)&&typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max));
 const weights=Object.fromEntries(Object.entries(p.weights&&typeof p.weights==='object'?p.weights:defaultGrowthWeights(role)).filter(([k,v])=>(/^\d+$/.test(k)||['dps','armor'].includes(k))&&typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100));
 return {version:1,classId:cls.id,role,level:Math.min(60,Math.max(1,Number.isFinite(p.level)?Math.floor(p.level):60)),equipped,goals,reputations:numeric(p.reputations,7) as Record<string,number>,materials:numeric(p.materials,100000) as Record<string,number>,learned:(Array.isArray(p.learned)?p.learned:[]).filter(positive).slice(0,200),weights:weights as GrowthWeights};
}
export function assignGrowthEquipment(plan:GrowthPlan,slot:GrowthSlot,item:GrowthItem):GrowthPlan{
 const equipped={...plan.equipped,[slot]:item.id};if(slot==='mainhand'&&item.inventory===17)delete equipped.offhand;
 if(item.unique)for(const key of Object.keys(equipped) as GrowthSlot[])if(key!==slot&&equipped[key]===item.id)delete equipped[key];
 return {...plan,equipped};
}
export type GrowthActivity={key:string;route:GrowthRoute;goals:{goal:GrowthGoal;item:GrowthItem}[]};
export function growthActivities(goals:GrowthGoal[],items:Map<number,GrowthItem>,learned:number[]=[]):GrowthActivity[]{
 const groups=new Map<string,GrowthActivity>();for(const goal of goals){if(goal.done)continue;const item=items.get(goal.itemId);if(!item)continue;const route=item.routes.find(r=>r.key===goal.routeKey)??item.routes[0];if(!route)continue;const entry=groups.get(route.key)??{key:route.key,route,goals:[]};entry.goals.push({goal,item});groups.set(route.key,entry);
  // A recipe book can itself require reputation; expose that prerequisite as an activity.
  const needsBook=goal.craftMode!=='order'&&route.recipe&&!learned.includes(route.recipe.id);
  const gate=needsBook?route.recipe?.book?.rep:undefined;if(gate){const key=`rep:${gate.id}:${gate.rank}`,repRoute:GrowthRoute={key,kind:'reputation',name:gate.name,rep:gate,confirmed:false};const activity=groups.get(key)??{key,route:repRoute,goals:[]};activity.goals.push({goal,item});groups.set(key,activity);}
  const bookRoute=needsBook?route.recipe?.book?.routes.find(r=>r.kind!=='reputation'):undefined;
  if(bookRoute){const activity=groups.get(bookRoute.key)??{key:bookRoute.key,route:bookRoute,goals:[]};if(!activity.goals.some(g=>g.goal.slot===goal.slot))activity.goals.push({goal,item});groups.set(bookRoute.key,activity);}
 }
 return [...groups.values()].sort((a,b)=>b.goals.length-a.goals.length||a.key.localeCompare(b.key));
}
export function growthMaterials(goals:GrowthGoal[],items:Map<number,GrowthItem>):GrowthMaterial[]{
 const result=new Map<number,GrowthMaterial>();for(const goal of goals){if(goal.done)continue;const item=items.get(goal.itemId),route=item?.routes.find(r=>r.key===goal.routeKey)??item?.routes[0];const recipe=route?.recipe;if(!recipe||recipe.output===null)continue;for(const material of recipe.reagents){const existing=result.get(material.id);const quantity=material.quantity;result.set(material.id,{...material,quantity:(existing?.quantity??0)+quantity});}}
 return [...result.values()];
}
