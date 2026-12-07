import {LanguageProvider} from './lib/language';
// v1.7.1 site search
// Everpath v1.7 unified
import {lazy,Suspense,useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Layout,type Page} from './components/Layout';
import {Home} from './views/Home';
import {readState,writeState} from './lib/storage';
import type {PlanItem} from './lib/planner';
const Professions=lazy(()=>import('./views/Professions').then(m=>({default:m.Professions})));
const Mounts=lazy(()=>import('./views/Mounts').then(m=>({default:m.Mounts})));
const Story=lazy(()=>import('./views/Story').then(m=>({default:m.Story})));
const AuctionExplorer=lazy(()=>import('./views/AuctionExplorer').then(m=>({default:m.AuctionExplorer})));
import {normalizeAtlasHash} from './lib/atlas-route.mjs';
const atlasPages:Partial<Record<Page,{mode:string;group?:string;type?:string}>>={npcs:{mode:'npcs'},quests:{mode:'quests'},vendors:{mode:'npcs',group:'vendors'},trainers:{mode:'trainers'},'flight-masters':{mode:'npcs',group:'flight-master'},innkeepers:{mode:'npcs',group:'innkeeper'},'quest-givers':{mode:'npcs',group:'quest'},gathering:{mode:'gathering'},dungeons:{mode:'instances',type:'dungeon'},raids:{mode:'instances',type:'raid'},travel:{mode:'npcs',group:'flight-master'}};
function currentPage():Page{const hash=location.hash;const p=hash.slice(2).split('?')[0] as Page;if(p==='pets'){history.replaceState(null,'','#/');return 'home'}return atlasPages[p]||['professions','mounts','auction','atlas','story'].includes(p)?p:'home'}
function atlasHash(p:Page,hash:string){const config=atlasPages[p];if(!config)return normalizeAtlasHash(hash);const params=new URLSearchParams(hash.split('?')[1]||'');params.set('mode',config.mode);if(config.group)params.set('group',config.group);if(config.type)params.set('type',config.type);return '#/atlas?'+params}
const LivingAtlas=lazy(()=>import('./components/LivingAtlas'));
import './legacy.css';import './app.css';import './factions.css';import './home-polish.css';import './recipe-cards.css';import './material-price.css';import './foreverdb-recipe.css';
import './styles/atlas-explorer.css';
type Faction='alliance'|'horde';
const initial=readState();function App(){const [faction,setFaction]=useState<Faction>(()=>(()=>{try{return localStorage.getItem('everpath:faction')==='horde'?'horde':'alliance'}catch{return 'alliance'}})());useEffect(()=>{try{localStorage.setItem('everpath:faction',faction)}catch{}document.documentElement.dataset.faction=faction},[faction]);const[page,setPage]=useState<Page>(currentPage);const[route,setRoute]=useState(location.hash);const[profession,setProfession]=useState(initial.profession);const[skill,setSkill]=useState(initial.skill);const[owned]=useState(initial.owned);const[plan,setPlan]=useState<PlanItem[]>(initial.plan);useEffect(()=>{writeState({profession,skill,owned,plan,checked:[]})},[profession,skill,owned,plan]);useEffect(()=>{const handler=()=>{setPage(currentPage());setRoute(location.hash)};window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[]);useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'){document.querySelector<HTMLButtonElement>('.close-modal')?.click()}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);const navigate=(p:Page)=>{if(p==='pets')p='home';const zone=new URLSearchParams(location.hash.split('?')[1]||'').get('zone');location.hash=p==='home'?'/':`/${p}${(atlasPages[p]||p==='atlas')&&zone?'?zone='+encodeURIComponent(zone):''}`;setPage(p);setRoute(location.hash);window.scrollTo(0,0)};return <Layout page={page} navigate={navigate} faction={faction} setFaction={setFaction}>{<Suspense fallback={<main className="ep-page-loading" role="status">Loading your Everpath tools…</main>}>{page==='professions'?<Professions profession={profession} setProfession={setProfession} skill={skill} setSkill={setSkill} plan={plan} setPlan={setPlan}/>:page==='mounts'?<Mounts/>:page==='auction'?<AuctionExplorer/>:(page==='atlas'||atlasPages[page])?<LivingAtlas key={page} routeHash={atlasHash(page,route)} routePath={page==='atlas'?'atlas':page}/>:page==='story'?<Story navigate={navigate}/>:<Home navigate={navigate}/>}</Suspense>}</Layout>};createRoot(document.getElementById('root')!).render(<LanguageProvider><App/></LanguageProvider>);

import './collection-explorer.css';

import './site-search-mounts.css';

import './auction-explorer.css';

import './gathering-atlas.css';

import './responsive-header.css';

import './atlas-map.css';

import './atlas-real-map.css';

import './atlas-ingame-map.css';

import './atlas-authentic-map.css';

import './atlas-pin-alignment.css';

import './atlas-zone-levels.css';

import './atlas-zonefocus.css';

import './atlas-map-first.css';

import './atlas-zone-intelligence.css';
import './faction-new-modules.css';
