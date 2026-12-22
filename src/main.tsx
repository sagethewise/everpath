const LegalPage=lazy(()=>import('./components/LegalPage').then(m=>({default:m.LegalPage})));
import {LanguageProvider,useLanguage} from './lib/language';
// v1.7.1 site search
// Everpath v1.7 unified
import {lazy,Suspense,useEffect,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Layout,type Page} from './components/Layout';
import {Home} from './views/Home';
import {readState,writeState} from './lib/storage';
import type {PlanItem} from './lib/planner';
const Professions=lazy(()=>import('./views/Professions').then(m=>({default:m.Professions})));
const Mounts=lazy(()=>import('./views/Mounts').then(m=>({default:m.Mounts})));
const Story=lazy(()=>import('./views/Story').then(m=>({default:m.Story})));
const AuctionExplorer=lazy(()=>import('./views/AuctionExplorer').then(m=>({default:m.AuctionExplorer})));
import {currentRoute,goTo,onRouteChange,replaceRoute,startRouter} from './lib/route';
import {classRoute} from './lib/class-path.mjs';
import {dungeonRoute} from './lib/dungeon-path.mjs';
import {startMeasurement} from './lib/measurement';
import {applyPageMeta} from './lib/page-meta-client';
function currentPage():Page{const p=location.pathname.slice(1);if(/^quests\/[1-9]\d{0,8}$/.test(p))return 'quest-catalogue';if(/^items\/[1-9]\d{0,8}$/.test(p))return 'item-catalogue';if(/^spells\/[1-9]\d{0,8}$/.test(p))return 'spell-catalogue';if(dungeonRoute(location.pathname))return 'dungeons';if(classRoute(location.pathname))return 'class-journal';if(p==='workshop'||p==='workshop/druid')return import.meta.env.VITE_ENABLE_CLASS_WORKSHOP==='true'?'workshop':'home';if(p==='pets'||p==='coverage'){replaceRoute('/');return 'home'}return ['class-journal','character-progress','quest-catalogue','item-catalogue','spell-catalogue','professions','mounts','auction','atlas','story','dungeons'].includes(p)?p as Page:'home'}
const ClassJournal=lazy(()=>import('./views/ClassJournal'));
const CharacterProgress=lazy(()=>import('./views/CharacterProgress'));
const QuestCatalogue=lazy(()=>import('./views/QuestCatalogue').then(m=>({default:m.QuestCatalogue})));
const QuestDetail=lazy(()=>import('./views/QuestCatalogue').then(m=>({default:m.QuestDetail})));
const ItemCatalogue=lazy(()=>import('./views/ItemCatalogue').then(m=>({default:m.ItemCatalogue})));
const ItemDetail=lazy(()=>import('./views/ItemCatalogue').then(m=>({default:m.ItemDetail})));
const SpellCatalogue=lazy(()=>import('./views/SpellCatalogue').then(m=>({default:m.SpellCatalogue})));
const SpellDetail=lazy(()=>import('./views/SpellDetail').then(m=>({default:m.SpellDetail})));
const ClassWorkshop=lazy(()=>import('./views/ClassWorkshop').then(m=>({default:m.ClassWorkshop})));
const DruidPilot=lazy(()=>import('./views/DruidPilot').then(m=>({default:m.DruidPilot})));
const DungeonJournal=lazy(()=>import('./views/DungeonJournal').then(m=>({default:m.DungeonJournal})));
const LivingAtlas=lazy(()=>import('./components/LivingAtlas'));
import './legacy.css';import './app.css';import './factions.css';import './home-polish.css';import './recipe-cards.css';import './material-price.css';import './foreverdb-recipe.css';
import './styles/atlas-explorer.css';
type Faction='alliance'|'horde';
const initial=readState();function App(){const {language}=useLanguage();const [faction,setFaction]=useState<Faction>(()=>(()=>{try{return localStorage.getItem('everpath:faction')==='horde'?'horde':'alliance'}catch{return 'alliance'}})());useEffect(()=>{try{localStorage.setItem('everpath:faction',faction)}catch{}document.documentElement.dataset.faction=faction},[faction]);const[page,setPage]=useState<Page>(currentPage);const[route,setRoute]=useState(currentRoute);const[profession,setProfession]=useState(initial.profession);const[skill,setSkill]=useState(initial.skill);const[owned]=useState(initial.owned);const[plan,setPlan]=useState<PlanItem[]>(initial.plan);useEffect(()=>{writeState({profession,skill,owned,plan,checked:[]})},[profession,skill,owned,plan]);useEffect(()=>{const handler=()=>{setPage(currentPage());setRoute(currentRoute())};return onRouteChange(handler)},[]);useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'){document.querySelector<HTMLButtonElement>('.close-modal')?.click()}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);const path=route.split('?')[0],guide=classRoute(path);useLayoutEffect(()=>applyPageMeta(path,language),[path,language]);const navigate=(p:Page)=>{if(p==='pets')p='home';goTo(p==='gathering'?'/atlas?mode=gathering':p==='home'?'/':`/${p}`);setPage(p==='gathering'?'atlas':p);window.scrollTo(0,0)};return <Layout page={page} navigate={navigate} faction={faction} setFaction={setFaction}>{<Suspense fallback={<main className="ep-page-loading" role="status">Loading your Everpath tools…</main>}>{route.startsWith('/legal/')?<LegalPage slug={route.slice(7).split('?')[0]}/>:route.startsWith('/lab/druid')&&import.meta.env.VITE_ENABLE_DRUID_LAB==='true'?<DruidPilot/>:/^\/spells\/[1-9]\d{0,8}$/.test(route.split('?')[0])?<SpellDetail id={Number(route.split('?')[0].slice(8))}/>:/^\/items\/[1-9]\d{0,8}$/.test(route.split('?')[0])?<ItemDetail key={route} id={Number(route.split('?')[0].slice(7))}/>:/^\/quests\/[1-9]\d{0,8}$/.test(route.split('?')[0])?<QuestDetail key={route} id={Number(route.split('?')[0].slice(8))}/>:page==='class-journal'?<ClassJournal key={guide?.className??route} initialClass={guide?.className??new URLSearchParams(route.split('?')[1]??'').get('class')??''} guide={guide?.spec?.key}/>:page==='character-progress'?<CharacterProgress/>:page==='quest-catalogue'?<QuestCatalogue faction={faction} setFaction={setFaction}/>:page==='item-catalogue'?<ItemCatalogue key={route}/>:page==='spell-catalogue'?<SpellCatalogue key={route} initialClass={new URLSearchParams(route.split('?')[1]??'').get('class')??''}/>:page==='workshop'&&import.meta.env.VITE_ENABLE_CLASS_WORKSHOP==='true'?<ClassWorkshop detail={route.split('?')[0]==='/workshop/druid'}/>:page==='professions'?<Professions profession={profession} setProfession={setProfession} skill={skill} setSkill={setSkill} plan={plan} setPlan={setPlan}/>:page==='mounts'?<Mounts/>:page==='auction'?<AuctionExplorer/>:page==='dungeons'?<DungeonJournal/>:page==='atlas'?<LivingAtlas/>:page==='story'?<Story navigate={navigate}/>:<Home navigate={navigate}/>}</Suspense>}</Layout>};startRouter();startMeasurement();createRoot(document.getElementById('root')!).render(<LanguageProvider><App/></LanguageProvider>);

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

import './ux2-glass-shell.css';
import './shared-design-system.css';
import './page-banner.css';
import './page-rhythm.css';
import './explorer-glass.css';

import './legal.css';
