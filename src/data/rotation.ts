/** What to press and in which order, per role. Checked against several Forever guides and the saved spell records. [Turkish, English, German] */
import {druidRotations} from './guides/druid.ts';
import {mageRotations} from './guides/mage.ts';
import {rogueRotations} from './guides/rogue.ts';
import {warriorRotations} from './guides/warrior.ts';
import {hunterRotations} from './guides/hunter.ts';
import {shamanRotations} from './guides/shaman.ts';
import {paladinRotations} from './guides/paladin.ts';
import {priestRotations} from './guides/priest.ts';
import {warlockRotations} from './guides/warlock.ts';
import {step as s,type RotationGuide} from './guides/types.ts';
export type {LocalText} from './guides/types.ts';
export const rotations:Record<string,RotationGuide>={
 'druid:cat':{
  summary:['Rake ve Rip hedefin üstünde kalsın, artan Energy\'yi Shred\'e harca. Listeyi yukarıdan aşağı oku: şartı tutan ilk yeteneğe bas.','Keep Rake and Rip on the target and spend spare Energy on Shred. Read from the top and press the first ability whose condition is met.','Rake und Rip auf dem Ziel halten und übrige Energie für Shred nutzen. Von oben lesen und die erste Fähigkeit drücken, deren Bedingung passt.'],
  lists:[
   {title:['Savaşa giriş','Opening','Einstieg'],steps:[
    s('Prowl',['Gizlilikte hedefin arkasına geç.','Stealth and get behind the target.','Verstohlen hinter das Ziel gehen.'],20),
    s('Ravage',['Arkadan aç. 32. seviyeden önce Shred ile başla.','Open from behind. Before level 32 start with Shred.','Von hinten eröffnen. Vor Stufe 32 mit Shred beginnen.'],32)
   ]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[
    s('Faerie Fire',['Hedefte yoksa at; zırhını düşürür.','Apply if it is missing; it lowers armor.','Anwenden, wenn es fehlt; senkt die Rüstung.'],18),
    s('Rip',['5 Combo Point\'te at, bitmeden yenileme. Düşman birkaç saniyede ölecekse atma.','Use at 5 Combo Points and do not refresh it early. Skip it if the target dies in a few seconds.','Bei 5 Combopunkten nutzen, nicht zu früh erneuern. Weglassen, wenn das Ziel in wenigen Sekunden stirbt.'],20),
    s('Ferocious Bite',['5 Combo Point ve en az 70 Energy varken, Rip\'in bitmesine 3 saniyeden fazla kaldıysa.','At 5 Combo Points and 70+ Energy, while Rip still has more than 3 seconds left.','Bei 5 Combopunkten und mindestens 70 Energie, solange Rip noch über 3 Sekunden läuft.'],32),
    s('Shifting Power',['Energy 50\'nin altına inince. Mana harcar, 8 saniyede bir kullanılır.','When Energy drops below 50. It costs Mana and is ready every 8 seconds.','Wenn die Energie unter 50 fällt. Kostet Mana, alle 8 Sekunden bereit.'],40),
    s('Rake',['Etkisi bitince yeniden at. Üst üste bindirme.','Reapply once it has run out. Never overwrite it.','Nach Ablauf erneuern. Nie überschreiben.'],24),
    s('Shred',['Kalan Energy ile Combo Point topla; hedefin arkasında olman gerekir. Clearcasting çıkarsa önce buna bas.','Build Combo Points with the rest of your Energy; you must be behind the target. Use it first when Clearcasting procs.','Mit restlicher Energie Combopunkte aufbauen; ihr müsst hinter dem Ziel stehen. Bei Clearcasting zuerst nutzen.'],20),
    s('Claw',['Arkaya geçemiyorsan Shred\'in yerine.','In place of Shred when you cannot get behind.','Statt Shred, wenn ihr nicht hinter das Ziel kommt.'],20)
   ]},
   {title:['Birden çok hedef','Several targets','Mehrere Ziele'],steps:[
    s('Rake',['Her hedefe bir kez dağıt.','Spread it to each target once.','Einmal auf jedes Ziel verteilen.'],24),
    s('Rip',['5 Combo Point\'i ilk ölmesi gereken hedefe harca. Combo Point\'i harcamadan hedef değiştirme, silinir.','Spend 5 Combo Points on the target that should die first. Switching before you spend them loses them.','5 Combopunkte auf das Ziel, das zuerst sterben soll. Beim Wechsel vor dem Ausgeben gehen sie verloren.'],20),
    {title:['Bear\'a geçmeyi düşün','Consider Bear','Bärengestalt erwägen'],when:['Cat\'in gerçek bir alan hasarı yok. Üç ve daha çok düşmanda Bear ile Swipe çoğu zaman daha iyi.','Cat has no real area damage. Against three or more, Swipe in Bear is usually better.','Die Katze hat keinen echten Flächenschaden. Ab drei Gegnern ist Swipe als Bär meist besser.']}
   ]}
  ],
  tips:[
   ['Talent\'larında Shredding Attacks yoksa Shred pahalıdır: Combo Point\'i Claw ile topla, Shred\'i Clearcasting\'e sakla.','Without the Shredding Attacks talent Shred is expensive: build with Claw and keep Shred for Clearcasting.','Ohne das Talent Shredding Attacks ist Shred teuer: mit Claw aufbauen und Shred für Clearcasting aufheben.'],
   ['Hedefin önünde durma. Hem parry yersin hem Cleave alırsın.','Do not stand in front of the target. You get parried and cleaved.','Nicht vor dem Ziel stehen. Ihr werdet pariert und von Cleave getroffen.']
  ],
  caveat:['60. seviye içindir; açılmamış yeteneği atla. Sayılar rehberlerin önerisidir, sınıf ayarlarıyla değişebilir.','Written for level 60; skip what you have not unlocked. The numbers are guide recommendations and may change with class tuning.','Für Stufe 60; nicht freigeschaltete Fähigkeiten überspringen. Die Zahlen sind Empfehlungen und können sich mit Klassenanpassungen ändern.']
 },
 'druid:bear':{
  summary:['Primal Bite\'ı bekletme, arasını Lacerate ile doldur. Rage taşarsa Maul\'a bas. Listeyi yukarıdan aşağı oku.','Never hold Primal Bite, fill the gaps with Lacerate and press Maul when Rage overflows. Read from the top.','Primal Bite nie zurückhalten, dazwischen Lacerate nutzen und bei zu viel Wut Maul drücken. Von oben lesen.'],
  lists:[
   {title:['Pull','Pull','Pull'],steps:[
    s('Enrage',['Çekmeden birkaç saniye önce, Rage ile başlamak için.','A few seconds before the pull, to start with Rage.','Einige Sekunden vor dem Pull, um mit Wut zu beginnen.'],12),
    s('Faerie Fire',['Uzaktan ilk temas ve ilk aggro.','First contact and first threat from range.','Erster Kontakt und erste Bedrohung aus der Ferne.'],18),
    s('Maul',['Yaklaşırken hazırla; ilk vuruşun aggro\'yu sana bağlar.','Queue it on the way in; the first hit secures threat.','Beim Heranlaufen vorbereiten; der erste Treffer sichert Bedrohung.'],10)
   ]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[
    s('Lacerate',['Hedefte 5 kat var ve 3 saniyeden az kaldıysa önce bunu yenile.','Refresh this first when it has 5 stacks and under 3 seconds left.','Zuerst erneuern, wenn 5 Stapel unter 3 Sekunden Restzeit haben.']),
    s('Primal Bite',['Her hazır olduğunda, 6 saniyede bir. En güçlü aggro yeteneğin.','Whenever it is ready, every 6 seconds. It is your strongest threat ability.','Sobald bereit, alle 6 Sekunden. Eure stärkste Bedrohungsfähigkeit.'],40),
    s('Demoralizing Roar',['Hedefte yoksa at; sana gelen melee hasarı azalır.','Apply if missing; it lowers the melee damage you take.','Anwenden, wenn es fehlt; senkt den erlittenen Nahkampfschaden.'],10),
    s('Lacerate',['Boşlukları doldur, 5 kata kadar biriktir.','Fill the gaps and stack it up to 5.','Lücken füllen und bis 5 stapeln.']),
    s('Maul',['Rage 35\'in üstündeyse. Altındayken basarsan Primal Bite\'a Rage kalmaz.','Above 35 Rage. Below that it leaves none for Primal Bite.','Über 35 Wut. Darunter bleibt keine für Primal Bite.'],10)
   ]},
   {title:['Üç ve daha çok hedef','Three or more targets','Drei oder mehr Ziele'],steps:[
    s('Demoralizing Roar',['İlk iş; hem hasarı azaltır hem herkese aggro verir.','First; it lowers damage and puts threat on everyone.','Zuerst; senkt den Schaden und erzeugt Bedrohung bei allen.'],10),
    s('Swipe (Bear Form)',['Lacerate\'in yerine sürekli bas.','Keep pressing it in place of Lacerate.','Ständig statt Lacerate nutzen.'],16),
    s('Maul',['Rage 35\'in üstündeyse ilk ölecek hedefe.','Above 35 Rage, on the target that dies first.','Über 35 Wut, auf das Ziel, das zuerst stirbt.'],10),
    s('Growl',['Bir düşman healer\'a kaçarsa hemen.','At once when an enemy runs to your healer.','Sofort, wenn ein Gegner zum Heiler läuft.'],10)
   ]},
   {title:['Hayatta kalmak','Staying alive','Überleben'],steps:[
    s('Barkskin',['Fiziksel hasarı 15 saniye %20 azaltır, dakikada bir hazır. Büyük bir vuruş beklemiyorsan erken kullan.','Cuts physical damage by 20% for 15 seconds, ready once a minute. Use it early unless a big hit is coming.','Senkt körperlichen Schaden 15 Sekunden um 20 %, einmal pro Minute. Früh nutzen, wenn kein schwerer Treffer bevorsteht.'],44),
    s('Frenzied Regeneration',['Zindanda healer\'a nefes aldırır. Raid boss\'unda seni tek başına kurtarmaz.','Gives your healer a break in dungeons. It will not save you alone on a raid boss.','Entlastet den Heiler in Dungeons. Bei Raidbossen rettet es euch nicht allein.'],36)
   ]}
  ],
  tips:[],
  caveat:['60. seviye içindir; açılmamış yeteneği atla. Primal Bite ve Lacerate talent\'tır; yoksa Swipe ve Maul kullan. Sayılar sınıf ayarlarıyla değişebilir.','Written for level 60; skip what you have not unlocked. Primal Bite and Lacerate are talents; without them use Swipe and Maul. The numbers may change with class tuning.','Für Stufe 60; nicht freigeschaltete Fähigkeiten überspringen. Primal Bite und Lacerate sind Talente; ohne sie Swipe und Maul nutzen. Die Zahlen können sich ändern.']
 },
 ...druidRotations,
 ...mageRotations,
 ...rogueRotations,
 ...warriorRotations,
 ...hunterRotations,
 ...shamanRotations,
 ...paladinRotations,
 ...priestRotations,
 ...warlockRotations
};
