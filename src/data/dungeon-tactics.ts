import {boss,type DungeonTactics} from './tactics/types.ts';
import {blackrockDepths} from './tactics/blackrock-depths.ts';
import {lowerBlackrock} from './tactics/lower-blackrock.ts';
import {scholomance} from './tactics/scholomance.ts';
import {stratholme} from './tactics/stratholme.ts';
import {sunkenTemple} from './tactics/sunken-temple.ts';
import {zulFarrak} from './tactics/zulfarrak.ts';
import {blackfathomDeeps} from './tactics/blackfathom-deeps.ts';
import {cityOfDalaran} from './tactics/city-of-dalaran.ts';
import {deadmines} from './tactics/deadmines.ts';
import {direMaul} from './tactics/dire-maul.ts';
import {excavationWetlands} from './tactics/excavation-wetlands.ts';
import {hyjalSummit} from './tactics/hyjal-summit.ts';
import {hyjalMechanics,type RaidMechanics} from './tactics/hyjal-mechanics.ts';
import {gnomeregan} from './tactics/gnomeregan.ts';
import {hallOfThanes} from './tactics/hall-of-thanes.ts';
import {maraudon} from './tactics/maraudon.ts';
import {ragefireChasm} from './tactics/ragefire-chasm.ts';
import {razorfenDowns} from './tactics/razorfen-downs.ts';
import {razorfenKraul} from './tactics/razorfen-kraul.ts';
import {ruinsOfLordaeron} from './tactics/ruins-of-lordaeron.ts';
import {shadowfangKeep} from './tactics/shadowfang-keep.ts';
import {stockade} from './tactics/stockade.ts';
import {uldaman} from './tactics/uldaman.ts';
import {upperBlackrock} from './tactics/upper-blackrock.ts';
import {wailingCaverns} from './tactics/wailing-caverns.ts';
export type {LocalText,TacticRole,BossTactic,TrashTarget,WingTactics,DungeonTactics} from './tactics/types.ts';
import type {BossTactic} from './tactics/types.ts';
export const dungeonTactics:DungeonTactics[]=[blackfathomDeeps,cityOfDalaran,deadmines,direMaul,excavationWetlands,gnomeregan,hallOfThanes,maraudon,ragefireChasm,razorfenDowns,razorfenKraul,ruinsOfLordaeron,shadowfangKeep,stockade,uldaman,upperBlackrock,wailingCaverns,
 zulFarrak,sunkenTemple,blackrockDepths,lowerBlackrock,scholomance,stratholme,{
 slug:'scarlet-monastery',
 wings:[
  {wing:'Graveyard',slug:'sm-graveyard',
   pull:['Canı azalan Scarlet askerleri kaçar ve yeni grup getirir. Yavaşlatma veya stun\'ı kaçış anına sakla.','Scarlet soldiers run when hurt and bring back another pack. Save a slow or stun for that moment.','Verletzte Scarlet-Soldaten fliehen und bringen die nächste Gruppe mit. Hebt eine Verlangsamung oder Betäubung dafür auf.'],
   trash:[
    {name:'Scarlet Torturer',kind:'caster',tip:['Immolate atar. Vishas\'ı çekmeden önce odasındaki Torturer\'ların hepsini öldür, yoksa savaşa katılırlar.','Casts Immolate. Kill every Torturer in Vishas\' room before you pull him, or they join the fight.','Wirkt Immolate. Tötet alle Torturers in Vishas\' Raum, bevor ihr ihn zieht, sonst greifen sie mit an.']},
    {name:'Scarlet Scryer',kind:'caster',tip:['Uzaktan Shadow Bolt atar. Interrupt et; tank\'ın yanına gelmiyorsa köşe arkasına çekilip yanına getir.','Casts Shadow Bolt from range. Interrupt it; if it will not come to the tank, step behind a corner.','Wirkt Shadow Bolt aus der Ferne. Unterbrechen; kommt er nicht zum Tank, hinter eine Ecke ziehen.']}
   ]},
  {wing:'Library',slug:'sm-library',
   pull:['Grupları köşe arkasına çek ki caster\'lar tank\'ın yanına gelsin. Bu kanatta wipe\'ların başlıca sebebi kaçan düşmandır.','Pull packs around a corner so the casters come to the tank. Runners are the main cause of wipes in this wing.','Zieht Gruppen um eine Ecke, damit die Zauberer zum Tank kommen. Fliehende Gegner sind hier die häufigste Ursache für Wipes.'],
   trash:[
    {name:'Scarlet Chaplain',kind:'healer',tested:true,tip:['İlk hedef. Arkadaşlarını Renew ile iyileştirir, Power Word: Shield ile korur; o yaşarken diğerleri ölmez. Heal\'ini kes.','First target. It heals allies with Renew and shields them with Power Word: Shield, so nothing else dies while it lives. Interrupt its heals.','Erstes Ziel. Heilt Verbündete mit Renew und schützt sie mit Power Word: Shield; solange er lebt, stirbt sonst niemand. Heilungen unterbrechen.']},
    {name:'Scarlet Adept',kind:'healer',tip:['Heal ve Holy Smite atar. Chaplain ile aynı gruptaysa birini crowd control\'e al, diğerini öldür.','Casts Heal and Holy Smite. If it shares a pack with a Chaplain, crowd-control one and kill the other.','Wirkt Heal und Holy Smite. Steht er mit einem Chaplain zusammen, einen kontrollieren und den anderen töten.']},
    {name:'Scarlet Diviner',kind:'caster',tip:['Fireball ve Mana Burn kullanır. Mana Burn healer\'ı bitirir; interrupt\'ı buna sakla.','Uses Fireball and Mana Burn. Mana Burn drains your healer, so keep an interrupt for it.','Nutzt Fireball und Mana Burn. Mana Burn leert euren Heiler; hebt eine Unterbrechung dafür auf.']},
    {name:'Scarlet Monk',kind:'melee',tip:['Kick ile büyüleri keser. Sona bırak ama healer ve caster\'lardan uzak tut.','Interrupts spells with Kick. Leave it for last, but keep it off your healer and casters.','Unterbricht Zauber mit Kick. Zuletzt töten, aber von Heiler und Zauberern fernhalten.']}
   ]},
  {wing:'Armory',slug:'sm-armory',
   pull:['Koridorlarda devriye gezer. Devriyenin geçmesini bekle, sonra grubu geriye çek.','Patrols walk the halls. Let the patrol pass, then pull the pack back.','Patrouillen laufen durch die Gänge. Lasst sie vorbei und zieht die Gruppe dann zurück.'],
   trash:[
    {name:'Scarlet Protector',kind:'healer',tested:true,tip:['İlk hedef. Zırhlı görünür ama Holy Light ile iyileştirir. Heal\'ini kes, tüm hasarı ona ver.','First target. It looks like a tank but heals with Holy Light. Interrupt the heal and focus it.','Erstes Ziel. Sieht aus wie ein Tank, heilt aber mit Holy Light. Heilung unterbrechen und fokussieren.']},
    {name:'Scarlet Evoker',kind:'caster',tip:['Fireball ve Flamestrike atar. Flamestrike alanından çık; Fire Shield açıkken melee vurdukça hasar alır.','Casts Fireball and Flamestrike. Leave the Flamestrike area; melee take damage when hitting it through Fire Shield.','Wirkt Fireball und Flamestrike. Flamestrike-Fläche verlassen; bei Fire Shield nehmen Nahkämpfer beim Angreifen Schaden.']},
    {name:'Scarlet Conjuror',kind:'caster',tip:['Fire Elemental çağırır ve Fireball atar. Elemental\'i değil Conjuror\'ı öldür ya da Polymorph\'la.','Summons a Fire Elemental and casts Fireball. Kill or Polymorph the Conjuror, not the elemental.','Beschwört ein Feuerelementar und wirkt Fireball. Den Conjuror töten oder verwandeln, nicht das Elementar.']},
    {name:'Scarlet Myrmidon',kind:'melee',tip:['Canı azalınca Enrage olur ve tank\'a çok sert vurur. O an tüm hasarı ona ver, tank da savunmasını o ana saklasın.','Enrages at low health and hits the tank very hard. Burst it down at the end; the tank keeps a defensive for that moment.','Wird bei wenig Leben wütend und trifft den Tank sehr hart. Am Ende schnell töten; der Tank hebt sich dafür eine Defensive auf.']}
   ]},
  {wing:'Cathedral',slug:'sm-cathedral',
   pull:['Avluyu ve şapeli tamamen temizlemeden Mograine\'i çekme; içeride kalan herkes savaşa katılır. Grupları dışarı doğru, tek tek çek.','Do not pull Mograine before the chapel is completely clear; everyone left inside joins the fight. Pull packs outwards, one at a time.','Mograine erst ziehen, wenn die Kapelle ganz leer ist; alle Übrigen greifen mit an. Gruppen einzeln nach draußen ziehen.'],
   trash:[
    {name:'Scarlet Abbot',kind:'healer',tip:['İlk hedef. Heal ve Renew ile grubu ayakta tutar. Interrupt\'ları sıraya koy.','First target. Heal and Renew keep the pack alive. Take turns interrupting.','Erstes Ziel. Heal und Renew halten die Gruppe am Leben. Wechselt euch beim Unterbrechen ab.']},
    {name:'Scarlet Chaplain',kind:'healer',tip:['Abbot\'la aynı iş: Renew ve kalkan. Aynı grupta ikisi varsa birini crowd control\'e al.','Same job as the Abbot: Renew and a shield. If a pack has both, crowd-control one.','Gleiche Aufgabe wie der Abbot: Renew und Schild. Sind beide in der Gruppe, einen kontrollieren.']},
    {name:'Scarlet Sorcerer',kind:'caster',tip:['Blizzard ve Slow kullanır. Blizzard\'dan çık, büyüyü kes.','Uses Blizzard and Slow. Leave the Blizzard and interrupt it.','Nutzt Blizzard und Slow. Blizzard verlassen und unterbrechen.']},
    {name:'Scarlet Wizard',kind:'caster',tip:['Arcane Explosion ile çevresine vurur. Ranged öldürsün, melee canı azaldığında çekilsin.','Hits everyone nearby with Arcane Explosion. Let ranged kill it; melee step back when low.','Trifft mit Arcane Explosion alle in der Nähe. Fernkämpfer sollen ihn töten; Nahkämpfer bei wenig Leben zurückweichen.']},
    {name:'Scarlet Champion',kind:'melee',tip:['Holy Strike ile tank\'a sert vurur. Sona kalır ama healer tank\'ın canını yüksek tutsun.','Hits the tank hard with Holy Strike. It can die last, but the healer should keep the tank topped up.','Trifft den Tank hart mit Holy Strike. Darf zuletzt sterben, aber der Heiler hält den Tank oben.']}
   ]}
 ],
 bosses:[
  boss('Interrogator Vishas',
   ['Odadaki Torturer\'lar ölmeden çekme. Sonrası tek hedefli, düz bir savaş.','Do not pull until the Torturers in the room are dead. After that it is a plain single-target fight.','Erst ziehen, wenn die Torturers im Raum tot sind. Danach ist es ein einfacher Kampf gegen ein Ziel.'],
   ['Shadow Word: Pain\'i dispel et, edemiyorsan üstündeki oyuncuya zamanla iyileştiren bir büyü koy.','Dispel Shadow Word: Pain; if you cannot, keep a heal over time on the player who has it.','Shadow Word: Pain bannen; geht das nicht, eine Heilung über Zeit auf den Spieler legen.'],
   null,null),
  boss('Bloodmage Thalnos',
   ['Olduğu yerde tut ve diğer hayaletlere doğru kaydırma. Hasarın çoğu Shadow Bolt\'tan gelir.','Hold him where he stands and do not drift towards other spirits. Most of your damage taken is Shadow Bolt.','An Ort und Stelle halten und nicht zu anderen Geistern ziehen. Der meiste Schaden kommt von Shadow Bolt.'],
   ['Fire Nova\'dan sonra önce melee\'yi iyileştir. Flame Shock\'u dispel et ve boss\'tan uzak dur.','After Fire Nova heal the melee first. Dispel Flame Shock and stay away from the boss.','Nach Fire Nova zuerst die Nahkämpfer heilen. Flame Shock bannen und Abstand halten.'],
   ['Shadow Bolt\'u kes. Fire Nova gelirken menzilden çık, yerdeki Flame Spike\'ta durma.','Interrupt Shadow Bolt. Step out for Fire Nova and do not stand in Flame Spike.','Shadow Bolt unterbrechen. Bei Fire Nova herausgehen und nicht in Flame Spike stehen.'],
   ['En uzak menzilde kal; Fire Nova oraya ulaşmaz. Flame Spike altına düşerse yer değiştir.','Stay at maximum range, where Fire Nova cannot reach. Move if Flame Spike lands under you.','Auf maximaler Reichweite bleiben, dort trifft Fire Nova nicht. Bei Flame Spike die Position wechseln.']),
  boss('Azshir the Sleepless',
   ['Çevredeki hayaletleri önce temizle. Terrify grubu dağıtır ve başka gruba koşturur.','Clear the spirits around him first. Terrify scatters the group into other packs.','Zuerst die Geister in der Nähe beseitigen. Terrify treibt die Gruppe in andere Gegner.'],
   null,
   ['Soul Siphon\'u interrupt veya stun ile hemen durdur; bu sırada hem hasar verir hem iyileşir.','Stop Soul Siphon at once with an interrupt or stun; it damages you and heals him.','Soul Siphon sofort mit Unterbrechung oder Betäubung stoppen; es schadet euch und heilt ihn.'],null),
  boss('Fallen Champion',
   ['Yüzünü gruptan çevir. Canın %20\'nin altına inerse Execute öldürür; savunmanı o ana sakla.','Face him away from the group. Below 20% health Execute can kill you, so keep a defensive ready.','Von der Gruppe wegdrehen. Unter 20 % Leben kann Execute euch töten; Defensive bereithalten.'],
   ['Tank\'ı %20\'nin altına düşürme.','Never let the tank fall below 20%.','Den Tank nie unter 20 % fallen lassen.'],
   ['Arkasında dur; Cleave önündeki herkese vurur.','Stand behind him; Cleave hits everyone in front.','Hinter ihm stehen; Cleave trifft alle vor ihm.'],null),
  boss('Ironspine',
   ['Poison Cloud yere düştüğünde onu buluttan dışarı çek.','Drag him out of each Poison Cloud he drops.','Aus jeder Poison Cloud herausziehen.'],
   ['Poison ve curse\'ü kaldırabiliyorsan kaldır; bulutta kalanları izle.','Remove the poison and curse if you can, and watch anyone caught in the cloud.','Gift und Fluch entfernen, wenn möglich, und Spieler in der Wolke beobachten.'],
   ['Tank\'la birlikte buluttan çık, vurmayı bırakmak pahasına da olsa.','Leave the cloud with the tank, even if it costs you attacks.','Die Wolke mit dem Tank verlassen, auch wenn es Angriffe kostet.'],null),
  boss('Houndmaster Loksey',
   ['Loksey\'i ve üç köpeği üstüne topla. Köpeklere aggro kurmadan grup alan hasarına başlamasın.','Gather Loksey and all three hounds. The group waits with area damage until you hold the hounds.','Loksey und alle drei Hunde sammeln. Flächenschaden erst, wenn ihr die Hunde haltet.'],
   ['En zor an başlangıç: dört düşman birden tank\'a vurur. Bloodlust\'ta hasar yeniden artar.','The start is the hardest part, with four enemies on the tank. Damage rises again with Bloodlust.','Der Anfang ist am schwersten: vier Gegner am Tank. Mit Bloodlust steigt der Schaden erneut.'],
   ['Sıra: köpekler, sonra Loksey. Tank\'ın hedefindeki köpeğe birlikte vurun.','Order: hounds, then Loksey. Hit the same hound as the tank.','Reihenfolge: Hunde, dann Loksey. Denselben Hund wie der Tank angreifen.'],
   ['Bir köpeği Polymorph, Hibernate veya Freezing Trap ile savaş dışı bırak.','Take one hound out with Polymorph, Hibernate or Freezing Trap.','Einen Hund mit Polymorph, Hibernate oder Freezing Trap ausschalten.']),
  boss('Arcanist Doan',
   ['Odanın ortasında tut ki herkes kenara kaçabilsin. Balon açılınca sen de çık.','Hold him in the middle so everyone can reach the edge. Leave too when the bubble goes up.','In der Raummitte halten, damit alle den Rand erreichen. Bei der Blase selbst auch weggehen.'],
   ['Silence büyünü keser. Tank\'ı önceden yüksek tut, Detonation öncesi herkesi doldur.','Silence stops your casts. Keep the tank high in advance and top everyone up before Detonation.','Silence stoppt eure Zauber. Den Tank vorab oben halten und vor Detonation alle auffüllen.'],
   ['Arcane Bubble açıldığı an vurmayı bırak ve kenara koş. Detonation patlayınca dön.','Stop attacking the moment Arcane Bubble appears and run to the edge. Return after Detonation.','Bei Arcane Bubble sofort aufhören und an den Rand laufen. Nach Detonation zurückkehren.'],
   ['Kenarda kal; Arcane Explosion ve Detonation oraya ulaşmaz. Polymorph\'lanan oyuncuyu dispel et.','Stay at the edge, out of reach of Arcane Explosion and Detonation. Dispel polymorphed players.','Am Rand bleiben, außer Reichweite von Arcane Explosion und Detonation. Verwandelte Spieler bannen.']),
  boss('Herod',
   ['Odanın ortasında tut. Whirlwind\'de geri çekil, tutmaya çalışma. Enrage için savunmanı sakla.','Hold him in the middle. Back off during Whirlwind instead of tanking it. Save a defensive for Enrage.','In der Raummitte halten. Bei Whirlwind zurückweichen statt tanken. Defensive für Enrage aufheben.'],
   ['Mananı bitirme: Herod ölünce Scarlet Trainee dalgası gelir ve çoğu sana koşar.','Keep some mana: a wave of Scarlet Trainees arrives when he dies, and many run at you.','Etwas Mana aufheben: Nach seinem Tod kommt eine Welle Scarlet Trainees, viele laufen auf euch zu.'],
   ['Whirlwind başlar başlamaz uzaklaş, dönüş bitince gir. Bu savaşta en çok melee ölür.','Move away as soon as Whirlwind starts and return when it ends. Melee die most often here.','Bei Whirlwind sofort weggehen und danach zurückkehren. Hier sterben meist Nahkämpfer.'],
   ['Merdivende, onun menzili dışında dur. Trainee dalgası için alan hasarını sakla.','Stand on the stairs, out of his reach. Save your area damage for the Trainee wave.','Auf der Treppe außer Reichweite stehen. Flächenschaden für die Trainee-Welle aufheben.']),
  boss('High Inquisitor Fairbanks',
   ['Yan odayı ve çevresini önce temizle; Fear seni başka gruba koşturabilir.','Clear the side room and its surroundings first; Fear can send you into another pack.','Zuerst den Nebenraum und die Umgebung säubern; Fear kann euch in andere Gruppen treiben.'],
   ['Curse of Blood tank\'ın aldığı fiziksel hasarı artırır. Druid veya Mage hemen kaldırsın.','Curse of Blood raises the physical damage the tank takes. A Druid or Mage should remove it at once.','Curse of Blood erhöht den körperlichen Schaden am Tank. Druide oder Magier sollte es sofort entfernen.'],
   ['Heal\'ini kes, özellikle canı azaldığında.','Interrupt his Heal, above all when he is low.','Heal unterbrechen, vor allem wenn er wenig Leben hat.'],
   ['Power Word: Shield\'ı dispel et veya hızla kır; kalkan varken Heal\'i rahat tamamlar.','Dispel or quickly break Power Word: Shield; behind it he finishes his Heal easily.','Power Word: Shield bannen oder schnell brechen; dahinter beendet er Heal ungestört.']),
  boss('Scarlet Commander Mograine',
   ['Şapel boşsa çek. Hammer of Justice stun\'ından sonra aggro\'yu yeniden kur.','Pull only when the chapel is empty. Rebuild threat after the Hammer of Justice stun.','Erst bei leerer Kapelle ziehen. Nach der Betäubung durch Hammer of Justice Bedrohung neu aufbauen.'],
   ['Mananı koru. O ölünce Whitemane gelir ve asıl savaş başlar.','Save your mana. When he dies Whitemane arrives and the real fight begins.','Mana sparen. Nach seinem Tod kommt Whitemane und der eigentliche Kampf beginnt.'],
   ['Divine Shield açıkken cooldown harcama. Büyük cooldown\'larını Whitemane\'e sakla.','Do not spend cooldowns into Divine Shield. Keep the big ones for Whitemane.','Keine Cooldowns in Divine Shield verschwenden. Die großen für Whitemane aufheben.'],
   ['Büyük cooldown\'larını ve mananı Whitemane\'e sakla.','Keep your big cooldowns and mana for Whitemane.','Große Cooldowns und Mana für Whitemane aufheben.']),
  boss('High Inquisitor Whitemane',
   ['Girince hemen karşıla. Deep Sleep\'ten sonra dirilen Mograine\'i de al; ikisi de sende kalsın.','Pick her up as she enters. After Deep Sleep also take the resurrected Mograine and hold both.','Beim Eintreten sofort übernehmen. Nach Deep Sleep auch den wiederbelebten Mograine; beide halten.'],
   ['Deep Sleep biter bitmez tank\'ı doldur. Uyku boyunca kimse iyileştiremez.','Top up the tank the moment Deep Sleep ends. Nobody can heal during it.','Sofort nach Deep Sleep den Tank auffüllen. Währenddessen kann niemand heilen.'],
   ['Mograine dirilse de Whitemane\'de kal. Interrupt sıranı bil; tek kaçan Heal savaşı uzatır.','Stay on Whitemane even when Mograine is up again. Know your interrupt turn; one missed Heal drags the fight out.','Auf Whitemane bleiben, auch wenn Mograine wieder steht. Unterbrechungsfolge kennen; ein verpasstes Heal verlängert den Kampf.'],
   ['Tüm cooldown\'larını burada kullan: önce Whitemane, sonra Mograine.','Use all your cooldowns here: Whitemane first, then Mograine.','Alle Cooldowns hier einsetzen: erst Whitemane, dann Mograine.'])
 ]
}];
/** "Kormok (Quest)" and "Skul (Rare)" are the same boss without the note in brackets; the guide archive misspells Gelihast. */
const bossKey=(s:string)=>s.toLowerCase().replace('geilhast','gelihast').replace(/\s*\((rare|quest|summoned)\)\s*$/,'').replace(/[^a-z0-9]/g,'');
/** Role advice for one boss, or null when the dungeon has none yet. */
export const bossTactic=(name:string)=>dungeonTactics.flatMap(d=>d.bosses).find(b=>bossKey(b.boss)===bossKey(name))??null;
/** The trash of one wing, or of a whole dungeon that has no wings. Every wing has its own page, so wings are never listed together. */
export const wingTactics=(slug:string|null|undefined)=>dungeonTactics.flatMap(d=>d.wings).find(w=>w.slug===slug)??null;
/** Raids whose shared guide has no role advice of its own. */
export const raidTactics:Record<string,BossTactic[]>={'hyjal-summit':hyjalSummit};
export const raidBossTactic=(slug:string|null|undefined,name:string)=>raidTactics[slug??'']?.find(b=>bossKey(b.boss)===bossKey(name))??null;
/** Raids whose ability list is written here instead of taken from the shared guide. */
export const raidMechanicsBySlug:Record<string,RaidMechanics[]>={'hyjal-summit':hyjalMechanics};
export const raidMechanics=(slug:string|null|undefined,name:string)=>raidMechanicsBySlug[slug??'']?.find(b=>bossKey(b.boss)===bossKey(name))??null;
