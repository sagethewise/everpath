import test from 'node:test';
import assert from 'node:assert/strict';
import {linearQuestChain} from '../src/lib/quest-chain-layout.mjs';
const edge=(fromId,toId,relation='Next quest')=>({fromId,toId,relation});
test('earlier steps display chronologically with current quest at the end',()=>{
 const a=edge(2989,2990),b=edge(2990,2991),c=edge(2988,2989);
 assert.deepEqual(linearQuestChain([b,a,c],2991,'previous'),[c,a,b]);
});
test('later steps begin at the current quest',()=>{
 const a=edge(2991,2992),b=edge(2992,2993);
 assert.deepEqual(linearQuestChain([b,a],2991,'next'),[a,b]);
});
test('alternatives, branches, cycles, duplicate evidence and disconnected edges are not flattened',()=>{
 for(const edges of [[edge(1,2,'One of these first')],[edge(1,2),edge(3,2)],[edge(1,2),edge(2,1)],[edge(1,2),edge(1,2)],[edge(1,2),edge(3,4)],[edge(1,1)]])
  assert.equal(linearQuestChain(edges,2,'previous'),null);
 assert.equal(linearQuestChain([],2,'previous'),null);
});
