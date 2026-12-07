"""Extend reputation rewards from the existing, pinned CMaNGOS reference dump.
SQL is parsed as data, never executed. No website HTML is imported.
"""
import sys,json,os,hashlib
from collections import defaultdict
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'source-data'))
from extract import read_tables,vendor_links,localized_names
# Reputation-associated vendors. Vendor access starts at Friendly for battlegrounds.
# Cross-checked against wowamobi.com/sets; the individual item gates come from SQL.
GATES=json.loads(Path(__file__).with_name('vendor-gates.json').read_text());VENDORS={int(k):tuple(v) for k,v in GATES['vendors'].items()}

def condition_rank(entry,faction,conditions,trail=()):
    if not entry:return 0
    if entry in trail:return None
    row=conditions.get(entry)
    if not row or int(row['flags']):return None
    kind=int(row['type']);a=int(row['value1']);b=int(row['value2'])
    if kind==5:return b if a==faction else None
    if kind in (-1,-2):
        left=condition_rank(a,faction,conditions,trail+(entry,));right=condition_rank(b,faction,conditions,trail+(entry,))
        if kind==-1:return max(left,right) if left is not None and right is not None else None
        candidates=[r for r in (left,right) if r is not None];return min(candidates) if candidates else None
    return None

def main(root):
    root=Path(root);base=json.loads((root/'growth/catalog.json').read_text());upstream=json.loads((root/'source-import/upstream.json').read_text());dump=root/'source-import'/f"{upstream['commit']}.sql.gz"
    if not dump.exists():dump=root/'source-import/classic.sql.gz'
    data=read_tables(dump,{'creature_template','creature','npc_vendor','npc_vendor_template','conditions','item_template'})
    if any(not data.get(table) for table in ['creature_template','npc_vendor','conditions','item_template']):raise ValueError('Incomplete reference dump; existing output preserved')
    items={int(i['entry']):i for i in data['item_template']};raw={i['id']:i for i in base['items']};factions={f['id'] for f in base['reputations']};conditions={int(c['condition_entry']):c for c in data['conditions']}
    rewards={};vendors={};skipped=0
    for iid,creature,link in vendor_links(data,set(raw)):
        item=items[iid];npc=int(creature['Entry']);mapped=VENDORS.get(npc);faction=mapped[0] if mapped else int(item['RequiredReputationFaction'])
        if faction not in factions:continue
        floor=mapped[1] if mapped and mapped[0]==faction else 0
        gate=condition_rank(link['conditionId'],faction,conditions)
        if gate is None:skipped+=1;continue
        rank=max(int(item['RequiredReputationRank']),floor,gate,GATES['minimumRanks'].get(str(iid),0) if mapped else 0)
        if not 0<=rank<=7:continue
        key=(faction,iid);entry=rewards.setdefault(key,dict(factionId=faction,itemId=iid,rank=rank,vendorIds=[],price=int(item['BuyPrice']),priceQuantity=max(1,int(item['BuyCount'])),conditionIds=[]))
        entry['rank']=min(entry['rank'],rank)
        if npc not in entry['vendorIds']:entry['vendorIds'].append(npc)
        if link['conditionId'] not in entry['conditionIds']:entry['conditionIds'].append(link['conditionId'])
        vendors[npc]=dict(id=npc,name=creature['Name'],zone='',coordinates='',confirmed=False)
    # Reuse the already-audited locale identity matching from the acquisition importer.
    names_dir=next((root/'source-import').glob('names-*'),None)
    if names_dir:
        names=read_tables(names_dir/'creature_template.sql',{'creature_template'},{'entry','name'})
        translations=read_tables(names_dir/'creature_template_locale.sql',{'creature_template_locale'},{'entry','locale','Name'})
        classic_names={int(c['Entry']):c['Name'] for c in data['creature_template']};other_names={int(c['entry']):c['name'] for c in names['creature_template']}
        for locale,target in [('zhTW','zh-TW'),('koKR','ko')]:
            mapping=localized_names(classic_names,other_names,translations['creature_template_locale'],locale)
            for npc,vendor in vendors.items():
                if npc in mapping:vendor.setdefault('localized',{})[target]=mapping[npc]
    # Existing acquisition data already has normalized map positions and localized names.
    extracted=root/'source-import/extracted.json'
    if extracted.exists():
        payload=json.loads(extracted.read_text())
        for source in payload.values():
            for vendor in source.get('vendors',[]):
                npc=vendor.get('id',vendor.get('entry'))
                if npc in vendors:vendors[npc].update({k:vendor[k] for k in ['zone','coordinates'] if k in vendor})
    official={}
    wanted_ids={r['itemId'] for r in rewards.values()}
    for f in base['reputations']:
        for entries in f.get('ranks',{}).values():
            for reward in entries:wanted_ids.update([reward['id']]+reward.get('ids',[]))
    wanted_ids.update(i['id'] for i in base['items'] if i.get('rep') and i['rep'][0] in factions)
    for iid in wanted_ids:
        for version in ['forever','classic1x']:
            file=root/'multilang-cache'/f'{version}-_data_wow_item_{iid}.json'
            if not file.exists():continue
            cache=json.loads(file.read_text());item=cache.get('data',{})
            if item.get('id')!=iid:continue
            official[str(iid)]=dict(source=version,checkedAt=cache.get('at'),purchasePrice=item.get('purchase_price'),purchaseQuantity=item.get('purchase_quantity',1),localized=item.get('name',{}))
            break
    for faction,minimum in [(730,36),(729,36),(890,73),(889,73),(589,1)]:
        if sum(r['factionId']==faction for r in rewards.values())<minimum:raise ValueError(f'Incomplete reputation faction {faction}; existing output preserved')
    result=dict(version=1,source=dict(name='CMaNGOS Classic DB',revision=upstream['commit'],url=f"https://github.com/cmangos/classic-db/tree/{upstream['commit']}",checksum=hashlib.sha256(dump.read_bytes()).hexdigest()),rewards=list(rewards.values()),vendors=list(vendors.values()),official=official,reviewIds=GATES.get('reviewIds',[]),vendorGateSource=GATES,notes=['Classic 1.12 reference only; not proof of Forever availability.','Battleground vendor Friendly floor cross-checked with https://wowamobi.com/sets.','Wintersaber vendor Exalted floor: Classic reference; verify in game.'])
    target=root/'growth/reputation-reference.json';temporary=target.with_name(f'reputation-reference.{os.getpid()}.tmp');temporary.write_text(json.dumps(result,ensure_ascii=False));os.replace(temporary,target)
    print(json.dumps(dict(referenceRewards=len(rewards),vendors=len(vendors),officialItems=len(official),unsupportedConditionsSkipped=skipped)))
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)>1 else '.data')
