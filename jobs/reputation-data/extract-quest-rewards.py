"""Read pinned Classic quest reputation gates as references; never execute SQL or import to a database."""
import argparse,json,hashlib,sys,re
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'source-data'))
from extract import read_tables

def extract(root):
    catalog=json.loads((root/'growth/catalog.json').read_text());factions={f['id'] for f in catalog['reputations']};items={i['id']:i for i in catalog['items']}
    dump=root/'source-import/classic.sql.gz';upstream=json.loads((root/'source-import/upstream.json').read_text())
    fields={'entry','Title','QuestLevel','MinLevel','RequiredMinRepFaction','RequiredMinRepValue','RequiredMaxRepFaction','RequiredMaxRepValue','SpecialFlags','QuestFlags','RequiredClasses','RequiredRaces','RequiredSkill','RequiredSkillValue','PrevQuestId','RequiredCondition','id','quest','Entry','Name'}
    for prefix,count in [('RewChoiceItemId',6),('RewChoiceItemCount',6),('RewItemId',4),('RewItemCount',4),('ReqItemId',4),('ReqItemCount',4)]:fields.update(f'{prefix}{i}' for i in range(1,count+1))
    data=read_tables(dump,{'quest_template','creature_involvedrelation','creature_questrelation','creature_template'},fields)
    creatures={int(n['Entry']):n['Name'] for n in data['creature_template']};ends={};starts={}
    for table,target in [('creature_involvedrelation',ends),('creature_questrelation',starts)]:
        for row in data[table]:target.setdefault(int(row['quest']),[]).append({'id':int(row['id']),'name':creatures.get(int(row['id']),f"NPC {row['id']}")})
    quests=[];skipped=[]
    for r in data['quest_template']:
        fid=int(r['RequiredMinRepFaction']);q=int(r['entry'])
        if fid not in factions:continue
        fixed=[{'id':int(r[f'RewItemId{i}']),'quantity':int(r[f'RewItemCount{i}'])} for i in range(1,5) if int(r[f'RewItemId{i}'])>0]
        choices=[{'id':int(r[f'RewChoiceItemId{i}']),'quantity':int(r[f'RewChoiceItemCount{i}'])} for i in range(1,7) if int(r[f'RewChoiceItemId{i}'])>0]
        if not fixed and not choices:continue
        for item in fixed+choices:
            if item['id'] not in items:skipped.append({'questId':q,'itemId':item['id'],'reason':'item absent from catalogue'})
        quests.append({'id':q,'title':r['Title'],'factionId':fid,'minValue':int(r['RequiredMinRepValue']),'maxValue':int(r['RequiredMaxRepValue']) if int(r['RequiredMaxRepFaction'])==fid else None,'minimumLevel':int(r['MinLevel']),'level':int(r['QuestLevel']),'repeatable':bool(int(r['SpecialFlags'])&1) and not bool(int(r['QuestFlags'])&(0x1000|0x8000)),'classMask':int(r['RequiredClasses']),'raceMask':int(r['RequiredRaces']),'skillId':int(r.get('RequiredSkill',0)),'skillValue':int(r.get('RequiredSkillValue',0)),'previousQuestId':int(r.get('PrevQuestId',0)),'conditionId':int(r.get('RequiredCondition',0)),'costItems':[{'id':int(r[f'ReqItemId{i}']),'quantity':int(r[f'ReqItemCount{i}'])} for i in range(1,5) if int(r[f'ReqItemId{i}'])>0],'fixedRewards':fixed,'choiceRewards':choices,'starters':starts.get(q,[]),'enders':ends.get(q,[]),'confirmed':False})
    return {'version':1,'source':{'name':'CMaNGOS Classic DB','revision':upstream['commit'],'url':f"https://github.com/cmangos/classic-db/tree/{upstream['commit']}",'checksum':hashlib.sha256(dump.read_bytes()).hexdigest()},'notice':'Explicit quest reputation gates only. Reference data does not confirm current Forever availability. Item reputation requirements and quest availability are distinct.','quests':quests,'skipped':skipped}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--data',type=Path,default=Path('.data'));p.add_argument('--addon-data',type=Path);p.add_argument('--output',type=Path,default=Path('src/data/reputation-quest-rewards.json'));args=p.parse_args();result=extract(args.data)
    if args.addon_data:
        sys.path.insert(0,str(Path(__file__).resolve().parent));from lua_table import LuaTable
        def locale(code):
            text=(args.addon_data/'Locales'/f'{code}.lua').read_text();return LuaTable(text[text.index('_freeze({')+len('_freeze('):]).read()
        en,zh=locale('enUS'),locale('zhTW');raw={i['id']:i for i in json.loads((args.data/'growth/catalog.json').read_text())['items']};wanted={r['id'] for q in result['quests'] for r in q['fixedRewards']+q['choiceRewards']+q['costItems']}
        result['itemNames']={str(id):{'zh-TW':zh.get('item',{}).get(id)} for id in wanted if id in raw and en.get('item',{}).get(id,'').casefold()==raw[id]['n'].casefold() and zh.get('item',{}).get(id)}
        for q in result['quests']:
            for npc in q['starters']+q['enders']:
                if en.get('npc',{}).get(npc['id'],'').casefold()==npc['name'].casefold() and zh.get('npc',{}).get(npc['id']):npc['zhTW']=zh['npc'][npc['id']]
    # Already fetched official item detail names take precedence over addon translations.
    wanted={r['id'] for q in result['quests'] for r in q['fixedRewards']+q['choiceRewards']+q['costItems']}
    for iid in wanted:
        for locale in ['zh-TW','en','ko']:
            file=args.data/'item-details'/f'tw-{locale}-{iid}.json'
            if not file.exists():continue
            saved=json.loads(file.read_text());name=saved.get('name')
            if saved.get('id')!=iid or saved.get('source')!='forever' or not isinstance(name,str) or not name.strip():continue
            if locale=='zh-TW' and not re.search('[\u4e00-\u9fff]',name):continue
            result.setdefault('itemNames',{}).setdefault(str(iid),{})[locale]=name
            result.setdefault('nameSources',{})[f'{iid}:{locale}']={'source':'forever-item-cache','checkedAt':saved.get('checkedAt')}
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'quests':len(result['quests']),'skipped':result['skipped']}))
