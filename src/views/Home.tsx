import {useTranslation} from '../lib/language';
import {ArrowRight,Hammer,BookOpen,MapPinned,ScrollText,Users,GraduationCap,Route,Swords,Leaf,Store,Mountain,Shield,Package} from 'lucide-react';
import type {Page} from '../components/Layout';
import '../ux2-home.css';

export function Home({navigate}:{navigate:(p:Page)=>void}){
 const t=useTranslation();
 const groups=[
  {title:t('Explore the world','Dünyayı keşfet','Entdecke die Welt'),id:'explore',tasks:[
   {href:'#/atlas',Icon:MapPinned,title:t('World atlas','Dünya haritası','Weltatlas'),description:t('Explore Azeroth and its zones.','Azeroth ve bölgelerini keşfet.','Erkunde Azeroth und seine Gebiete.')},
   {href:'#/atlas?mode=quests',Icon:ScrollText,title:t('Quests','Görevler','Quests'),description:t('Find quests and where they begin.','Görevleri ve başlangıç noktalarını bul.','Finde Quests und ihre Startpunkte.')},
   {href:'#/atlas?mode=npcs',Icon:Users,title:t('NPCs & vendors','NPC ve satıcılar','NPCs und Händler'),description:t('Find vendors, innkeepers and other services.','Satıcıları, hancıları ve diğer hizmetleri bul.','Finde Händler, Gastwirte und weitere Dienste.')},
   {href:'#/atlas?mode=trainers',Icon:GraduationCap,title:t('Trainers','Eğitmenler','Lehrer'),description:t('Find class, weapon and profession trainers.','Sınıf, silah ve meslek eğitmenlerini bul.','Finde Klassen-, Waffen- und Berufslehrer.')},
   {href:'#/atlas?mode=travel',Icon:Route,title:t('Travel','Ulaşım','Reisen'),description:t('Find flight masters and transport connections.','Uçuş noktalarını ve ulaşım bağlantılarını bul.','Finde Flugmeister und Verkehrsverbindungen.')},
   {href:'#/dungeons',Icon:Swords,title:t('Dungeons & raids','Zindanlar ve baskınlar','Dungeons und Schlachtzüge'),description:t('Browse bosses, loot and entrance locations.','Bossları, ganimetleri ve giriş noktalarını incele.','Entdecke Bosse, Beute und Eingänge.')}
  ]},
  {title:t('Develop your character','Karakterini geliştir','Entwickle deinen Charakter'),id:'character',tasks:[
   {href:'#/character-progress',Icon:Shield,title:t('My character','Karakterim','Mein Charakter'),description:t('Track quests and plan your character journey.','Görevlerini takip et ve karakter yolculuğunu planla.','Verfolge Quests und plane deine Charakterreise.')},
   ...(import.meta.env.VITE_ENABLE_CLASS_WORKSHOP==='true'?[{href:'#/workshop',Icon:GraduationCap,title:t('Class Workshop','Sınıf Atölyesi','Klassenwerkstatt'),description:t('Explore class abilities and progression.','Sınıf yeteneklerini ve ilerlemeyi keşfet.','Entdecke Klassenfähigkeiten und Fortschritt.')}]:[]),
   {href:'#/atlas?mode=gathering',Icon:Leaf,title:t('Gathering','Toplama','Sammeln'),description:t('Find resources by zone and profession.','Bölge ve mesleğe göre kaynakları bul.','Finde Ressourcen nach Gebiet und Beruf.')},
   {href:'#/professions',Icon:Hammer,title:t('Professions & crafting','Meslekler ve üretim','Berufe und Handwerk'),description:t('Explore recipes and plan your crafts.','Tarifleri keşfet ve üretimini planla.','Entdecke Rezepte und plane dein Handwerk.')},
   {href:'#/auction',Icon:Store,title:t('Auction House','Müzayede','Auktionshaus'),description:t('Explore available listings and prices.','Mevcut ilanları ve fiyatları incele.','Erkunde verfügbare Angebote und Preise.')},
   {href:'#/mounts',Icon:Mountain,title:t('Mounts','Binekler','Reittiere'),description:t('Find mounts and acquisition requirements.','Binekleri ve edinme gereksinimlerini bul.','Finde Reittiere und ihre Voraussetzungen.')}
  ]},
  {title:t('Catalogues','Kataloglar','Kataloge'),id:'catalogues',tasks:[
   {href:'#/quest-catalogue',Icon:ScrollText,title:t('Quest catalogue','Görev kataloğu','Questkatalog'),description:t('Find quest records and chains by name or ID.','Görev kayıtlarını ve zincirlerini isim veya ID ile bul.','Finde Quests und Questketten nach Name oder ID.')},
   {href:'#/spell-catalogue',Icon:BookOpen,title:t('Spell catalogue','Yetenek kataloğu','Zauberkatalog'),description:t('Browse abilities by class.','Yetenekleri sınıfa göre incele.','Durchsuche Fähigkeiten nach Klasse.')},
   {href:'#/item-catalogue',Icon:Package,title:t('Item catalogue','Eşya kataloğu','Gegenstandskatalog'),description:t('Find item details and acquisition sources.','Eşya detaylarını ve edinme kaynaklarını bul.','Finde Gegenstandsdetails und Bezugsquellen.')}
  ]}
 ];
 return <main className="ep-home ep-ux2-home">
  <section className="cinematic-hero">
   <div className="cinematic-hero__inner"><div className="cinematic-copy">
    <span className="cinematic-eyebrow">WORLD OF WARCRAFT: FOREVER</span>
    <h1>{t('What will you do in Azeroth today?','Bugün Azeroth’ta ne yapmak istiyorsun?','Was möchtest du heute in Azeroth tun?')}</h1>
    <p>{t('Less searching. More adventuring. Find the tools you need for your next adventure.','Daha az arama, daha çok macera. Bir sonraki maceran için ihtiyacın olan araçları bul.','Weniger suchen, mehr Abenteuer. Finde die Werkzeuge für dein nächstes Abenteuer.')}</p>
   </div></div>
  </section>
  <div className="ep-ux2-tools">
   {groups.map(group=><section className="ep-ux2-group" key={group.id} aria-labelledby={'ux2-'+group.id}>
    <h2 id={'ux2-'+group.id}>{group.title}</h2>
    <div className="ep-ux2-grid">{group.tasks.map(({href,Icon,title,description})=><a key={href} href={href} className="ep-ux2-task" onClick={()=>window.scrollTo(0,0)}>
     <span className="ep-ux2-task-icon"><Icon size={21} aria-hidden="true"/></span>
     <span className="ep-ux2-task-copy"><strong>{title}</strong><small>{description}</small></span>
     <ArrowRight className="ep-ux2-task-arrow" size={17} aria-hidden="true"/>
    </a>)}</div>
   </section>)}
  </div>
  <section className="ep-ux2-secondary" aria-labelledby="forever-story-title"><h2 className="ep-ux2-story-title" id="forever-story-title">{t('Discover the story of Forever','Forever’ın hikâyesini keşfet','Entdecke die Geschichte von Forever')}</h2>
   <section className="ep-story-teaser" aria-label="The story of Forever"><div className="ep-story-teaser__art" aria-hidden="true"/><div className="ep-story-teaser__content"><span className="eyebrow">{t("THE STORY OF FOREVER","FOREVER'IN HİKÂYESİ","DIE GESCHICHTE VON FOREVER")}</span><h2>{t("Old lands. New roads.","Eski diyarlar. Yeni yollar.","Alte Länder. Neue Wege.")}<br/><span>{t("An Azeroth worth rediscovering.","Yeniden keşfedilmeye değer bir Azeroth.","Ein Azeroth, das es neu zu entdecken gilt.")}</span></h2><p>{t("After Warcraft III and before the events of Molten Core, World of Warcraft: Forever returns to the original continents. Explore a renewed level 1–60 world where discovery, crafting and community shape the journey.","Warcraft III sonrasında ve Molten Core olaylarından önce geçen World of Warcraft: Forever, ilk kıtalara dönüyor. Keşif, üretim ve topluluğun yolculuğu şekillendirdiği yenilenmiş 1–60 seviye dünyasını keşfet.","World of Warcraft: Forever kehrt nach Warcraft III und vor den Ereignissen des Geschmolzenen Kerns zu den ursprünglichen Kontinenten zurück. Entdecke eine erneuerte Welt der Stufen 1–60, geprägt von Erkundung, Handwerk und Gemeinschaft.")}</p><button className="ep-story-cta" onClick={()=>navigate('story')}><BookOpen size={18}/> {t("Discover the story","Hikâyeyi keşfet","Geschichte entdecken")} <ArrowRight size={17}/></button><small>{t("Based on Blizzard’s official Forever setting. Read our source-linked overview.","Blizzard'ın resmî Forever anlatısına dayanır. Kaynak bağlantılı özetimizi oku.","Basierend auf Blizzards offiziellem Forever-Szenario. Lies unsere Übersicht mit Quellen.")}</small></div></section>
  </section>
 </main>
}
