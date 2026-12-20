import test from 'node:test';
import assert from 'node:assert/strict';
import {createInstanceAccessService,parseInstanceAccess} from '../scripts/instance-access-service.mjs';
const source='supabase-archive';
const base={key:'crescent-key',scope:'initial-entry',requirement:'unverified',kind:'key',faction:'both',classes:[],evidence:'classic-reference',sourceRef:'editorial:forever-dungeons:dire-maul',note:['TR','EN','DE'],reviewedOn:'2026-12-20',item:{id:'18249',name:'Crescent Key'},quest:null};
test('access lookups use exact wing slug and return unknown rather than parent requirements',async()=>{
 const calls=[];const service=createInstanceAccessService({rpc:async(n,p)=>{calls.push([n,p]);return {source,slug:p.p_slug,rows:p.p_slug==='dire-maul-west'?[base]:[]}}});
 assert.equal((await service({slug:'dire-maul-west'})).rows[0].item.id,'18249');
 assert.deepEqual((await service({slug:'dire-maul-east'})).rows,[]);
 assert.deepEqual(calls,[['everpath_instance_access',{p_slug:'dire-maul-west'}],['everpath_instance_access',{p_slug:'dire-maul-east'}]]);
 await assert.rejects(service({slug:'../dire-maul'}));
});
test('classic references cannot be promoted to required and response slug must match',()=>{
 const raw={source,slug:'dire-maul-west',rows:[base]};
 assert.throws(()=>parseInstanceAccess(raw,'dire-maul-east'));
 assert.throws(()=>parseInstanceAccess({...raw,rows:[{...base,requirement:'required'}]},raw.slug));
 assert.throws(()=>parseInstanceAccess({...raw,rows:[base,base]},raw.slug));
});
test('quest links preserve relation, faction and reward scope independently of entry',()=>{
 const row={...base,key:'quels-errar',scope:'reward',kind:'class-quest',evidence:'published-guide',classes:['warrior','paladin'],quest:{id:7509,name:"The Forging of Quel'Serrar",status:'detailed',chain:{previous:[{id:7508,name:"The Forging of Quel'Serrar",relation:'Next quest',source:'seen in WoW Forever'}],next:[]}},item:null};
 const raw={source,slug:'onyxias-lair',rows:[row]};
 assert.deepEqual(parseInstanceAccess(raw,raw.slug),raw);
});
