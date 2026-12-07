import importlib.util
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('reputation_extract',Path(__file__).parents[1]/'jobs/reputation-data/extract.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class ReputationConditions(unittest.TestCase):
    def test_faction_alternatives_and_strict_unknown_conditions(self):
        rows={1:dict(type='5',value1='889',value2='7',flags='0'),2:dict(type='5',value1='890',value2='6',flags='0'),3:dict(type='-2',value1='1',value2='2',flags='0'),4:dict(type='-1',value1='1',value2='2',flags='0'),5:dict(type='5',value1='889',value2='4',flags='1'),6:dict(type='-2',value1='6',value2='6',flags='0')}
        self.assertEqual(module.condition_rank(3,889,rows),7)
        self.assertEqual(module.condition_rank(3,890,rows),6)
        self.assertIsNone(module.condition_rank(4,889,rows))
        self.assertIsNone(module.condition_rank(5,889,rows))
        self.assertIsNone(module.condition_rank(6,889,rows))
        self.assertEqual(module.condition_rank(0,889,rows),0)
if __name__=='__main__':unittest.main()
