#!/usr/bin/env python3
"""Offline, data-only SavedVariables parser. Never executes Lua or writes to a DB."""
import argparse, collections, hashlib, json, math, pathlib, re, zipfile
TOKEN=re.compile(r'\s+|--[^\n]*|"(?:[^"\\]|\\.)*"|\[|\]|\{|\}|=|,|;|-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*',re.S)
LIMIT=12_000_000
class Parser:
 def __init__(self,text): self.text=text; self.pos=0; self.t=None; self.advance()
 def advance(self):
  while self.pos<len(self.text):
   m=TOKEN.match(self.text,self.pos)
   if not m: raise ValueError(f'Unsupported token at offset {self.pos}')
   self.pos=m.end(); t=m.group()
   if t.isspace() or t.startswith('--'): continue
   self.t=t; return
  self.t=None
 def take(self,t):
  if self.t!=t: raise ValueError(f'Expected {t} at offset {self.pos}')
  self.advance()
 def value(self,depth=0):
  if depth>40: raise ValueError('Excess nesting')
  t=self.t
  if t=='{':
   self.advance(); fields={}; idx=1
   while self.t!='}':
    if self.t=='[':
     self.advance(); k=self.value(depth+1); self.take(']'); self.take('=')
     if type(k) not in (str,int): raise ValueError('Invalid table key')
    else: k=idx; idx+=1
    if k in fields: raise ValueError('Duplicate table key')
    fields[k]=self.value(depth+1)
    if self.t in (',',';'): self.advance()
    elif self.t!='}': raise ValueError('Missing table separator')
   self.advance()
   if fields and all(type(k)==int for k in fields) and set(fields)==set(range(1,len(fields)+1)): return [fields[i] for i in range(1,len(fields)+1)]
   if len({str(k) for k in fields})!=len(fields): raise ValueError('Ambiguous keys')
   return {str(k):v for k,v in fields.items()}
  if t is None: raise ValueError('Unexpected EOF')
  self.advance()
  if t.startswith('"'):
   # SavedVariables uses escaped strings; reject unsupported escapes rather than guessing.
   return json.loads(t)
  if t in ('true','false','nil'): return {'true':True,'false':False,'nil':None}[t]
  if re.fullmatch(r'-?\d+',t): return int(t)
  if re.fullmatch(r'-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?',t):
   n=float(t)
   if math.isfinite(n): return n
  raise ValueError('Unsupported expression')
 def parse(self,name):
  self.take(name); self.take('='); obj=self.value()
  if self.t is not None or not isinstance(obj,dict): raise ValueError('Unexpected trailing content')
  return obj

def read_bundle(path):
 names={f'Everpath{x}.lua':x.lower() for x in ('Collector','Explorer','Flight','Gathering')}; out={}
 with zipfile.ZipFile(path) as z:
  if len(z.infolist())>32 or sum(i.file_size for i in z.infolist())>LIMIT: raise ValueError('ZIP size/entry limit exceeded')
  for info in z.infolist():
   name=pathlib.PurePosixPath(info.filename).name
   if name not in names: continue
   if names[name] in out: raise ValueError('Duplicate addon file')
   out[names[name]]=Parser(z.read(info).decode('utf-8-sig')).parse(name[:-4]+'DB')
 if len(out)!=4: raise ValueError('Expected all four addon exports')
 return out
# Explicit per-path allowlist: unknown fields are dropped, never copied recursively.
COMMON='id kind clientBuild observedAt faction evidence position'
POS='mapID mapName positionKind precision subZone x y zone'
ROOT={
 'npc_observation': 'activeQuests availableQuests basePricesVerified coverage gossipDataAvailable inventoryCoverage interaction merchantDataAvailable merchantItems merchantItemsExposed merchantListTruncated npc npcFactionRestrictions questID questTitle services trainerDataAvailable trainerListTruncated trainerServices trainerServicesExposed trainerType trainingCoverage',
 'gathering':'items locationNote lootNote lootObserved lootObservedAt outcome profession skillAfter skillBefore skillChangeEvidence skillRankChange sourceName sourceNPC spellID waterType',
 'flight_master_snapshot':'allFlightsUnlockedAssumed coverage destinations master masterEvidence observedNodes origin otherNodes taxiMapID',
 'transport_journey':'accessRequirements arrival departure direction durationSeconds label locationNote startedAt transitRegions transport transportContext transportEvidence',
 'quest_observation':'module interaction npc objectives objectivesAvailable questID',
 'encounter_observation':'module difficultyID encounterID groupSize interaction name success',
 'loot_observation':'module items outcome sourceAttribution',
 'profession_observation':'module maxRank recipes skillID skillRank truncated',
 'character_observation':'module classToken level raceToken spellbookAvailable talentsAvailable',
}
NEST={
 'position':POS,'arrival':POS,'departure':POS,'npc':'name npcID','master':'name npcID','sourceNPC':'name npcID',
 'merchantItems':'itemID name numAvailable priceCopper stackCount hasExtendedCost isPurchasable priceNote',
 'trainerServices':'costCopper meetsSkillRequirement name requiredLevel requiredSkill requiredSkillRank state subText',
 'availableQuests':'isComplete questID questLevel title','activeQuests':'isComplete questID questLevel title',
 'items':'itemID slotIndex sources','items.sources':'quantity sourceID sourceType',
 'skillBefore':'effectiveRank maxRank modifier name observedAt rank skillID source tempPoints',
 'skillAfter':'effectiveRank maxRank modifier name observedAt rank skillID source tempPoints',
 'origin':'name nodeID slotIndex state','destinations':'connection connectionEvidence costCopper legs name nodeID slotIndex state',
 'observedNodes':'connection connectionEvidence costCopper legs name nodeID slotIndex state',
 'destinations.legs':'from fromNodeID to toNodeID','observedNodes.legs':'from fromNodeID to toNodeID',
 'transitRegions':'mapID mapName observedAt subZone zone','objectives':'finished fulfilled objectiveIndex objectiveType required','recipes':'learned name recipeID',
}
KINDS={'collector':{k for k in ROOT if k.endswith('_observation') and k!='npc_observation'},'explorer':{'npc_observation'},'gathering':{'gathering'},'flight':{'flight_master_snapshot','transport_journey'}}
def canonical(x): return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def digest(s): return hashlib.sha256(s.encode('utf-8')).hexdigest()
def clean_scalar(x):
 if type(x) in (bool,int,float) or x is None: return x
 if isinstance(x,str) and len(x)<=512 and not re.search(r'Player-\d+-|\|H|\|h|\x00',x,re.I): return x
 raise ValueError('Unexpected or identifying scalar')
