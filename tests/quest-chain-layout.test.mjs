import test from 'node:test';
import assert from 'node:assert/strict';
import {questChainStages} from '../src/lib/quest-chain-layout.mjs';
const edge=(fromId,toId,relation='Next quest')=>({fromId,toId,relation});
const ids=stages=>stages.map(s=>s.ids);
test('earlier steps run in play order and end at the selected quest',()=>{
 const stages=questChainStages([edge(2990,2991),edge(2989,2990),edge(2988,2989,'Complete first')],2991,'previous');
 assert.deepEqual(ids(stages),[[2988],[2989],[2990],[2991]]);
 assert.deepEqual(stages.map(s=>s.relations),[[],['Complete first'],['Next quest'],['Next quest']]);
});
test('later steps begin at the selected quest',()=>{
 assert.deepEqual(ids(questChainStages([edge(2992,2993),edge(2991,2992)],2991,'next')),[[2991],[2992],[2993]]);
});
test('Alliance and Horde versions of a quest share one step (Sunken Temple, Into the Depths)',()=>{
 const stages=questChainStages([edge(3380,3444),edge(3444,3446,'Complete first'),edge(3445,3444)],3446,'previous');
 assert.deepEqual(ids(stages),[[3380,3445],[3444],[3446]]);assert.equal(stages[0].choice,false);
});
test('alternatives are marked and duplicate evidence keeps one step',()=>{
 const stages=questChainStages([edge(1,3,'One of these first'),edge(2,3,'One of these first'),edge(1,3,'One of these first')],3,'previous');
 assert.deepEqual(ids(stages),[[1,2],[3]]);assert.equal(stages[0].choice,true);
});
test('a quest reached by a short and a long route stands before everything that needs it',()=>{
 assert.deepEqual(ids(questChainStages([edge(1,2),edge(2,3),edge(1,3)],3,'previous')),[[1],[2],[3]]);
});
test('circular records still finish, and links outside the chain are never dropped',()=>{
 assert.deepEqual(ids(questChainStages([edge(1,2),edge(2,1)],2,'previous')),[[1],[2]]);
 assert.equal(questChainStages([edge(1,2),edge(3,4)],2,'previous'),null);
 assert.equal(questChainStages([],2,'previous'),null);
});
