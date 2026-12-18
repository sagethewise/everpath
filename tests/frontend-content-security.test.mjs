import test from 'node:test';
import assert from 'node:assert/strict';
import {safeProviderUrl} from '../src/lib/safe-url.mjs';
import {validateJournal,mergeJournal} from '../src/lib/atlas-model.mjs';
test('provider links reject executable schemes, credentials and deceptive hosts',()=>{
 for(const value of ['javascript:alert(1)','data:text/html,<script>alert(1)</script>','http://foreverdb.net','https://foreverdb.net.evil.example','https://foreverdb.net@evil.example','https://user@foreverdb.net','https://foreverdb.net:8443','//foreverdb.net','https://foreverdb.net\\evil.example','https://foreverdb.net/\nfoo',null,{}])assert.equal(safeProviderUrl(value),undefined);
 assert.equal(safeProviderUrl('https://foreverdb.net/quest/12'),'https://foreverdb.net/quest/12');
 assert.equal(safeProviderUrl('https://creativecommons.org/licenses/by/4.0/'),'https://creativecommons.org/licenses/by/4.0/');
});
const journal=entries=>({format:'everpath-field-journal',version:1,entries});
const entry={id:'quest:1',kind:'quest',name:'Quest',zone:'Darkshore',note:'',status:'planned'};
test('journal imports project only text fields, not injected HTML attributes or prototype keys',()=>{
 const raw=JSON.parse(JSON.stringify({...entry,note:'<img src=x onerror=alert(1)>',sourceUrl:'javascript:alert(1)',html:'<script>alert(1)</script>',coordinates:{x:1,y:2}}));
 Object.defineProperty(raw,'__proto__',{value:{polluted:true},enumerable:true});
 const [result]=validateJournal(journal([raw]));
 assert.deepEqual(Object.keys(result).sort(),['id','kind','name','note','status','zone']);
 assert.equal(result.note,raw.note); // preserved as text, never interpreted as HTML
 assert.equal(Object.getPrototypeOf(result),Object.prototype);
 assert.equal({}.polluted,undefined);
});
test('journal rejects malformed and oversized imports without replacing existing notes',()=>{
 for(const bad of [{...entry,note:{}},{...entry,note:'x'.repeat(2001)},{...entry,kind:'script'},{...entry,status:'unknown'}])assert.throws(()=>validateJournal(journal([bad])));
 assert.throws(()=>validateJournal(journal([entry,entry])));
 assert.deepEqual(mergeJournal([entry],validateJournal(journal([{...entry,note:'replacement'}]))),[entry]);
});

test('EG Link attribution remains available without allowing arbitrary GitHub destinations',()=>{
 assert.equal(safeProviderUrl('https://github.com/JIVESCORP/eg-link-output-wowf'),'https://github.com/JIVESCORP/eg-link-output-wowf');
 for(const url of ['https://github.com/JIVESCORP/eg-link-output-wowf-evil','https://github.com/other/repo','https://github.com.evil.example/JIVESCORP/eg-link-output-wowf','https://github.com/JIVESCORP/eg-link-output-wowf?redirect=https://evil.example'])assert.equal(safeProviderUrl(url),undefined);
});