def clean_value(x,path):
 if isinstance(x,dict):
  allowed=NEST.get(path,'').split()
  return {k:clean_value(v,path+'.'+k) for k,v in x.items() if k in allowed}
 if isinstance(x,list):
  if len(x)>10000: raise ValueError('Excess array length')
  return [clean_value(v,path) for v in x]
 return clean_scalar(x)
def prepare(bundle):
 rows=[]; seen=set()
 for addon,root in bundle.items():
  if root.get('schemaVersion')!=1 or root.get('addon','').lower()!=addon or root.get('version') not in ('0.4.0','0.5.0','0.5.1'): raise ValueError('Unsupported export metadata')
  dataset=root.get('datasetID')
  if not isinstance(dataset,str) or not 1<=len(dataset)<=256: raise ValueError('Invalid dataset identity')
  for raw in root['records']:
   kind=raw['kind']; rid=raw['id']; stamp=raw['observedAt']; build=raw['clientBuild']
   version=raw.get('collectorVersion','0.4.0')
   if kind not in KINDS[addon] or type(rid)!=int or not 0<rid<2**53 or type(stamp)!=int or not 0<stamp<4102444800 or not isinstance(build,str) or not re.fullmatch(r'[0-9]{4,12}',build) or version not in ('0.4.0','0.5.0','0.5.1'): raise ValueError('Invalid observation metadata')
   if addon=='collector' and (version=='0.4.0' or raw.get('module')!=kind.removesuffix('_observation')): raise ValueError('Invalid collector module')
   if kind=='transport_journey' and not (raw.get('departure') and raw.get('arrival')): continue
   payload={k:clean_value(v,k) for k,v in raw.items() if k in (COMMON+' '+ROOT[kind]).split()}
   # External skillRequirement is deliberately excluded from first-party evidence.
   # Character spell/talent snapshots and gossip text are excluded pending separate schema review.
   encoded=canonical(payload)
   if len(encoded.encode())>280000: raise ValueError('Payload too large')
   row=dict(addon=addon,dataset_hash=digest(dataset),record_id=rid,kind=kind,observed_at=stamp,client_build=build,addon_version=version,schema_version=1,quality='needs_review' if addon=='collector' or kind=='transport_journey' else 'observed',payload=payload,payload_hash=digest(encoded))
   key=(addon,row['dataset_hash'],rid,row['payload_hash'])
   if key not in seen: rows.append(row);seen.add(key)
 return rows


def compare_observations(incoming, existing):
 """Conservative offline comparison. Never auto-approve a changed identity."""
 def identity(row):
  return (row['addon'], row['dataset_hash'], row['record_id'])
 known=collections.defaultdict(set)
 for row in existing:
  known[identity(row)].add(row['payload_hash'])
 candidates=collections.defaultdict(dict)
 for row in incoming:
  candidates[identity(row)][row['payload_hash']]=row
 result={'new':[], 'unchanged':[], 'review':[]}
 for key, variants in candidates.items():
  for fingerprint,row in variants.items():
   if fingerprint in known[key]:
    result['unchanged'].append(row)
   elif known[key] or len(variants)>1:
    result['review'].append(row)
   else:
    result['new'].append(row)
 return result

def batches(rows):
 batch=[]
 for row in rows:
  if batch and (len(batch)>=100 or len(json.dumps(batch+[row],ensure_ascii=False).encode())>1300000): yield batch;batch=[]
  batch.append(row)
 if batch:yield batch

if __name__=='__main__':
 p=argparse.ArgumentParser(description='Offline addon dry-run; no database writes')
 p.add_argument('zip')
 p.add_argument('--existing-index',type=pathlib.Path,help='Private JSON array of existing addon, dataset_hash, record_id, payload_hash rows')
 a=p.parse_args()
 rows=prepare(read_bundle(a.zip))
 summary={'rows':len(rows),'addons':dict(collections.Counter(x['addon'] for x in rows)),'quality':dict(collections.Counter(x['quality'] for x in rows)),'batches':len(list(batches(rows)))}
 if a.existing_index:
  if a.existing_index.stat().st_size>LIMIT: raise ValueError('Existing index too large')
  existing=json.loads(a.existing_index.read_text(encoding='utf-8'))
  if not isinstance(existing,list): raise ValueError('Expected existing index array')
  plan=compare_observations(rows,existing)
  summary['comparison']={k:len(v) for k,v in plan.items()}
  summary['new_batches']=len(list(batches(plan['new'])))
 print(json.dumps(summary,indent=2))
