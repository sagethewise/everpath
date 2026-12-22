/** Which stats a specialization wants, overall and per gear slot. Written from Forever guides and the stats that saved items really carry. [Turkish, English, German] */
import {druidStats} from './guides/druid.ts';
import {mageStats} from './guides/mage.ts';
import {rogueStats} from './guides/rogue.ts';
import {warriorStats} from './guides/warrior.ts';
import {hunterStats} from './guides/hunter.ts';
import {shamanStats} from './guides/shaman.ts';
import {paladinStats} from './guides/paladin.ts';
import {priestStats} from './guides/priest.ts';
import {warlockStats} from './guides/warlock.ts';
import type {StatGuide} from './guides/types.ts';
export type {LocalText} from './guides/types.ts';
export const statPriority:Record<string,StatGuide>={
 'druid:cat':{
  summary:['Önce silahının DPS\'ini yükselt, sonra Hit hedefini tamamla. Kalan her parçada Agility veya Strength\'i yüksek olanı seç.','Raise your weapon\'s DPS first, then reach the Hit target. On every other piece take whichever has more Agility or Strength.','Zuerst die DPS der Waffe erhöhen, dann das Trefferziel erreichen. Bei allen anderen Teilen zählt, was mehr Beweglichkeit oder Stärke hat.'],
  ranks:[
   {stat:['Silah DPS\'i','Weapon DPS','Waffen-DPS'],why:['Forever\'da silahının DPS\'i Cat hasarına doğrudan eklenir. Classic\'ten en büyük fark bu.','In Forever your weapon\'s DPS is added straight to Cat damage. This is the biggest change from Classic.','In Forever zählt die Waffen-DPS direkt zum Katzenschaden. Das ist der größte Unterschied zu Classic.']},
   {stat:['Hit','Hit','Trefferwertung'],target:['Raid boss\'larında %8','8% on raid bosses','8 % bei Raidbossen'],why:['Iskalanan vuruş Energy ve Combo Point kaybettirir. Nature\'s Reach talent\'ı %4\'e kadar verir; zindanda daha azı yeter.','A miss wastes Energy and Combo Points. The Nature\'s Reach talent gives up to 4%; dungeons need less.','Verfehlte Angriffe kosten Energie und Combopunkte. Das Talent Nature\'s Reach gibt bis zu 4 %; in Dungeons reicht weniger.']},
   {stat:['Expertise','Expertise','Waffenkunde'],target:['Raid boss\'larında %6,5','6.5% on raid bosses','6,5 % bei Raidbossen'],why:['Hedefin dodge etmesini önler. Az eşyada bulunur; peşinden koşma, denk gelirse al.','Stops the target from dodging. Few items have it, so take it when it comes rather than chasing it.','Verhindert Ausweichen des Ziels. Nur wenige Gegenstände haben sie; mitnehmen, aber nicht jagen.']},
   {stat:['Agility','Agility','Beweglichkeit'],why:['1 Agility, Cat\'te 1 Attack Power verir; 20 Agility %1 Crit ve %1 Dodge ekler.','1 Agility gives 1 Attack Power in Cat; 20 Agility add 1% Crit and 1% Dodge.','1 Beweglichkeit gibt als Katze 1 Angriffskraft; 20 Beweglichkeit geben 1 % Krit und 1 % Ausweichen.']},
   {stat:['Strength','Strength','Stärke'],why:['1 Strength 2 Attack Power verir. Agility ile değeri çok yakındır; hangisi sayıca fazlaysa onu al.','1 Strength gives 2 Attack Power. It is worth about as much as Agility, so take the larger number.','1 Stärke gibt 2 Angriffskraft. Sie ist etwa so viel wert wie Beweglichkeit; nehmt die größere Zahl.']},
   {stat:['Crit ve Attack Power','Crit and Attack Power','Krit und Angriffskraft'],why:['Agility ve Strength\'in yanında gelirse değerli. Tek başına bunlar için parça değiştirme.','Good next to Agility and Strength. Do not swap a piece for these alone.','Gut zusammen mit Beweglichkeit und Stärke. Nur dafür kein Teil tauschen.']}
  ],
  slots:[
   {slot:['Silah','Weapon','Waffe'],want:['En yüksek DPS','Highest DPS','Höchste DPS'],why:['Form saldırı hızını sabitler, silahın hızı önemsiz. İki elli silahlar genelde öndedir. Üzerindeki stat ikinci sırada gelir.','The form fixes your attack speed, so weapon speed does not matter. Two-handers are usually ahead. Its stats come second.','Die Gestalt legt das Angriffstempo fest, das Waffentempo zählt nicht. Zweihänder liegen meist vorn. Werte kommen an zweiter Stelle.']},
   {slot:['Göğüs, baş, bacak','Chest, head, legs','Brust, Kopf, Beine'],want:['Agility veya Strength, yanında Crit ya da Hit','Agility or Strength with Crit or Hit','Beweglichkeit oder Stärke mit Krit oder Treffer'],why:['En çok stat bu üç parçada. Crit ve Hit\'in en sık çıktığı zırhlar da bunlar; ilk bunları yenile.','These three carry the most stats and most often have Crit and Hit. Upgrade them first.','Diese drei tragen die meisten Werte und am häufigsten Krit und Treffer. Zuerst aufwerten.']},
   {slot:['Omuz','Shoulders','Schultern'],want:['Agility + Hit','Agility + Hit','Beweglichkeit + Treffer'],why:['Hit eksiğini kapatmak için iyi bir yer; yaklaşık her üç omuzluktan birinde var.','A good place to close a Hit gap; about one in three has it.','Gut, um fehlenden Treffer auszugleichen; etwa jedes dritte Teil hat ihn.']},
   {slot:['Eldiven','Gloves','Handschuhe'],want:['Agility veya Strength + Crit','Agility or Strength + Crit','Beweglichkeit oder Stärke + Krit'],why:['Expertise\'in de görülebildiği parçalardan biri. Bulursan kaçırma.','One of the few pieces that can carry Expertise. Do not pass it up.','Eines der wenigen Teile, das Waffenkunde haben kann. Nicht liegen lassen.']},
   {slot:['Bot, bileklik, kemer','Boots, bracers, belt','Stiefel, Armschienen, Gürtel'],want:['En yüksek Agility','Highest Agility','Höchste Beweglichkeit'],why:['Hit ve Crit burada az çıkar. Sayıya bak: Agility\'si yüksek olan kazanır.','Hit and Crit are uncommon here. Simply compare numbers: more Agility wins.','Treffer und Krit sind hier selten. Einfach Zahlen vergleichen: mehr Beweglichkeit gewinnt.']},
   {slot:['Pelerin','Cloak','Umhang'],want:['Agility','Agility','Beweglichkeit'],why:['Beş pelerinden birinde Hit var. Hit\'in eksikse biraz düşük Agility\'ye değer.','One in five has Hit. If you are short of Hit, it is worth losing a little Agility.','Jeder fünfte hat Treffer. Fehlt er euch, lohnt etwas weniger Beweglichkeit.']},
   {slot:['Yüzük','Rings','Ringe'],want:['Hit, sonra Agility veya Strength','Hit, then Agility or Strength','Treffer, dann Beweglichkeit oder Stärke'],why:['Hit hedefini tutturmanın en kolay yolu; yaklaşık her üç yüzükten birinde var ve iki yuvan var.','The easiest way to reach the Hit target: about one in three has it, and you wear two.','Der leichteste Weg zum Trefferziel: etwa jeder dritte hat ihn, und ihr tragt zwei.']},
   {slot:['Kolye','Necklace','Halskette'],want:['Agility veya Attack Power + Crit','Agility or Attack Power + Crit','Beweglichkeit oder Angriffskraft + Krit'],why:['2 Attack Power\'ı 1 Strength gibi say ve öyle karşılaştır.','Count 2 Attack Power as 1 Strength when you compare.','Beim Vergleichen zählen 2 Angriffskraft wie 1 Stärke.']},
   {slot:['Trinket','Trinkets','Schmuckstücke'],want:['Attack Power veya Hit','Attack Power or Hit','Angriffskraft oder Treffer'],why:['Kullanım veya vuruş etkisine de bak; formda çalıştığından emin ol.','Check the on-use or on-hit effect too, and make sure it works in form.','Auch auf Benutzen- oder Treffereffekte achten und prüfen, ob sie in der Gestalt wirken.']}
  ],
  caveat:['Bu bir öneri. Agility ile Strength\'in sırası rehberler arasında değişiyor; hedef yüzdeler 60. seviye içindir.','This is a recommendation. Guides disagree on Agility versus Strength; the target percentages are for level 60.','Dies ist eine Empfehlung. Guides sind sich bei Beweglichkeit und Stärke uneinig; die Zielwerte gelten für Stufe 60.']
 },
 'druid:bear':{
  summary:['Tank\'ta önce hayatta kal: Armor ve Stamina. Aggro\'yu kaybediyorsan silah DPS\'ini ve Hit\'i yükselt.','A tank survives first: Armor and Stamina. If you lose threat, raise weapon DPS and Hit.','Als Tank zählt zuerst das Überleben: Rüstung und Ausdauer. Verliert ihr Bedrohung, Waffen-DPS und Treffer erhöhen.'],
  ranks:[
   {stat:['Armor','Armor','Rüstung'],why:['Bear Form ve Thick Hide zırhını katlar. Fiziksel hasara karşı en güçlü korumandır.','Bear Form and Thick Hide multiply your armor. It is your best protection against physical damage.','Bärengestalt und Thick Hide vervielfachen eure Rüstung. Sie schützt am besten gegen körperlichen Schaden.']},
   {stat:['Stamina','Stamina','Ausdauer'],why:['Büyü hasarına Armor işlemez; orada yalnızca canın korur. Healer\'a da zaman kazandırır.','Armor does nothing against spells; there only your health helps. It also buys your healer time.','Gegen Zauber hilft Rüstung nicht, nur Leben. Das verschafft auch dem Heiler Zeit.']},
   {stat:['Defense','Defense','Verteidigung'],why:['Boss\'un sana Crit atma ihtimalini düşürür. Forever için kesin bir hedef sayı henüz oturmadı.','Lowers the chance that a boss crits you. There is no settled target number for Forever yet.','Senkt die Chance auf kritische Treffer von Bossen. Einen gesicherten Zielwert für Forever gibt es noch nicht.']},
   {stat:['Agility ve Dodge','Agility and Dodge','Beweglichkeit und Ausweichen'],why:['20 Agility %1 Dodge, %1 Crit ve 40 Armor verir. Attack Power bonusu yalnızca Cat\'te işler.','20 Agility give 1% Dodge, 1% Crit and 40 Armor. Its Attack Power bonus only works in Cat.','20 Beweglichkeit geben 1 % Ausweichen, 1 % Krit und 40 Rüstung. Der Angriffskraftbonus gilt nur als Katze.']},
   {stat:['Silah DPS\'i, Hit, Expertise','Weapon DPS, Hit, Expertise','Waffen-DPS, Treffer, Waffenkunde'],target:['Hit: raid boss\'larında %8','Hit: 8% on raid bosses','Treffer: 8 % bei Raidbossen'],why:['Bunlar aggro içindir. Iskalanan veya dodge edilen vuruş aggro üretmez.','These are for threat. An attack that misses or is dodged creates none.','Diese dienen der Bedrohung. Verfehlte oder ausgewichene Angriffe erzeugen keine.']}
  ],
  slots:[
   {slot:['Silah','Weapon','Waffe'],want:['Zindanda DPS, zor boss\'ta Stamina','DPS in dungeons, Stamina on hard bosses','DPS in Dungeons, Ausdauer bei schweren Bossen'],why:['İki elli silahlarda Stamina yüksektir. Silah DPS\'i Bear hasarını ve aggro\'yu artırır.','Two-handers carry a lot of Stamina. Weapon DPS raises Bear damage and threat.','Zweihänder tragen viel Ausdauer. Waffen-DPS erhöht Bärenschaden und Bedrohung.']},
   {slot:['Göğüs, baş, bacak','Chest, head, legs','Brust, Kopf, Beine'],want:['Armor + Stamina','Armor + Stamina','Rüstung + Ausdauer'],why:['En çok Armor ve Stamina bu üçünde. Dodge en sık baş ve bacakta çıkar.','These three have the most Armor and Stamina. Dodge appears most on head and legs.','Diese drei haben am meisten Rüstung und Ausdauer. Ausweichen gibt es am ehesten an Kopf und Beinen.']},
   {slot:['Omuz ve eldiven','Shoulders and gloves','Schultern und Handschuhe'],want:['Stamina + Agility','Stamina + Agility','Ausdauer + Beweglichkeit'],why:['Aggro zorluyorsa Hit\'i omuzda, Expertise\'i eldivende ara.','If threat is a problem, look for Hit on shoulders and Expertise on gloves.','Bei zu wenig Bedrohung Treffer an Schultern und Waffenkunde an Handschuhen suchen.']},
   {slot:['Bot, bileklik, kemer','Boots, bracers, belt','Stiefel, Armschienen, Gürtel'],want:['Stamina + Agility, varsa Defense','Stamina + Agility, Defense if present','Ausdauer + Beweglichkeit, möglichst Verteidigung'],why:['Defense en çok botta görülür; yaklaşık altı bottan birinde var.','Of these, boots carry Defense most often: about one in six.','Verteidigung findet sich hier am ehesten an Stiefeln: etwa an jedem sechsten Paar.']},
   {slot:['Pelerin','Cloak','Umhang'],want:['Stamina + Agility','Stamina + Agility','Ausdauer + Beweglichkeit'],why:['Defense ve Dodge pelerinde nadir. Çıkan yüksek Stamina\'yı bunun için bırakma.','Defense and Dodge are rare here. Do not give up high Stamina for them.','Verteidigung und Ausweichen sind hier selten. Dafür nicht auf viel Ausdauer verzichten.']},
   {slot:['Yüzük ve kolye','Rings and necklace','Ringe und Halskette'],want:['Stamina + Defense','Stamina + Defense','Ausdauer + Verteidigung'],why:['Defense için en iyi yer: yaklaşık her dört parçadan birinde var.','The best place for Defense: about one in four has it.','Der beste Platz für Verteidigung: etwa jedes vierte Teil hat sie.']},
   {slot:['Trinket','Trinkets','Schmuckstücke'],want:['Stamina, Defense veya savunma etkisi','Stamina, Defense or a defensive effect','Ausdauer, Verteidigung oder ein Schutzeffekt'],why:['Zor boss\'ta kullanabileceğin bir savunma etkisi, sabit stat\'tan değerli olabilir.','A defensive effect you can use on a hard boss can be worth more than flat stats.','Ein Schutzeffekt für schwere Bosse kann mehr wert sein als feste Werte.']}
  ],
  caveat:['Bu bir öneri. Forever\'daki boss hasarları netleştikçe Defense ve Armor dengesi değişebilir.','This is a recommendation. The balance of Defense and Armor may change as boss damage in Forever becomes clear.','Dies ist eine Empfehlung. Das Verhältnis von Verteidigung und Rüstung kann sich ändern, sobald der Bossschaden in Forever feststeht.']
 },
 ...druidStats,
 ...mageStats,
 ...rogueStats,
 ...warriorStats,
 ...hunterStats,
 ...shamanStats,
 ...paladinStats,
 ...priestStats,
 ...warlockStats
};
