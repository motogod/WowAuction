import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentType,equipmentTypeOptions} from '../src/lib/equipment-types';
test('equipment categories follow armor material, weapon kind and accessory slot',()=>{
 const classify=(classId:number,subclassId:number,inventoryType?:string)=>equipmentType({classId,subclassId,inventoryType,className:'',subclassName:'',source:'forever'});
 assert.equal(classify(4,4).label,'鎧甲');assert.equal(classify(4,3).label,'鎖甲');assert.equal(classify(4,1).label,'布甲');
 assert.equal(classify(2,1).label,'雙手斧');assert.equal(classify(4,1,'CLOAK').label,'披風');
 assert.equal(equipmentType(null).id,'unknown');
 const options=equipmentTypeOptions([{category:'equipment',equipmentType:classify(4,4)},{category:'equipment',equipmentType:classify(4,4)},{category:'recipe',equipmentType:classify(2,1)}]);
 assert.deepEqual(options,[{value:'4:4',label:'鎧甲',count:2}]);
});
