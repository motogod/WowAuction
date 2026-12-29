"""Build supplemental offers from an existing DungeonsForeverProf installation, without DB writes."""
import argparse,json,hashlib
from pathlib import Path
from collections import Counter
from lua_table import LuaTable

def generated(root,name):
    text=(root/(name+'.lua')).read_text()
    return LuaTable(text[text.index('  return {')+len('  return '):]).read()
def locale(root,name):
    text=(root/'Locales'/(name+'.lua')).read_text()
    return LuaTable(text[text.index('_freeze({')+len('_freeze('):]).read()
def build(root,catalog):
    sources=generated(root,'Sources');entities=generated(root,'Entities');names={code:locale(root,code) for code in ['enUS','zhTW']}
    items={i['id']:i for i in catalog['items']};factions={f['id'] for f in catalog['reputations']}
    # Only the explicitly identified commerce-camp vendors; never infer from a vendor's discount faction.
    commerce={**{n:2587 for n in range(248196,248203)},**{n:2586 for n in range(256729,256736)},256384:2587,256389:2586,256400:2587,256736:2586,256672:2587,256742:2586}
    offers=[];vendors={};skipped=[]
    for iid,entry in sources['vendorOffers'].items():
        for offer in entry['offers']:
            conditions=offer.get('conditions',[])
            rep=[c for c in conditions if c.get('kind')=='reputation']
            # Unsupported additional predicates are not silently treated as satisfied.
            if len(rep)!=len(conditions):continue
            npc=offer['npcID'];favor=[c for c in offer.get('currencies',[]) if c.get('currencyID')==3402]
            faction=rep[0]['factionID'] if len(rep)==1 else commerce.get(npc) if not rep and favor else None
            if faction not in factions:continue
            if iid not in items:skipped.append({'itemId':iid,'vendorId':npc,'reason':'item absent from catalog'});continue
            # Currency and barter costs must be fully representable; do not present partial prices.
            if len(offer.get('currencies',[]))>1 or offer.get('costItems'):continue
            rank=rep[0]['minStanding']-1 if rep else -1
            if not -1<=rank<=7:continue
            rank_url=''
            if iid==250387 and faction in [2586,2587] and rank==-1:
                rank=5;rank_url='https://www.azebott.com/recipe/1250800-elixir-of-the-grizzly'
            cost=offer.get('currencies',[{}])[0] if offer.get('currencies') else {}
            amount=cost.get('amount',0)
            if amount<0 or offer.get('priceCopper',0)<0:continue
            offers.append({'factionId':faction,'itemId':iid,'vendorId':npc,'rank':rank,'rankSourceUrl':rank_url,'currencyId':cost.get('currencyID',0),'quantity':amount,'price':offer.get('priceCopper',0),'bundleSize':offer.get('bundleSize',1)})
            if npc not in vendors:
                entity=entities['npcs'].get(npc,{});spawn=next(iter(entity.get('spawns',[])),{})
                vendors[npc]={'id':npc,'name':names['enUS'].get('npc',{}).get(npc,f'NPC {npc}'),'zhTW':names['zhTW'].get('npc',{}).get(npc,''),'zone':names['enUS'].get('zone',{}).get(spawn.get('areaID'),''),'zhTWZone':names['zhTW'].get('zone',{}).get(spawn.get('areaID'),''),'coordinates':f"{spawn['x']}, {spawn['y']}" if 'x' in spawn and 'y' in spawn else ''}
    localized={str(i):{'zh-TW':names['zhTW'].get('item',{}).get(i,'')} for i in {o['itemId'] for o in offers}}
    return {'version':1,'source':'DungeonsForever 2.2.48 profession vendor reference','sourceFiles':{n:hashlib.sha256((root/n).read_bytes()).hexdigest() for n in ['Sources.lua','Entities.lua','Locales/zhTW.lua','Locales/enUS.lua']},'notice':'Vendor relationship reference, not official availability proof. Preserve existing gates. Unknown standing remains -1; currency IDs are not item IDs.','offers':offers,'vendors':list(vendors.values()),'names':localized,'currencies':{'3402':{'en':"Merchant’s Favor",'zh-TW':'商人貢獻點','ko':'상인의 호의'}},'skipped':skipped}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('addon_data',type=Path);p.add_argument('--catalog',type=Path,default=Path('.data/growth/catalog.json'));p.add_argument('--output',type=Path,default=Path('src/data/reputation-vendor-reference.json'));args=p.parse_args()
    result=build(args.addon_data,json.loads(args.catalog.read_text()));args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'offers':len(result['offers']),'factions':dict(Counter(o['factionId'] for o in result['offers'])),'vendors':len(result['vendors']),'skipped':len(result['skipped'])}))
