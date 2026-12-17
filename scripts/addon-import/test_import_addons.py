import unittest
from import_addons import Parser, prepare, batches, compare_observations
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

class ComparisonTests(unittest.TestCase):
 def row(self, rid=1, fingerprint='a', dataset='d', addon='explorer'):
  return dict(addon=addon,dataset_hash=dataset,record_id=rid,payload_hash=fingerprint)
 def test_exact_replay(self):
  row=self.row()
  self.assertEqual(compare_observations([row,row],[row]),{'new':[],'unchanged':[row],'review':[]})
 def test_changed_identity_quarantined(self):
  changed=self.row(fingerprint='b')
  self.assertEqual(compare_observations([changed],[self.row()])['review'],[changed])
 def test_new_identity(self):
  row=self.row(rid=2)
  self.assertEqual(compare_observations([row],[self.row()])['new'],[row])
 def test_conflicting_new_versions_quarantined(self):
  a,b=self.row(),self.row(fingerprint='b')
  result=compare_observations([a,b],[])
  self.assertEqual(result['new'],[])
  self.assertEqual(result['review'],[a,b])
 def test_other_dataset_is_independent(self):
  row=self.row(dataset='other')
  self.assertEqual(compare_observations([row],[self.row()])['new'],[row])
 def test_existing_revision_matches_any_known_hash(self):
  a,b=self.row(),self.row(fingerprint='b')
  self.assertEqual(compare_observations([b],[a,b])['unchanged'],[b])

if __name__=='__main__':unittest.main()