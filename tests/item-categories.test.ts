import {test} from 'node:test';
import assert from 'node:assert/strict';
import {itemCategoryPath,matchesItemCategory,buildCategoryTree,categoryBreadcrumb,parseClassification,type ItemClassification} from '../src/lib/item-categories';
const classification=(classId:number,subclassId:number,inventoryType?:string):ItemClassification=>({classId,subclassId,inventoryType,className:'test',subclassName:'子類',source:'forever'});
test('armor supports category, material and slot filters, including chest and robe sharing a slot',()=>{
 const plate=classification(4,4,'HEAD');assert.deepEqual(itemCategoryPath(plate).map(p=>p.label),['護甲','鎧甲','頭部']);
 for(const key of ['all','armor','armor/material-4','armor/material-4/HEAD'])assert(matchesItemCategory(plate,key));
 assert(!matchesItemCategory(plate,'armor/material-1'));assert(!matchesItemCategory(plate,'armor/material-4/CHEST'));
 assert.equal(itemCategoryPath(classification(4,1,'ROBE')).at(-1)?.id,'CHEST');
 assert.equal(itemCategoryPath(classification(4,1,'CLOAK'))[1].id,'other');
});
test('weapon subtypes distinguish one-handed, two-handed and ranged; other game roots remain distinct',()=>{
 for(const [sub,group] of [[0,'one-handed'],[5,'two-handed'],[2,'ranged'],[20,'other']] as const)assert.equal(itemCategoryPath(classification(2,sub))[1].id,group);
 assert.equal(itemCategoryPath(classification(9,1))[0].id,'recipes');assert.equal(itemCategoryPath(classification(7,1))[0].id,'trade-goods');assert.equal(itemCategoryPath(classification(12,0)).length,1);
 assert.equal(itemCategoryPath(classification(11,0))[1].id,'ammo');assert.equal(itemCategoryPath(classification(1,2))[1].id,'reagents');
});
test('tree counts unique items, parents include descendants and breadcrumbs reflect the selection',()=>{
 const plate=classification(4,4,'HEAD'),cloth=classification(4,1,'CHEST');
 const tree=buildCategoryTree([{itemId:1,classification:plate},{itemId:1,classification:plate},{itemId:2,classification:cloth},{itemId:3}]);
 assert.equal(tree.find(n=>n.id==='armor')?.count,2);assert.equal(tree.find(n=>n.id==='unknown')?.count,1);
 assert.equal(categoryBreadcrumb(tree,'armor/material-4/HEAD'),'護甲 / 鎧甲 / 頭部');
 assert(matchesItemCategory(null,'unknown'));assert(!matchesItemCategory(null,'armor'));
});
test('API class ID zero remains a consumable; missing class fields are not guessed from names',()=>{
 const value=parseClassification({item_class:{id:0,name:'消耗品'},item_subclass:{id:1,name:'藥水'}},'forever');assert.equal(itemCategoryPath(value)[0].id,'consumables');
 assert.equal(parseClassification({name:'鎧甲頭盔'},'forever'),null);
});
test('material and weapon group ordering follows the game rather than upload order',()=>{
 const tree=buildCategoryTree([{itemId:1,classification:classification(4,1,'CHEST')},{itemId:2,classification:classification(4,4,'HEAD')},{itemId:3,classification:classification(2,2)},{itemId:4,classification:classification(2,7)}]);
 assert.equal(tree[0].id,'weapons');assert.equal(tree[0].children[0].id,'weapons/one-handed');assert.equal(tree[1].children[0].id,'armor/material-4');
});

test('market category counts preserve the complete structure including empty branches',async()=>{
 const {categoryCounts}=await import('../src/lib/item-categories');
 const a={itemId:1,classification:classification(4,4,'HEAD')},b={itemId:2,classification:classification(2,8)};
 const structure=buildCategoryTree([a,b]);
 const first=categoryCounts(structure,buildCategoryTree([a]));
 const next=categoryCounts(structure,buildCategoryTree([b]));
 const shape=(nodes:typeof structure):unknown=>nodes.map(n=>[n.id,n.label,shape(n.children)]);
 assert.deepEqual(shape(first),shape(next));
 assert.equal(first.find(n=>n.id==='weapons')?.count,0);
 assert.equal(next.find(n=>n.id==='armor')?.count,0);
 assert.equal(next.find(n=>n.id==='weapons')?.count,1);
 assert.equal(structure.find(n=>n.id==='armor')?.count,1);
});
