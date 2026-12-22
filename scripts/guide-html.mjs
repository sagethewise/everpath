/** The written guides as plain English text, so search engines can read them before scripts run. */
import bossWings from '../src/data/boss-wings.json' with {type:'json'};
import {raidLoot} from '../src/data/raid-loot.ts';
import {bossTactic,dungeonTactics,raidMechanics,raidTactics,wingTactics} from '../src/data/dungeon-tactics.ts';
import {rotations} from '../src/data/rotation.ts';
import {statPriority} from '../src/data/stat-priority.ts';
import {stepLevels,talentOrderCaveat,talentOrders} from '../src/data/talent-order.ts';
import {classGuides,classPath} from '../src/lib/class-path.mjs';
export const escape=v=>v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const en=v=>escape(v[1]),paragraph=v=>`<p>${en(v)}</p>`;
const specLinks=id=>`<ul>${classGuides[id].specs.map(s=>`<li><a href="${classPath(id,s.key)}">${s.name} ${classGuides[id].name} (${s.role})</a></li>`).join('')}</ul>`;
/** The bosses of one dungeon or wing that have role advice. */
export function wingBosses(slug){
 if(bossWings[slug])return bossWings[slug].map(bossTactic).filter(Boolean);
 const dungeon=dungeonTactics.find(d=>d.wings.length===1&&d.wings[0].slug===slug);
 return dungeon?.bosses??[];
}
export function tacticsHtml(slug){
 const wing=wingTactics(slug),bosses=raidTactics[slug]??wingBosses(slug);if(!bosses.length)return '';
 return (wing?`<h2>Trash: what to kill first</h2>${paragraph(wing.pull)}<ol>${wing.trash.map(x=>`<li><strong>${escape(x.name)}</strong>: ${en(x.tip)}</li>`).join('')}</ol>`:'')
  +`<h2>Boss tactics by role</h2>${bosses.map(b=>`<h3>${escape(b.boss)}</h3>${fightHtml(slug,b.boss)}<ul>${b.roles.map(r=>`<li><strong>${r.role}</strong>: ${en(r.tip)}</li>`).join('')}</ul>${lootHtml(slug,b.boss)}`).join('')}`;
}
/** Raids only: what happens in the fight, and what the boss drops. */
const fightHtml=(slug,name)=>{const f=raidMechanics(slug,name);return f?paragraph(f.summary)+`<ul>${f.mechanics.map(m=>`<li><strong>${escape(m.name)}</strong>: ${en(m.tip)}</li>`).join('')}</ul>`:''};
const lootHtml=(slug,name)=>{const items=raidLoot[slug]?.filter(x=>x.boss===name)??[];return items.length?`<p>Loot: ${items.map(x=>x.id?`<a href="/items/${x.id}">${escape(x.name)}</a>`:escape(x.name)).join(', ')}</p>`:''};
const orderHtml=key=>{const g=talentOrders[key];return `<h2>Talent order</h2><ol>${stepLevels(g.steps).map(s=>`<li>Level ${s.from===s.to?s.from:s.from+'-'+s.to}: <strong>${escape(s.talent)}</strong> ${s.ranks}</li>`).join('')}</ol><ul>${g.notes.map(n=>`<li><strong>${escape(n.talent)}</strong>: ${en(n.why)}</li>`).join('')}</ul>${paragraph(talentOrderCaveat)}`};
export function classHtml({className,spec}){
 const name=classGuides[className].name,others=`<h2>${name} guides</h2>${specLinks(className)}<p><a href="/class-journal">All classes</a></p>`;
 if(!spec)return others;
 const rotation=rotations[className+':'+spec.key],stats=statPriority[className+':'+spec.key];
 return `<h2>Rotation</h2>${paragraph(rotation.summary)}${rotation.lists.map(l=>`<h3>${en(l.title)}</h3><ol>${l.steps.map(s=>`<li><strong>${en(s.title)}</strong>: ${en(s.when)}</li>`).join('')}</ol>`).join('')}${rotation.tips.map(paragraph).join('')}${paragraph(rotation.caveat)}`
  +`<h2>Stat priority</h2>${paragraph(stats.summary)}<ol>${stats.ranks.map(r=>`<li><strong>${en(r.stat)}</strong>${r.target?` (${en(r.target)})`:''}: ${en(r.why)}</li>`).join('')}</ol>`
  +`<h3>What to look for in each slot</h3><ul>${stats.slots.map(s=>`<li><strong>${en(s.slot)}</strong>: ${en(s.want)}. ${en(s.why)}</li>`).join('')}</ul>${paragraph(stats.caveat)}`
  +orderHtml(className+':'+spec.key)+others;
}
export const classIndexHtml=()=>Object.keys(classGuides).map(id=>`<h2><a href="${classPath(id)}">${classGuides[id].name}</a></h2>${specLinks(id)}`).join('');
