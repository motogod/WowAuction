"""Extract local Classic quest item references as data; never execute SQL."""
import json
import sys
from pathlib import Path
from extract import read_tables

root = Path(sys.argv[1] if len(sys.argv)>1 else '.data')
columns={'entry','Title','Objectives','SrcItemId','SrcItemCount'}
for prefix, maximum in [('ReqItem',4),('RewItem',4),('RewChoiceItem',6)]:
    for i in range(1,maximum+1):
        columns.update({f'{prefix}Id{i}',f'{prefix}Count{i}'})
tables=read_tables(root/'source-import/classic.sql.gz',{'quest_template'},columns)
catalog=json.loads((root/'growth/catalog.json').read_text())
known={}
for faction in catalog['reputations']:
    for quest in (faction.get('quests') or {}).get('top',[]):
        known.setdefault(quest['id'],set()).add(quest.get('t','').strip().casefold())
for sources in catalog['sources'].values():
    for source in sources:
        if source.get('t')=='quest' and source.get('q') and source.get('n'):
            known.setdefault(source['q'],set()).add(source['n'].strip().casefold())
extra=root/'growth/reputation-quests.json'
if extra.exists():
    for quests in json.loads(extra.read_text())['factions'].values():
        for quest in quests:
            known.setdefault(quest['id'],set()).add(quest['t'].strip().casefold())
result={}
for row in tables['quest_template']:
    quest_id=int(row['entry'])
    if row['Title'].strip().casefold() not in known.get(quest_id,set()):
        continue
    def items(prefix,maximum):
        return [{'id':int(row[f'{prefix}Id{i}']),'quantity':int(row[f'{prefix}Count{i}'])} for i in range(1,maximum+1) if int(row[f'{prefix}Id{i}'])>0 and int(row[f'{prefix}Count{i}'])>0]
    provided=[]
    if int(row['SrcItemId'])>0 and int(row['SrcItemCount'])>0:
        provided=[{'id':int(row['SrcItemId']),'quantity':int(row['SrcItemCount'])}]
    result[str(quest_id)]={'title':row['Title'],'objective':row['Objectives'],'required':items('ReqItem',4),'provided':provided,'rewards':items('RewItem',4),'choices':items('RewChoiceItem',6)}
output=root/'growth/quest-item-reference.json'
output.write_text(json.dumps({'version':1,'source':'CMaNGOS Classic DB','url':'https://github.com/cmangos/classic-db','quests':result},ensure_ascii=False))
print(f'Extracted {len(result)} identity-matched quest references')
print(json.dumps(result.get('4735'),ensure_ascii=False))
