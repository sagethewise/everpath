import unittest
from import_addons import Parser, prepare, batches
class ImportTests(unittest.TestCase):
 def fixture(self):
  return {'gathering':{'schemaVersion':1,'addon':'Gathering','version':'0.5.1','datasetID':'fixture','records':[{'id':1,'kind':'gathering','clientBuild':'71427','observedAt':1797540000,'collectorVersion':'0.5.1','profile':'private','items':[{'itemID':42,'link':'private','unknown':'private'}],'skillRequirement':{'source':'external'},'position':{'x':0.2,'y':0.3,'playerGUID':'private'}}]}}
 def test_parser(self):
  self.assertEqual(Parser('DB = { ["records"] = { [1] = { ["id"] = 1 } } }').parse('DB'),{'records':[{'id':1}]})
 def test_reject_execution(self):
  for v in ('DB = os.execute("bad")','DB = {} print("bad")','DB = {["x"]=1,["x"]=2}'):
   with self.assertRaises(ValueError):Parser(v).parse('DB')
 def test_redaction(self):
  r=prepare(self.fixture())[0];self.assertEqual(r['payload']['items'],[{'itemID':42}]);self.assertEqual(r['payload']['position'],{'x':0.2,'y':0.3});self.assertNotIn('profile',r['payload']);self.assertNotIn('skillRequirement',r['payload'])
 def test_idempotence(self):
  f=self.fixture();r=prepare(f);f['gathering']['records']*=2;self.assertEqual(prepare(f),r)
 def test_revision(self):
  f=self.fixture();a=prepare(f)[0];f['gathering']['records'][0]['items'][0]['itemID']=43;b=prepare(f)[0];self.assertNotEqual(a['payload_hash'],b['payload_hash']);self.assertEqual(a['dataset_hash'],b['dataset_hash'])
 def test_schema(self):
  f=self.fixture();f['gathering']['schemaVersion']=2
  with self.assertRaises(ValueError):prepare(f)
 def test_batches(self):
  r=prepare(self.fixture());self.assertEqual([len(x) for x in batches(r*201)],[100,100,1])
if __name__=='__main__':unittest.main()