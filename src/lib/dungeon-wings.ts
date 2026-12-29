import type {DungeonBoss} from './dungeons';

// DungeonsForever 2.2.90 wing rosters, matched by English name to our catalog keys.
function wing(zh:string,en:string,ko:string,ids:number[],extra:string[]=[]){
 return {labels:{'zh-TW':zh,en,ko},keys:new Set([...ids.map(id=>'npc:'+id),...extra])};
}
const wings:Record<number,ReturnType<typeof wing>[]>={
 429:[
  wing('東區','East','동쪽',[14354,11490,13280,14327,11492,16097]),
  wing('西區','West','서쪽',[11489,11488,11487,11467,11496,11486,14506,14371]),
  wing('北區','North','북쪽',[14326,14322,14321,14323,14325,14324,11501],['object:gordok-tribute',"object:429:Knot Thimblejack's Cache"]),
 ],
 329:[
  wing('前門','Main Gate','정문',[10393,11082,10558,10516,11143,10808,11032,11120,11058,10997,10811,10813,16101,16102],["object:329:Malor's Strongbox"]),
  wing('後門','Service Entrance','후문',[10435,10809,10436,11121,10437,10438,10439,10440]),
 ],
 229:[
  wing('上層','Upper','상층',[9816,10264,10509,10899,10339,10429,10430,10363,16042],['object:229:Darkstone Tablet']),
  wing('下層','Lower','하층',[10263,9219,9196,9218,9217,9236,9237,9596,10596,10376,10584,9736,10220,10268,9718,9568,16080]),
 ],
 189:[
  wing('墓地','Graveyard','묘지',[3983,6490,6488,6489,4543,14693]),
  wing('圖書館','Library','도서관',[3974,6487],["object:189:Doan's Strongbox"]),
  wing('軍械庫','Armory','무기고',[3975]),
  wing('大教堂','Cathedral','대성당',[4542,3976,3977]),
 ],
};
export function dungeonWings(id:number,bosses:DungeonBoss[]){
 const groups=(wings[id]??[]).map(({labels,keys})=>({labels,bosses:bosses.filter(b=>!b.trash&&(keys.has(b.key)||(labels.en==='Main Gate'&&b.english==='Ezra Grimm')))}));
 if(!groups.length)return [];
 const other=bosses.filter(b=>!groups.some(g=>g.bosses.includes(b)));
 if(other.length)groups.push({labels:{'zh-TW':'其他／未分區',en:'Other / Unassigned',ko:'기타 / 미분류'},bosses:other});
 return groups;
}
