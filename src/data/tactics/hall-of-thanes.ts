import {boss,type DungeonTactics} from './types.ts';
export const hallOfThanes:DungeonTactics={
 slug:'hall-of-thanes',
 wings:[{wing:'Hall of Thanes',slug:'hall-of-thanes',
  pull:['Faldrim devriye gezer. Ruh salonlarını temizle, onu temiz odaya çek.','Faldrim patrols. Clear the spirit halls and pull him into an empty room.','Faldrim patrouilliert. Die Geisterhallen räumen und ihn in einen leeren Raum ziehen.'],
  trash:[
   {name:'Tormented Soul',kind:'caster',tip:['Shadow Word: Pain\'i herkese koyabilir. İlk hedef; arkada büyü atarken bırakma.','Can put Shadow Word: Pain on anyone. First target; do not leave one casting behind you.','Kann Shadow Word: Pain auf jeden legen. Erstes Ziel; keinen hinten zaubern lassen.']},
   {name:'Dark Iron Looter',kind:'melee',tip:['Zehirli bıçaklarla vurur; birkaçı birden tank\'ı eritir. Tek tek bitir.','Strikes with poisoned blades; several at once melt the tank. Finish them one by one.','Schlägt mit Giftklingen; mehrere schmelzen den Tank. Einzeln töten.']},
   {name:'Enraged Apparition',kind:'melee',tip:['Sunder Armor yığar. Aynı anda en fazla iki tanesiyle savaş.','Stacks Sunder Armor. Fight two at most.','Stapelt Sunder Armor. Höchstens zwei gleichzeitig.']}
  ]}],
 bosses:[
  boss('Faldrim Anvilmar',
   null,
   ['Anvilmar\'s Curse büyünü yavaşlatır; önce senden kaldırılsın.','Anvilmar\'s Curse slows your casts; have it removed from you first.','Anvilmar\'s Curse verlangsamt eure Zauber; zuerst von euch entfernen.'],
   ['Mind Blast\'i her fırsatta kes.','Interrupt Mind Blast at every chance.','Mind Blast bei jeder Gelegenheit unterbrechen.'],
   null),
  boss('Infurnus (Magmatus)',
   null,
   ['Fire Nova\'nın ulaşmadığı yerden iyileştir.','Heal from where Fire Nova cannot reach.','Von dort heilen, wo Fire Nova nicht hinreicht.'],
   ['Combust\'ı kes.','Interrupt Combust.','Combust unterbrechen.'],
   ['Yandaki çağırıcıları önce hedefle, dinamitten çık.','Target the summoners first and step out of the dynamite.','Zuerst die Beschwörer angreifen und dem Dynamit ausweichen.']),
  boss('Plunder',
   ['Tünelde, köşeye yaslanarak tut; Knock Away\'den sonra aggro\'yu tazele.','Hold it in the tunnel with a corner behind you; refresh threat after Knock Away.','Im Tunnel mit einer Ecke im Rücken halten; nach Knock Away Bedrohung erneuern.'],
   null,
   null,
   null),
  boss('Durgen Dirgehammer',
   ['Hazine odasını tamamen temizle; Fear sizi oraya koşturur. İki golemi de tut.','Clear the vault room completely, since Fear runs you into it. Hold the two golems too.','Den Tresorraum ganz räumen, denn Fear treibt euch hinein. Auch die zwei Golems halten.'],
   ['Rend tank\'ı sürekli kanatır; üstünde Renew gibi bir büyü kalsın.','Rend keeps the tank bleeding; leave a heal over time running.','Rend lässt den Tank ständig bluten; eine Heilung über Zeit laufen lassen.'],
   ['Golemler ilk, Durgen sonra.','Golems before Durgen.','Golems vor Durgen.'],
   null)
 ]
};
