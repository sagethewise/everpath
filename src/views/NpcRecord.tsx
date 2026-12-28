import {goTo} from '../lib/route';
import {useRecordTitle} from '../lib/page-meta-client';
import {DungeonRecordDetail} from './DungeonRecordDetail';
import '../dungeon-journal.css';
const pages={npc:'/npcs/',item:'/items/',quest:'/quests/'};
/** One NPC: where it stands, its quests and what it drops. */
export function NpcRecord({id,name}:{id:number;name:string|null}){
 useRecordTitle(name);
 return <main className="dj-page"><DungeonRecordDetail record={{kind:'npc',id,name:name??'NPC #'+id}} onNavigate={r=>goTo(pages[r.kind]+r.id+(r.kind==='npc'?'?'+new URLSearchParams({name:r.name}):''))} onClose={()=>goTo('/atlas?mode=npcs')}/></main>;
}
