import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const layout=readFileSync(new URL('../src/components/Layout.tsx',import.meta.url),'utf8');
const home=readFileSync(new URL('../src/views/Home.tsx',import.meta.url),'utf8');
test('navigation only contains primary routes and secondary destinations are on Home',()=>{
 const links=layout.slice(layout.indexOf(' const links:'),layout.indexOf(' const footerLinks:'));
 assert.deepEqual([...links.matchAll(/\['([^']+)',t\(/g)].map(r=>r[1]),['home','professions','dungeons','atlas','auction']);
 for(const route of ['quest-catalogue','spell-catalogue','item-catalogue','class-journal','mounts'])assert.ok(home.includes("#/"+route),route);
 assert.doesNotMatch(home,/My character|#\/character-progress|#\/workshop/);
 assert.match(home,/Class Journal/);
});

test('class journal is read-only and uses the existing archive and catalogue',()=>{
 const journal=readFileSync(new URL('../src/views/ClassJournal.tsx',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
 assert.match(app,/page==='class-journal'\?<ClassJournal/);
 assert.match(journal,/useAtlasLookup<Journal>\('class-journal'/);
 assert.match(journal,/readClassSpellDetails\(slug,ac.signal\)/);
 assert.doesNotMatch(journal,/localStorage|QuestProgressSelect|CharacterChoice|type="checkbox"|writeProgress/);
 for(const tab of ['ability','talent','quest','trainer'])assert.ok(journal.includes("['"+tab+"'"));
});
