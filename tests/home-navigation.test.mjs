import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const layout=readFileSync(new URL('../src/components/Layout.tsx',import.meta.url),'utf8');
const home=readFileSync(new URL('../src/views/Home.tsx',import.meta.url),'utf8');
test('navigation only contains primary routes and secondary destinations are on Home',()=>{
 const links=layout.slice(layout.indexOf(' const links:'),layout.indexOf(' const footerLinks:'));
 assert.deepEqual([...links.matchAll(/\['([^']+)',t\(/g)].map(r=>r[1]),['home','professions','dungeons','class-journal','atlas','auction']);
 for(const route of ['quest-catalogue','spell-catalogue','item-catalogue','class-journal','mounts'])assert.ok(home.includes("/"+route),route);
 assert.doesNotMatch(home,/My character|#\/character-progress|#\/workshop/);
 assert.match(home,/Class Journal/);
});


test('class journal restores the original workshop presentation without character mutation',()=>{
 const journal=readFileSync(new URL('../src/views/ClassJournal.tsx',import.meta.url),'utf8');
 const workshop=readFileSync(new URL('../src/views/ClassWorkshop.tsx',import.meta.url),'utf8');
 const journey=readFileSync(new URL('../src/views/ClassArchiveJourney.tsx',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(app,/ClassJournal/); // Class pages are read on the main site; the workshop still shares this view.
 assert.match(journal,/<ClassWorkshop journal initialClass=\{initialClass\} guide=\{guide\}/);
 assert.match(workshop,/journal\?classPath\(name.toLowerCase/);
 assert.match(workshop,/if\(journal\)return \{name:''/);
 assert.equal((workshop.match(/if\(!journal\)saveProfile/g)||[]).length,2);
 assert.equal((workshop.match(/!journal&&<CharacterName/g)||[]).length,2);
 assert.equal((workshop.match(/calculator=\{!journal&&tab==='calculator'\}/g)||[]).length,2);
 assert.equal((workshop.match(/journal\?<ClassArchiveJourney/g)||[]).length,2);
 assert.match(workshop,/className="tf2-tree"/);
 assert.match(workshop,/<ClassOverview className=/);
 assert.match(workshop,/&from=class-journal/);
 assert.match(journey,/useAtlasLookup<Journal>\('class-journal'/);
 assert.match(journey,/readClassSpellDetails\(slug,ac.signal\)/);
 assert.doesNotMatch(journey,/localStorage|QuestProgressSelect|CharacterChoice|type="checkbox"|writeProgress/);
 for(const tab of ['ability','quest','trainer'])assert.ok(journey.includes("['"+tab+"'"));
});
