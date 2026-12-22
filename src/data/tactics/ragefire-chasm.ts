import {boss,type DungeonTactics} from './types.ts';
export const ragefireChasm:DungeonTactics={
 slug:'ragefire-chasm',
 wings:[{wing:'Ragefire Chasm',slug:'ragefire-chasm',
  pull:['Lav kenarında dövüşme. Grupları temiz mağaraya geri çek, caster\'lar tank\'a gelsin.','Do not fight at the lava\'s edge. Pull back into the cleared cave so casters come to the tank.','Nicht am Lavarand kämpfen. In die geräumte Höhle zurückziehen, damit Zauberer zum Tank kommen.'],
  trash:[
   {name:'Ragefire Shaman',kind:'healer',tip:['İlk hedef. Healing Wave\'i kes; elinde kalırsa Lightning Bolt\'u da.','First target. Interrupt Healing Wave, and Lightning Bolt if you can.','Erstes Ziel. Healing Wave unterbrechen, wenn möglich auch Lightning Bolt.']},
   {name:'Searing Blade Warlock',kind:'caster',tip:['Shadow Bolt ile en çok hasarı o verir. Kes ve melee\'lerden önce öldür.','Deals the most damage with Shadow Bolt. Interrupt it and kill it before the melee.','Macht mit Shadow Bolt den meisten Schaden. Unterbrechen und vor den Nahkämpfern töten.']},
   {name:'Searing Blade Cultist',kind:'caster',tip:['Curse of Agony koyar; laneti kaldırabiliyorsan kaldır.','Casts Curse of Agony; remove it if you can.','Wirkt Curse of Agony; wenn möglich entfernen.']},
   {name:'Searing Blade Enforcer',kind:'melee',tip:['Shield Slam tank\'ı sersemletir; o an Warlock\'u kesecek biri hazır olsun.','Shield Slam stuns the tank; someone else must be ready to interrupt the Warlock.','Shield Slam betäubt den Tank; ein anderer muss den Warlock unterbrechen.']},
   {name:'Earthborer',kind:'melee',tip:['Asidi tank\'ın zırhını düşürür. Başka melee grubuyla birlikte çekme.','Its acid lowers the tank\'s armor. Do not pull it with other melee packs.','Seine Säure senkt die Rüstung. Nicht mit anderen Nahkampfgruppen ziehen.']}
  ]}],
 bosses:[
  boss('Oggleflint',
   null,
   null,
   ['Cleave tank\'ın yanındakine de vurur; arkada dur.','Cleave also hits whoever stands by the tank; stay at the back.','Cleave trifft auch den neben dem Tank; hinten bleiben.'],
   null),
  boss('Taragaman the Hungerer',
   ['Lavdan uzakta tut; Uppercut seni içine atabilir.','Keep away from the lava; Uppercut can throw you in.','Von der Lava fernhalten; Uppercut kann euch hineinwerfen.'],
   ['Fire Nova menzilinin dışında kal.','Remain beyond the reach of Fire Nova.','Außer Reichweite von Fire Nova bleiben.'],
   ['Canın azsa Fire Nova öncesi iki adım geri çık.','If you are low, take two steps back before Fire Nova.','Bei wenig Leben vor Fire Nova zwei Schritte zurück.'],
   null),
  boss('Jergosh the Invoker',
   null,
   null,
   ['Immolate\'i kes.','Interrupt Immolate.','Immolate unterbrechen.'],
   ['Curse of Weakness\'ı melee\'den kaldır.','Remove Curse of Weakness from melee.','Curse of Weakness von Nahkämpfern entfernen.']),
  boss('Bazzalan',
   null,
   ['Deadly Poison birikir; tank\'tan temizle.','Deadly Poison stacks up; cure the tank.','Deadly Poison stapelt sich; den Tank heilen.'],
   null,
   null)
 ]
};
