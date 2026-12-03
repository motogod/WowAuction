import importlib.util
import unittest
import tempfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('extract', 'jobs/source-data/extract.py')
extract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extract)

def loot(item, chance=100, group=0, ref=1):
    return dict(item=str(item), ChanceOrQuestChance=str(chance), groupid=str(group), mincountOrRef=str(ref))

class SourceTests(unittest.TestCase):
    def test_vendor_direct_shared_deduplicated_and_filtered(self):
        data = {'creature_template': [{'Entry':'5594','VendorTemplateId':'10'}],
                'npc_vendor': [{'entry':'5594','item':'12958','maxcount':'0','condition_id':'0'}],
                'npc_vendor_template': [{'entry':'10','item':'12958','maxcount':'0'},
                                        {'entry':'10','item':'99','maxcount':'2','incrtime':'600','condition_id':'3'},
                                        {'entry':'10','item':'100'}]}
        rows = list(extract.vendor_links(data, {12958,99}))
        self.assertEqual([r[0] for r in rows], [12958,99])
        self.assertEqual(rows[1][2], {'stock':2,'restockSeconds':600,'conditionId':3})

    def test_sql_strings_are_data(self):
        rows = list(extract.insert_rows("(1,'Dragon\\'s, lair (east)',NULL),(2,'line\\nnext',3);"))
        self.assertEqual(rows, [['1', "Dragon's, lair (east)", None], ['2', 'line\nnext', '3']])

    def test_quest_only_excluded_and_zero_group_remainder_included(self):
        self.assertEqual(extract.expand_loot([loot(1,-50),loot(2,0),loot(3,30,1),loot(4,0,1)],{}), {3,4})

    def test_full_group_has_no_remainder(self):
        self.assertEqual(extract.expand_loot([loot(1,100,1),loot(2,0,1)],{}), {1})

    def test_nested_reference_and_duplicate(self):
        refs={10:[loot(11),loot(0,ref=-20)],20:[loot(12),loot(11)]}
        self.assertEqual(extract.expand_loot([loot(0,ref=-10)],refs),{11,12})

    def test_names_require_tw_locale_and_matching_identity(self):
        classic = {1:'Akubar the Seer', 2:'Another creature', 3:'English only'}
        reference = {1:'Akubar the Seer', 2:'Reused ID', 3:'English only'}
        rows = [dict(entry='1',locale='zhTW',Name='『先知』阿庫巴爾'),
                dict(entry='1',locale='zhCN',Name='先知阿库巴尔'),
                dict(entry='2',locale='zhTW',Name='不應採用'),
                dict(entry='3',locale='zhTW',Name='English only')]
        self.assertEqual(extract.localized_names(classic, reference, rows), {1:'『先知』阿庫巴爾'})

    def test_multiline_sql_locale_dump(self):
        with tempfile.TemporaryDirectory() as directory:
            filename = Path(directory) / 'locale.sql'
            filename.write_text("CREATE TABLE `creature_template_locale` (\n  `entry` int,\n  `locale` text,\n  `Name` text\n);\nINSERT INTO `creature_template_locale` VALUES\n(1,'zhTW','先知'),\n(2,'zhTW','巨熊');\n", encoding='utf-8')
            rows = extract.read_tables(filename, {'creature_template_locale'})['creature_template_locale']
            self.assertEqual([r['Name'] for r in rows], ['先知','巨熊'])

    def test_korean_names_require_matching_english_identity(self):
        classic = {1: 'Akubar the Seer', 2: 'Original'}
        reference = {1: 'Akubar the Seer', 2: 'Reused ID'}
        rows = [dict(entry='1', locale='koKR', Name='현자 아쿠바르'),
                dict(entry='2', locale='koKR', Name='잘못된 이름')]
        self.assertEqual(extract.localized_names(classic, reference, rows, 'koKR'), {1: '현자 아쿠바르'})

    def test_cycle_rejected(self):
        with self.assertRaisesRegex(ValueError,'Cyclic'):
            extract.expand_loot([loot(0,ref=-10)],{10:[loot(0,ref=-10)]})

if __name__ == '__main__': unittest.main()
