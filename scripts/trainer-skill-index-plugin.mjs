import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {compactTrainerSkills} from './compact-trainer-skills.mjs';
const source=new URL('../src/data/eg-link-trainers.json',import.meta.url);
const id='virtual:everpath-trainer-skills',resolved='\0'+id;
export function trainerSkillIndexPlugin(){
 return {name:'everpath-trainer-skill-index',resolveId(value){if(value===id)return resolved},load(value){
  if(value!==resolved)return;
  this.addWatchFile(fileURLToPath(source));
  const raw=readFileSync(source,'utf8'),rows=compactTrainerSkills(JSON.parse(raw));
  const compact=JSON.stringify(rows);
  console.log('Trainer skill index: '+Buffer.byteLength(raw)+' -> '+Buffer.byteLength(compact)+' bytes; '+rows.length+' unambiguous names');
  return 'export default '+compact+';';
 }};
}
