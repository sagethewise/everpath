import {useEffect,useState} from 'react';
import {Package,Swords} from 'lucide-react';
import wingDefinitions from '../data/instance-wings.json';
import instanceNames from '../data/instance-names.json';
import {useTranslation} from '../lib/language';
import {dungeonPath} from '../lib/dungeon-path.mjs';
import {RecordCard,RecordCards} from './RecordCard';
type Loot={instance_id:string;instance_name:string;kind:string;scope:'boss'|'trash'|'notable';boss:string|null;encounter_id:string|null;creature:string|null;evidence:string|null;wing_slug:string|null;wing_status:'wing'|'parent-unassigned'|'instance'};
export type LootLinks={source:string;itemId:number;rows:Loot[];total:number};
export type QuestLinks={source:string;questId:number;rewards:{id:string;name:string;kind:string|null;evidence:string|null}[];rewardCount:number;instances:{slug:string;evidence:string}[]};
type Props={id:number;kind:'loot';saved?:LootLinks}|{id:number;kind:'quest';saved?:QuestLinks};
const names:Record<string,string>=instanceNames;
const matches=(r:LootLinks|QuestLinks,id:number,kind:Props['kind'])=>r?.source==='supabase-archive'&&(kind==='loot'?'rows' in r&&r.itemId===id&&Array.isArray(r.rows):'rewards' in r&&r.questId===id&&Array.isArray(r.rewards)&&Array.isArray(r.instances));
/** Dungeon loot of an item, or rewards and dungeons of a quest. Shown only when the archive has something. */
export default function ArchiveRelationshipPanel({id,kind,saved}:Props){
 const t=useTranslation(),[loaded,setLoaded]=useState<LootLinks|QuestLinks|null>(null);
 useEffect(()=>{if(saved)return;const ac=new AbortController();setLoaded(null);
  fetch('/__everpath/'+(kind==='loot'?'item':'quest')+'-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,links:true}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error('Archive unavailable');return r.json()}).then(r=>{if(!ac.signal.aborted&&matches(r,id,kind))setLoaded(r)}).catch(()=>{/* An optional section: without an answer it stays hidden. */});
  return()=>ac.abort();
 },[id,kind,saved]);
 const result=saved??loaded;
 if(!result||!matches(result,id,kind))return null;
 if('rows' in result){
  if(!result.rows.length)return null;
  const scopes={boss:t('Boss loot','Boss ganimeti','Bossbeute'),trash:t('Trash loot','Trash ganimeti','Trash-Beute'),notable:t('Notable item, not a confirmed drop','Öne çıkan eşya, düştüğü doğrulanmadı','Bemerkenswert, kein bestätigter Drop')};
  return <section className="ep-record-section"><h2>{t('Dungeon and raid loot','Zindan ve baskın ganimeti','Dungeon- und Schlachtzugsbeute')}</h2><RecordCards>{result.rows.map((r,i)=>{const wing=wingDefinitions.find(w=>w.slug===r.wing_slug);return <RecordCard key={i} href={dungeonPath(wing?.slug??r.instance_name,r.scope==='trash'?'trash':'bosses')} icon={<Swords size={22}/>} name={r.boss||r.creature||wing?.name||r.instance_name} meta={[(r.boss||r.creature)&&(wing?.name??r.instance_name),scopes[r.scope]]} tags={[r.evidence==='seen'&&t('Seen in Forever','Forever’da görüldü','In Forever gesehen'),r.wing_status==='parent-unassigned'&&t('Wing not confirmed','Kanat doğrulanmadı','Flügel nicht bestätigt')]}/>})}</RecordCards>
   {result.total>result.rows.length&&<p>{result.rows.length} / {result.total}</p>}</section>;
 }
 return <>
  {result.rewards.length>0&&<section className="ep-record-section"><h2>{t('Rewards','Ödüller','Belohnungen')}</h2><RecordCards>{result.rewards.map((r,i)=><RecordCard key={r.id+'-'+i} href={'/items/'+r.id} icon={<Package size={22}/>} name={r.name} meta={[r.kind==='choice'?t('One of the choices','Seçeneklerden biri','Zur Auswahl'):r.kind==='fixed'?t('Always given','Her zaman verilir','Immer enthalten'):null]}/>)}</RecordCards>
   {result.rewardCount>result.rewards.length&&<p>{result.rewards.length} / {result.rewardCount}</p>}</section>}
  {result.instances.length>0&&<section className="ep-record-section"><h2>{t('Dungeons and raids','Zindanlar ve baskınlar','Dungeons und Schlachtzüge')}</h2><RecordCards>{result.instances.map((r,i)=><RecordCard key={r.slug+i} href={dungeonPath(r.slug,'quests')} icon={<Swords size={22}/>} name={names[r.slug]??r.slug} meta={[t('Open in the dungeon journal','Zindan günlüğünde aç','Im Dungeon-Journal öffnen')]}/>)}</RecordCards></section>}
 </>;
}
