import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeType,recipeTypeOptions,matchesRecipeType} from '../src/lib/recipe-types';
import {filterRecipeList,type RecipeEntry} from '../src/lib/recipe-list';
import type {ItemClassification} from '../src/lib/item-categories';
const recipe=(id:number,classification?:ItemClassification):RecipeEntry=>({key:String(id),name:`Plans ${id}`,english:`Plans ${id}`,profession:'鍛造',skill:300,itemLevel:60,source:'forever',book:{id:id+100,name:'Plans',quality:'RARE',classification:{classId:9,subclassId:4,className:'配方',subclassName:'鍛造',source:'forever'}},craftedItem:classification?{id,name:`Item ${id}`,classification}:undefined,reagents:[],quantity:null,sources:[]});
const classification=(classId:number,subclassId:number,inventoryType?:string):ItemClassification=>({classId,subclassId,inventoryType,className:'',subclassName:'其他',source:'forever'});
test('category options follow verified output armor materials and weapon kinds, never the recipe book',()=>{
 const rows=[recipe(1,classification(4,4,'CHEST')),recipe(2,classification(4,3,'FEET')),recipe(3,classification(2,7)),recipe(4,classification(2,8)),recipe(5)];
 assert.deepEqual(recipeTypeOptions(rows).map(option=>option.label),['鎧甲','鎖甲','單手劍','雙手劍','未分類']);
 assert.equal(recipeType(rows[4]).id,'unknown');assert.ok(matchesRecipeType(rows[2],'2:7'));assert.ok(!matchesRecipeType(rows[3],'2:7'));assert.ok(rows.every(row=>matchesRecipeType(row,'all')));
});
test('armor slots share material categories while accessories stay distinct',()=>{
 const rows=[recipe(1,classification(4,1,'ROBE')),recipe(2,classification(4,1,'HEAD')),recipe(3,classification(4,1,'CLOAK')),recipe(4,classification(4,0,'FINGER'))];
 const options=recipeTypeOptions(rows);assert.equal(options.find(option=>option.label==='布甲')?.count,2);assert.equal(options.find(option=>option.label==='披風')?.count,1);assert.equal(options.find(option=>option.label==='戒指')?.count,1);assert.equal(options.reduce((sum,option)=>sum+option.count,0),rows.length);
});
test('all miscellaneous classifications share one filter option and count',()=>{
 const rows=[recipe(1,classification(0,0)),recipe(2,classification(1,0)),recipe(3,classification(7,0))];
 const options=recipeTypeOptions(rows);
 assert.deepEqual(options,[{id:'other',label:'其他',count:3}]);
 assert.ok(rows.every(row=>matchesRecipeType(row,'other')));
});
test('category filtering composes with profession, search, quality and descending skills',()=>{
 const rows=[{...recipe(1,classification(4,4)),name:'Plate chest',skill:200},{...recipe(2,classification(4,4)),name:'Plate boots',skill:300},{...recipe(3,classification(4,3)),name:'Mail',profession:'製皮'}];
 const filtered=filterRecipeList(rows,'鍛造','Plate','en',['RARE']).filter(row=>matchesRecipeType(row,'4:4'));
 assert.deepEqual(filtered.map(row=>row.key),['2','1']);assert.equal(recipeTypeOptions([]).length,0);
});
