export type ItemClassification={classId:number;subclassId:number;className:string;subclassName:string;inventoryType?:string;source:'forever'|'classic1x'};
export type CategoryPart={id:string;label:string};
export type CategoryNode=CategoryPart&{count:number;children:CategoryNode[]};
export function parseClassification(data:any,source:ItemClassification['source']):ItemClassification|null{
 if(!data||typeof data!=='object')return null;
 if(!Number.isInteger(data.item_class?.id)||!Number.isInteger(data.item_subclass?.id))return null;
 return {classId:data.item_class.id,subclassId:data.item_subclass.id,className:typeof data.item_class.name==='string'?data.item_class.name:'其他',subclassName:typeof data.item_subclass.name==='string'?data.item_subclass.name:'其他',inventoryType:data.inventory_type?.type,source};
}
const part=(id:string,label:string):CategoryPart=>({id,label});
const slots:Record<string,string>={HEAD:'頭部',SHOULDER:'肩部',CHEST:'胸部',ROBE:'胸部',WAIST:'腰部',LEGS:'腿部',FEET:'腳部',WRIST:'手腕',HAND:'手部',HANDS:'手部',RELIC:'聖物',NECK:'頸部',CLOAK:'披風',FINGER:'手指',TRINKET:'飾品',HOLDABLE:'副手物品',SHIELD:'盾牌',BODY:'襯衣',TABARD:'外袍'};
export function itemCategoryPath(c?:ItemClassification|null):CategoryPart[]{
 if(!c)return [part('unknown','未分類')];
 const leaf=part(`class-${c.classId}-sub-${c.subclassId}`,c.subclassName);
 if(c.classId===2){
 const one=[0,4,7,13,15,19],two=[1,5,6,8,10],ranged=[2,3,16,18];
 const group=one.includes(c.subclassId)?part('one-handed','單手武器'):two.includes(c.subclassId)?part('two-handed','雙手武器'):ranged.includes(c.subclassId)?part('ranged','遠程武器'):part('other','其他');
 return [part('weapons','武器'),group,leaf];
 }
 if(c.classId===4){
 const root=part('armor','護甲');
 if([7,8,9].includes(c.subclassId))return [root,part('relics','聖物'),leaf];
 const slot=c.inventoryType==='HANDS'?'HAND':c.inventoryType??'';
 if([0,6].includes(c.subclassId)||['NECK','CLOAK','FINGER','TRINKET','HOLDABLE','SHIELD','BODY','TABARD'].includes(slot))return [root,part('other','其他'),part(slot==='SHIELD'||c.subclassId===6?'SHIELD':slot||leaf.id,slots[slot]??(c.subclassId===6?'盾牌':c.subclassName))];
 const material=part(`material-${c.subclassId}`,({1:'布甲',2:'皮甲',3:'鎖甲',4:'鎧甲'} as Record<number,string>)[c.subclassId]??c.subclassName);
 return [root,material,...(slots[slot]?[part(slot==='ROBE'?'CHEST':slot,slots[slot])]:[])];
 }
 if(c.classId===1||c.classId===11){
 const group=c.classId===11?part('ammo','彈藥容器'):[0,1].includes(c.subclassId)?part('standard','一般容器'):part('reagents','材料專用包');
 return [part('containers','容器'),group,leaf];
 }
 if(c.classId===0){const root=part('consumables','消耗品');return [root,...(/強化/.test(c.subclassName)?[part('enhancements','物品強化')]:[]),leaf];}
 const root=({7:part('trade-goods','商品／材料'),6:part('projectiles','彈藥'),9:part('recipes','配方'),12:part('quests','任務物品'),15:part('miscellaneous','雜項')} as Record<number,CategoryPart>)[c.classId];
 if(root)return c.classId===12?[root]:[root,leaf];
 return [part('miscellaneous','雜項'),part(`class-${c.classId}`,c.className),leaf];
}
export const categoryKey=(path:CategoryPart[])=>path.map(p=>p.id).join('/');
export function matchesItemCategory(classification:ItemClassification|null|undefined,selection:string):boolean{
 const key=categoryKey(itemCategoryPath(classification));return selection==='all'||key===selection||key.startsWith(selection+'/');
}
const order=['weapons','armor','containers','consumables','trade-goods','projectiles','recipes','quests','miscellaneous','unknown'];
export function buildCategoryTree(items:{itemId:number;classification?:ItemClassification|null}[]):CategoryNode[]{
 const roots:CategoryNode[]=[];const seen=new Set<number>();
 for(const item of items){if(seen.has(item.itemId))continue;seen.add(item.itemId);let siblings=roots;let parent='';
 for(const p of itemCategoryPath(item.classification)){const id=parent?`${parent}/${p.id}`:p.id;let node=siblings.find(n=>n.id===id);if(!node){node={id,label:p.label,count:0,children:[]};siblings.push(node);}node.count++;siblings=node.children;parent=id;}
 }
 const priorities:Record<string,string[]>={weapons:['one-handed','two-handed','ranged','other'],armor:['material-4','material-3','material-2','material-1','relics','other'],containers:['standard','ammo','reagents'],'weapons/one-handed':[0,4,7,15,13,19].map(id=>`class-2-sub-${id}`),'weapons/two-handed':[1,5,8,6,10].map(id=>`class-2-sub-${id}`),'weapons/ranged':[2,18,3,16].map(id=>`class-2-sub-${id}`),'armor/other':['NECK','CLOAK','FINGER','TRINKET','HOLDABLE','SHIELD','BODY','TABARD']};
 const sortChildren=(nodes:CategoryNode[],parent:string)=>{
  const preferred=priorities[parent]??(parent.startsWith('armor/material-')?['HEAD','SHOULDER','CHEST','WAIST','LEGS','FEET','WRIST','HAND','HANDS','RELIC']:undefined);
  const score=(node:CategoryNode)=>{const id=node.id.split('/').at(-1)!;if(preferred){const i=preferred.indexOf(id);return i<0?1000:i;}const match=/sub-(\d+)$/.exec(id);return match?(parent==='recipes'&&match[1]==='0'?1000:Number(match[1])):0;};
  nodes.sort((a,b)=>score(a)-score(b)||a.label.localeCompare(b.label,'zh-TW'));for(const n of nodes)sortChildren(n.children,n.id);
 };
 roots.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));for(const root of roots)sortChildren(root.children,root.id);return roots;
}
export function findCategory(tree:CategoryNode[],id:string):CategoryNode|undefined{for(const n of tree){if(n.id===id)return n;const child=findCategory(n.children,id);if(child)return child;}return undefined;}
export function categoryCounts(structure:CategoryNode[],counts:CategoryNode[]):CategoryNode[]{
 const lookup=new Map<string,number>();const visit=(nodes:CategoryNode[])=>{for(const n of nodes){lookup.set(n.id,n.count);visit(n.children);}};visit(counts);
 const apply=(nodes:CategoryNode[]):CategoryNode[]=>nodes.map(n=>({...n,count:lookup.get(n.id)??0,children:apply(n.children)}));return apply(structure);
}
export function categoryBreadcrumb(tree:CategoryNode[],id:string):string{for(const n of tree){if(n.id===id)return n.label;if(id.startsWith(n.id+'/')){const child=categoryBreadcrumb(n.children,id);if(child)return `${n.label} / ${child}`;}}return '';}
