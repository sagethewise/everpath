import test from 'node:test';
import assert from 'node:assert/strict';
import {journalTabs,showInstanceAccess} from '../src/lib/journal-tabs.mjs';
import {existsSync,readFileSync} from 'node:fs';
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
 assert.doesNotMatch(layout,/<DataSourceBand\/>/);
 assert.match(layout,/Data provenance and limitations/);
});
test('old Atlas instance links redirect to the single Dungeon Journal location UI',async()=>{
 const {normalizeAtlasHash}=await import('../src/lib/atlas-route.mjs');
 assert.equal(normalizeAtlasHash('#/atlas?mode=instances&q=Hall+of+Thanes'),'#/dungeons/hall-of-thanes');
 assert.equal(normalizeAtlasHash('#/atlas?mode=instances'),'#/dungeons');
 const atlas=readFileSync(new URL('../src/components/LivingAtlas.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(atlas,/\{id:'instances',name:/);
 const journal=readFileSync(new URL('../src/views/DungeonJournal.tsx',import.meta.url),'utf8');assert.match(journal,/tab==='location'\?<InstanceMaps/);
 assert.doesNotMatch(journal,/#\/atlas\?mode=instances/);
});
test('quest details stay inline and changing journal tabs clears the active record',()=>{
 const journal=readFileSync(new URL('../src/views/DungeonJournal.tsx',import.meta.url),'utf8');
 const modal=readFileSync(new URL('../src/views/DungeonRecordDetail.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(modal,/\.showModal\(|<dialog\b/);
 assert.match(modal,/dj-record-inline/);
 assert.match(journal,/onClick=\{\(\)=>\{setRecord\(null\);setHoverItem\(null\);setTab\(v\)\}\}/);
});
test('archive chains use direction buttons without character status controls by default',()=>{
 const graph=readFileSync(new URL('../src/components/QuestGraphPanel.tsx',import.meta.url),'utf8');
 const planner=readFileSync(new URL('../src/views/DungeonQuestPlanner.tsx',import.meta.url),'utf8');
 assert.match(graph,/showProgress=false/);
 assert.match(graph,/quest-chain-directions/);
 assert.doesNotMatch(graph,/<select\b/);
 assert.doesNotMatch(planner,/QuestProgressSelect|QuestProfileControls/);
});
test('compact entrance and interior maps both open in a dismissible lightbox',()=>{
 const maps=readFileSync(new URL('../src/components/InstanceMaps.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/instance-maps.css',import.meta.url),'utf8');
 assert.equal((maps.match(/<MapPreview\b/g)||[]).length,2);
 assert.match(maps,/onCancel=/);
 assert.match(css,/height:224px/);
 assert.match(maps,/Novice Spelunker/);
 assert.match(maps,/Hall of Thanes or Ragefire Chasm/);
});

test('navigation panel identity prevents stale quest content and distinguishes shared-id wings',async()=>{
 const {journalPanelKey,instanceIdentity}=await import('../src/lib/journal-tabs.mjs');
 const rfc={slug:'ragefire-chasm',id:389,name:'Ragefire Chasm'},ruins={slug:'ruins-of-lordaeron',id:2999,name:'Ruins of Lordaeron'};
 assert.notEqual(journalPanelKey(rfc,'quests'),journalPanelKey(rfc,'strategy'));
 assert.notEqual(journalPanelKey(rfc,'quests'),journalPanelKey(ruins,'quests'));
 assert.notEqual(instanceIdentity({id:1,name:'Scarlet Monastery',wingSlug:'library'}),instanceIdentity({id:1,name:'Scarlet Monastery',wingSlug:'armory'}));
 const journal=readFileSync(new URL('../src/views/DungeonJournal.tsx',import.meta.url),'utf8');
 assert.match(journal,/<div key=\{panelKey\} className="dj-tab-content"/);
 assert.match(journal,/<DungeonQuestPlanner key=\{'content:'\+current.name\}/);
 assert.match(journal,/<InstanceAccessPanel key=\{'access:'\+instanceIdentity/);
 assert.doesNotMatch(journal,/<InstanceAccessPanel key=\{\(selected\?\?current\).name\}/);
});
test('every dungeon page has its own interior map, except where none exists yet',async()=>{
 const {interiorMap}=await import('../src/data/interior-maps.ts');
 const {instances}=JSON.parse(readFileSync(new URL('../src/data/forever-instance-catalog.json',import.meta.url)));
 const dungeons=instances.filter(i=>i.kind==='dungeon');
 assert.deepEqual(dungeons.filter(i=>!interiorMap(i.slug)).map(i=>i.slug),['hall-of-thanes']);
 assert.ok(existsSync(new URL('../public'+interiorMap('blackmaw-hold'),import.meta.url)));
 const files=dungeons.filter(i=>!i.slug.startsWith('maraudon-')).map(i=>interiorMap(i.slug)).filter(Boolean);
 assert.equal(new Set(files).size,files.length);
 assert.equal(interiorMap('hyjal-summit'),null);assert.equal(interiorMap('toString'),null);
});
