import test from 'node:test';
import assert from 'node:assert/strict';
import {journalTabs,showInstanceAccess} from '../src/lib/journal-tabs.mjs';
import {readFileSync} from 'node:fs';
test('raid preparation contains no access panel and no public coverage tab',()=>{
 assert.deepEqual(journalTabs('raid'),['location','overview','strategy','bosses','trash','prep']);
 assert.deepEqual(journalTabs('dungeon'),['location','quests','strategy','bosses','trash']);
 assert.deepEqual(journalTabs('raid').filter(t=>showInstanceAccess('raid',t)),['overview']);
 assert.deepEqual(journalTabs('dungeon').filter(t=>showInstanceAccess('dungeon',t)),['quests']);
});
test('journal mounts one access panel and quest chain opens independently of quest detail',()=>{
 const journal=readFileSync(new URL('../src/views/DungeonJournal.tsx',import.meta.url),'utf8');
 const modal=readFileSync(new URL('../src/views/DungeonRecordDetail.tsx',import.meta.url),'utf8');
 const access=readFileSync(new URL('../src/components/InstanceAccessPanel.tsx',import.meta.url),'utf8');
 assert.equal((journal.match(/<InstanceAccessPanel\b/g)||[]).length,1);
 assert.match(journal,/showInstanceAccess\(current.kind,tab\)/);
 assert.doesNotMatch(access,/<details|onToggle/);
 assert.match(modal,/record.kind==="quest"&&<QuestGraphPanel initialOpen/);
});
test('public coverage navigation removed without deleting diagnostics',()=>{
 const layout=readFileSync(new URL('../src/components/Layout.tsx',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(layout,/#\/coverage/);
 assert.match(app,/p==='pets'\|\|p==='coverage'/);
 assert.match(layout,/<DataSourceBand\/>/);
});
test('old Atlas instance links redirect to the single Dungeon Journal location UI',async()=>{
 const {normalizeAtlasHash}=await import('../src/lib/atlas-route.mjs');
 assert.equal(normalizeAtlasHash('#/atlas?mode=instances&q=Hall+of+Thanes'),'#/dungeons?instance=Hall+of+Thanes');
 assert.equal(normalizeAtlasHash('#/atlas?mode=instances'),'#/dungeons');
 const atlas=readFileSync(new URL('../src/components/LivingAtlas.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(atlas,/\{id:'instances',name:/);
 const journal=readFileSync(new URL('../src/views/DungeonJournal.tsx',import.meta.url),'utf8');assert.match(journal,/tab==='location'\?<InstanceMaps/);
 assert.doesNotMatch(journal,/#\/atlas\?mode=instances/);
});
