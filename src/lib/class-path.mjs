/** Every class guide: the part of the address, the guide key in rotation.ts and stat-priority.ts, its name and its role. */
const spec=(slug,name,role,key=slug)=>({slug,name,role,key});
export const classGuides={
 druid:{name:'Druid',specs:[spec('balance','Balance','DPS'),spec('feral-cat','Feral Cat','DPS','cat'),spec('feral-bear','Feral Bear','Tank','bear'),spec('restoration','Restoration','Healer')]},
 hunter:{name:'Hunter',specs:[spec('beast-mastery','Beast Mastery','DPS'),spec('marksmanship','Marksmanship','DPS'),spec('survival','Survival','DPS')]},
 mage:{name:'Mage',specs:[spec('arcane','Arcane','DPS'),spec('fire','Fire','DPS'),spec('frost','Frost','DPS')]},
 paladin:{name:'Paladin',specs:[spec('holy','Holy','Healer'),spec('protection','Protection','Tank'),spec('retribution','Retribution','DPS')]},
 priest:{name:'Priest',specs:[spec('discipline','Discipline','Healer'),spec('holy','Holy','Healer'),spec('shadow','Shadow','DPS')]},
 rogue:{name:'Rogue',specs:[spec('assassination','Assassination','DPS'),spec('combat','Combat','DPS'),spec('subtlety','Subtlety','DPS')]},
 shaman:{name:'Shaman',specs:[spec('elemental','Elemental','DPS'),spec('enhancement','Enhancement','DPS'),spec('restoration','Restoration','Healer')]},
 warlock:{name:'Warlock',specs:[spec('affliction','Affliction','DPS'),spec('demonology','Demonology','DPS'),spec('destruction','Destruction','DPS')]},
 warrior:{name:'Warrior',specs:[spec('arms','Arms','DPS'),spec('fury','Fury','DPS'),spec('protection','Protection','Tank')]}
};
export const classPath=(className,key)=>{
 const guide=key&&classGuides[className]?.specs.find(s=>s.key===key);
 return '/classes/'+className+(guide?'/'+guide.slug:'');
};
/** The class, and the specialization if there is one, in an address such as /classes/druid/feral-cat. */
export function classRoute(path){
 const [,className,slug]=/^\/classes\/([a-z]+)(?:\/([a-z-]+))?$/.exec(path)??[];
 if(!className||!Object.hasOwn(classGuides,className))return null;
 const guide=slug?classGuides[className].specs.find(s=>s.slug===slug):null;
 return slug&&!guide?null:{className,spec:guide??null};
}
export const classPages=Object.entries(classGuides).flatMap(([id,c])=>[classPath(id),...c.specs.map(s=>classPath(id,s.key))]);
export function classMeta({className,spec:s}){
 const c=classGuides[className].name;
 if(s){const n=`${s.name} ${c} (${s.role})`;return {
  en:[`${n} guide: rotation and stat priority`,`${s.name} ${c} in WoW Forever: which ability to use first, which stats matter most and what to look for in every gear slot.`],
  tr:[`${n} rehberi: rotation ve stat öncelikleri`,`WoW Forever’da ${s.name} ${c}: hangi yetenek önce kullanılır, hangi statlar önemlidir ve her ekipman yuvasında ne aranır.`],
  de:[`${n}: Rotation und Attributpriorität`,`${s.name} ${c} in WoW Forever: welche Fähigkeit zuerst kommt, welche Attribute zählen und worauf es bei jedem Ausrüstungsplatz ankommt.`]
 }}
 return {
  en:[`${c} guides, abilities and talents`,`${c} in WoW Forever: rotation and stat guides for every specialization, abilities, talents, class quests and trainers.`],
  tr:[`${c} rehberleri, yetenekleri ve talentları`,`WoW Forever’da ${c}: her specialization için rotation ve stat rehberi, yetenekler, talentlar, sınıf görevleri ve eğitmenler.`],
  de:[`${c}: Guides, Fähigkeiten und Talente`,`${c} in WoW Forever: Rotation und Attribute für jede Spezialisierung, Fähigkeiten, Talente, Klassenquests und Lehrer.`]
 };
}
