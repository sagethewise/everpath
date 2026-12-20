import CharacterProgressPanel from '../components/CharacterProgress';
import {useLanguage} from '../lib/language';
import {blizzardSnapshot} from '../data/imported';
import {liveRecipeData} from '../data/recipes-imported';
const professions=blizzardSnapshot.professions.length?blizzardSnapshot.professions:liveRecipeData.professions;
const professionNames=Object.fromEntries(professions.map(p=>[p.id,p.name]));
export default function CharacterProgress(){const {language}=useLanguage();return <main className="page-body page-body--wide"><div className="panel"><CharacterProgressPanel locale={language} base="" workshop={import.meta.env.VITE_ENABLE_CLASS_WORKSHOP==='true'} professionNames={professionNames}/></div></main>}
