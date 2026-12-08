"""Extract explicit Classic quest reputation rewards; no SQL execution or live DB changes."""
import json,sys
from pathlib import Path
from extract import read_tables
root=Path(sys.argv[1] if len(sys.argv)>1 else '.data')
columns={'entry','Title','QuestLevel','RequiredRaces','SpecialFlags','QuestFlags'}|{f'ReqItemId{i}' for i in range(1,5)}|{f'ReqItemCount{i}' for i in range(1,5)}|{f'RewRepFaction{i}' for i in range(1,6)}|{f'RewRepValue{i}' for i in range(1,6)}
rows=read_tables(root/'source-import/classic.sql.gz',{'quest_template'},columns)['quest_template']
factions={}
for row in rows:
    for i in range(1,6):
        faction,points=int(row[f'RewRepFaction{i}']),int(row[f'RewRepValue{i}'])
        if faction<=0 or points<=0:continue
        races=int(row['RequiredRaces'])
        side='a' if races and races&77 and not races&178 else 'h' if races and races&178 and not races&77 else ''
        # CMaNGOS SpecialFlags bit 0 marks repeatable; require explicit item objectives.
        # Calendar-reset quests are not unlimited turn-ins.
        repeatable=bool(int(row['SpecialFlags'])&1) and not bool(int(row['SpecialFlags'])&4) and not bool(int(row['QuestFlags'])&(0x1000|0x8000)) and any(int(row[f'ReqItemId{j}'])>0 and int(row[f'ReqItemCount{j}'])>0 for j in range(1,5))
        factions.setdefault(str(faction),[]).append({'id':int(row['entry']),'t':row['Title'],'v':points,'lv':int(row['QuestLevel']),'side':side,'repeatableTurnIn':repeatable})
output={'version':1,'source':'CMaNGOS Classic DB','url':'https://github.com/cmangos/classic-db','factions':factions}
(root/'growth/reputation-quests.json').write_text(json.dumps(output,ensure_ascii=False))
print('Extracted',sum(map(len,factions.values())),'quest reputation relationships; Everlook:',len(factions.get('577',[])))
