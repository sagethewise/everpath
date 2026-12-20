// Shared read validation and advisory evaluator. Character inputs never leave the browser.
export const classBits=Object.freeze({warrior:1,paladin:2,hunter:4,rogue:8,priest:16,shaman:64,mage:128,warlock:256,druid:1024});
export const raceBits=Object.freeze({human:1,orc:2,dwarf:4,'night-elf':8,undead:16,tauren:32,gnome:64,troll:128});
export const skillNames=Object.freeze({129:'First Aid',164:'Blacksmithing',165:'Leatherworking',171:'Alchemy',182:'Herbalism',185:'Cooking',186:'Mining',197:'Tailoring',202:'Engineering',333:'Enchanting',356:'Fishing',393:'Skinning',633:'Lockpicking'});
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const num=v=>Number.isSafeInteger(v)&&v>=0&&v<=9999;
const nullableNum=v=>v===null||num(v);
const str=v=>typeof v==='string'&&v.trim().length>0;
const nullableText=v=>v===null||typeof v==='string';
const mask=v=>v===null||typeof v==='string'&&/^(0|[1-9][0-9]{0,15})$/.test(v)&&BigInt(v)<=9007199254740991n;
const fields=new Set(['requiredMinRep','requiredMaxRep','requiredSpell','requiredSpecialization','requiredRanks','requiredSourceItems','preQuestSingle','preQuestGroup','exclusiveTo','inGroupWith','availableUntilCompleted','disabledByQuest','availableStartingWith','parentQuest','childQuests','requiredSkill','requiredLevel','requiredMaxLevel','requiredClasses','requiredRaces']);
export function parseEligibility(r,questId){
 if(!id(questId)||r?.source!=='supabase-archive'||r.questId!==questId||!Array.isArray(r.previous)||r.previous.length>100||!Number.isSafeInteger(r.previousCount)||r.previousCount<r.previous.length||r.previous.length!==Math.min(r.previousCount,100)||!Number.isSafeInteger(r.reputationCount)||r.reputationCount<0)throw Error('Invalid eligibility archive');
 if(r.quest===null){if(r.previous.length||r.candidate!==null||r.reputationCount)throw Error('Invalid missing quest');return r}
 const q=r.quest;
 if(q?.id!==questId||!str(q.name)||!['indexed','detailed'].includes(q.status)||!nullableNum(q.requiredLevel)||!nullableText(q.faction))throw Error('Invalid eligibility quest');
 if(r.candidate!==null){const c=r.candidate;if(c?.version!=='1.1.15'||!nullableNum(c.minLevel)||!nullableNum(c.maxLevel)||!mask(c.classMask)||!mask(c.raceMask)||!Array.isArray(c.fields)||c.fields.length>fields.size||c.fields.some(x=>!fields.has(x))||c.skill!==null&&(!id(c.skill?.id)||!num(c.skill.minimum)))throw Error('Invalid eligibility candidate')}
 for(const l of r.previous){if(!id(l?.id)||l.id===questId||!str(l.name)||!str(l.relation)||!nullableText(l.source)||typeof l.catalogued!=='boolean')throw Error('Invalid eligibility link')}
 return r;
}
const positive=v=>num(v)&&v>0;
function threshold(value,required,max=false){return !positive(value)||!positive(required)?'unknown':(max?value<=required:value>=required)?'met':'mismatch'}
function maskState(value,bits,raw){return !raw||raw==='0'||!Object.hasOwn(bits,value)?'unknown':(BigInt(raw)&BigInt(bits[value]))!==0n?'met':'mismatch'}
export function evaluateEligibility(data,character={}){
 if(!data.quest)return [];
 const q=data.quest,c=data.candidate,checks=[];
 const add=(key,status,source,expected='',refs=[],detail='')=>checks.push({key,status,source,expected,refs,detail});
 add('minLevel',threshold(character.level,q.requiredLevel),'catalogue',positive(q.requiredLevel)?String(q.requiredLevel):'');
 const side=q.faction?.toLowerCase(),f=character.faction?.toLowerCase();
 add('faction',['both','neutral'].includes(side)?'met':!['alliance','horde'].includes(side)||!['alliance','horde'].includes(f)?'unknown':side===f?'met':'mismatch','catalogue',q.faction??'');
 if(c){
  if(c.fields.includes('requiredLevel'))add('minLevel',threshold(character.level,c.minLevel),'candidate',positive(c.minLevel)?String(c.minLevel):'');
  if(c.fields.includes('requiredMaxLevel'))add('maxLevel',threshold(character.level,c.maxLevel,true),'candidate',positive(c.maxLevel)?String(c.maxLevel):'');
  if(c.fields.includes('requiredClasses'))add('classMask',maskState(character.classSlug,classBits,c.classMask),'candidate',c.classMask??'');
  if(c.fields.includes('requiredRaces'))add('raceMask',maskState(character.race,raceBits,c.raceMask),'candidate',c.raceMask??'');
  if(c.fields.includes('requiredSkill'))add('skill',c.skill&&num(character.skill)&&Object.hasOwn(skillNames,c.skill.id)?character.skill>=c.skill.minimum?'met':'mismatch':'unknown','candidate',c.skill?String(c.skill.minimum):'',[],c.skill?skillNames[c.skill.id]??'#'+c.skill.id:'');
  const extra=c.fields.filter(x=>!['requiredLevel','requiredMaxLevel','requiredClasses','requiredRaces','requiredSkill'].includes(x));
  if(extra.length)add('candidateExtra','review','candidate',extra.join(', '));
 }else add('candidateMissing','unknown','candidate');
 const alternative=new Map(), progress=character.progress??{};
 const state=l=>Object.hasOwn(progress,l.id)?progress[l.id]:'unknown';
 for(const l of data.previous){
  if(l.relation==='One of these first'){const k=l.source??'';const a=alternative.get(k)??[];a.push(l);alternative.set(k,a);continue}
  const s=state(l);
  if(l.relation==='Complete first')add('complete',s==='completed'?'met':['active','not-completed'].includes(s)?'mismatch':'unknown','chain','',[l],l.source??'');
  else if(l.relation==='Must be active')add('active',s==='active'?'met':['completed','not-completed'].includes(s)?'mismatch':'unknown','chain','',[l],l.source??'');
  else add('related','review','chain',l.relation,[l],l.source??'');
 }
 for(const [source,refs] of alternative){const states=refs.map(state);add('alternative',states.includes('completed')?'met':data.previousCount>data.previous.length||states.some(s=>!['active','not-completed'].includes(s))?'unknown':'mismatch','chain','',refs,source)}
 if(data.previousCount>data.previous.length)add('truncated','review','chain',String(data.previousCount));
 if(data.reputationCount)add('reputation','review','catalogue',String(data.reputationCount));
 if(q.status==='indexed')add('indexed','review','catalogue');
 return checks;
}
