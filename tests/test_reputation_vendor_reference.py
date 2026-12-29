import importlib.util,sys,unittest
from pathlib import Path
ROOT=Path(__file__).parents[1]
sys.path.insert(0,str(ROOT/'jobs/reputation-data'))
from lua_table import LuaTable
spec=importlib.util.spec_from_file_location('vendor_reference',ROOT/'jobs/reputation-data/extract-vendor-reference.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class VendorReferenceTests(unittest.TestCase):
    def test_literal_parser_preserves_nil_currency_ids_and_nested_conditions(self):
        value=LuaTable('{ [250387] = { offers = { { npcID = 256729, conditions = _E, currencies = { { currencyID = 3402, amount = 240 } }, enabled = true } } } }').read()
        offer=value[250387]['offers'][0]
        self.assertEqual(offer['conditions'],[])
        self.assertEqual(offer['currencies'][0],{'currencyID':3402,'amount':240})
        self.assertTrue(offer['enabled'])
    def test_generated_snapshot_does_not_invent_standing_or_import_missing_items(self):
        import json
        value=json.loads((ROOT/'src/data/reputation-vendor-reference.json').read_text())
        recipes=[o for o in value['offers'] if o['itemId']==250387]
        self.assertEqual({o['factionId'] for o in recipes},{2586,2587})
        self.assertTrue(all(o['rank']==5 and o['quantity']==240 and o['currencyId']==3402 for o in recipes))
        unknown=[o for o in value['offers'] if o['itemId']==250376]
        self.assertTrue(unknown)
        self.assertTrue(all(o['rank']==-1 for o in unknown))
        self.assertFalse(any(o['itemId']==250996 for o in value['offers']))
        self.assertTrue(value['sourceFiles'])
if __name__=='__main__':unittest.main()
