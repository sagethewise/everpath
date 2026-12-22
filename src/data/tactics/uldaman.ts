import {boss,type DungeonTactics} from './types.ts';
export const uldaman:DungeonTactics={
 slug:'uldaman',
 wings:[{wing:'Uldaman',slug:'uldaman',
  pull:['Dar koridorlarda grupları geriye, temiz odaya çek. Basilisk olan gruplarda healer\'ı tank\'tan uzak tut.','In the narrow halls pull packs back into a cleared room. With basilisks around, keep the healer away from the tank.','In den engen Gängen Gruppen in einen geräumten Raum zurückziehen. Bei Basilisken den Heiler vom Tank fernhalten.'],
  trash:[
   {name:'Stonevault Oracle',kind:'healer',tip:['İlk hedef. Healing Wave\'i kes, Lightning Shield\'ı dispel et; kalkan her vuruşta sana hasar verir.','First target. Interrupt Healing Wave and dispel Lightning Shield, which hurts you with every hit.','Erstes Ziel. Healing Wave unterbrechen und Lightning Shield bannen, das bei jedem Treffer schadet.']},
   {name:'Stonevault Geomancer',kind:'caster',tip:['Flame Buffet sonraki Fire hasarını büyütür. Aynı anda iki Geomancer çekme, büyülerini kes.','Flame Buffet makes the next Fire hits stronger. Never pull two Geomancers at once, and interrupt them.','Flame Buffet verstärkt folgende Feuertreffer. Nie zwei Geomancers zugleich ziehen und unterbrechen.']},
   {name:'Shadowforge Geologist',kind:'caster',tip:['Flame Spike yeri yakar; alandan çık ve büyüyü kes.','Flame Spike burns the ground; leave the area and interrupt the cast.','Flame Spike verbrennt den Boden; Fläche verlassen und unterbrechen.']},
   {name:'Jadespine Basilisk',kind:'melee',tip:['Crystalline Slumber tank\'ı 15 saniye uyutur, bunu mutlaka kes. Reflection açıkken büyü atma.','Crystalline Slumber puts the tank out for 15 seconds, so always interrupt it. Cast nothing into Reflection.','Crystalline Slumber setzt den Tank 15 Sekunden außer Gefecht, immer unterbrechen. Nicht in Reflection zaubern.']}
  ]}],
 bosses:[
  boss('Revelosh',null,null,['Chain Lightning\'i kes.','Interrupt his Chain Lightning.','Seinen Chain Lightning unterbrechen.'],['Aranızı açın ki yıldırım az kişiye sıçrasın.','Keep apart so the lightning jumps to fewer players.','Abstand halten, damit der Blitz weniger Spieler trifft.']),
  boss('Baelog, Eric and Olaf',
   ['Üçünü de üstüne al. Shield Slam seni sersemletir; savunmanı başta kullan. Alliance oyuncularına dostturlar.','Hold all three. Shield Slam stuns you, so use a defensive early. They are friendly to Alliance players.','Alle drei halten. Shield Slam betäubt euch, also Defensive früh nutzen. Für Allianzspieler sind sie freundlich.'],null,
   ['Sıra: Olaf, Baelog, Eric.','Order: Olaf, Baelog, Eric.','Reihenfolge: Olaf, Baelog, Eric.'],null),
  boss('Ironaya',
   ['Yüzünü gruptan çevir. Kapıyı açmadan önce çevre temiz olsun.','Face her away from the group. Clear the surroundings before you open her door.','Von der Gruppe wegdrehen. Vor dem Öffnen ihrer Tür die Umgebung räumen.'],
   ['War Stomp\'un ulaşmadığı yerde dur ve sersem tank\'ı yüksek tut.','Stand where War Stomp does not reach and keep the stunned tank high.','Dort stehen, wo War Stomp nicht hinreicht, und den betäubten Tank oben halten.'],
   ['Arkasından vur; Arcing Smash önünü biçer.','Attack from behind; Arcing Smash sweeps the front.','Von hinten angreifen; Arcing Smash trifft die Front.'],null),
  boss('Obsidian Sentinel',
   ['Çıkan Obsidian Shard\'ları healer\'a varmadan topla.','Collect the Obsidian Shards before they get to the healer.','Die Obsidian Shards einsammeln, bevor sie den Heiler erreichen.'],null,
   ['Asıl tehlike parçalar: her çıkanı öldür, sonra boss\'a dön.','The shards are the real danger: kill each one, then return to the boss.','Die Splitter sind die eigentliche Gefahr: jeden töten, dann zurück zum Boss.'],null),
  boss('Ancient Stone Keeper',
   ['Kum fırtınası çıktıkça onu fırtınadan uzağa yürüt.','Walk him away from each sandstorm he raises.','Vor jedem Sandsturm wegziehen.'],
   ['Fırtına sana gelirse büyüyü bırakıp yer değiştir.','If a storm drifts to you, drop the cast and move.','Zieht ein Sturm zu euch, Zauber abbrechen und ausweichen.'],null,null),
  boss('Galgann Firehammer',null,
   ['Amplify Flames ve Flame Lash\'i dispel et; üstünde dururlarsa sonraki ateş çok sert gelir.','Dispel Amplify Flames and Flame Lash; if they stay, the next fire hit is severe.','Amplify Flames und Flame Lash bannen; sonst trifft das nächste Feuer sehr hart.'],
   ['Canın yarının altındaysa Fire Nova\'dan önce çekil.','Below half health, back out before Fire Nova.','Unter halbem Leben vor Fire Nova zurückweichen.'],
   ['Fire Nova\'nın dışından vur.','Attack from beyond Fire Nova.','Von außerhalb der Fire Nova angreifen.']),
  boss('Grimlok',
   ['Basilisk\'i ve caster\'ları Grimlok\'tan ayrı tutmaya çalış.','Try to keep the basilisk and casters apart from Grimlok.','Basilisk und Zauberer möglichst von Grimlok trennen.'],null,
   ['Önce Tremor Totem\'i kır, sonra yardımcılar, sonra Grimlok.','Break Tremor Totem first, then his helpers, then Grimlok.','Erst Tremor Totem, dann seine Helfer, dann Grimlok.'],
   ['Chain Bolt için dağılın ve kesebiliyorsanız kesin.','Spread for Chain Bolt and interrupt it when you can.','Für Chain Bolt verteilen und wenn möglich unterbrechen.']),
  boss('Archaedas',
   ['Archaedas\'ı odanın ortasında tut. Uyanan heykelleri kimin alacağını önceden belirle.','Hold Archaedas in the middle. Decide beforehand who picks up the statues that wake.','Archaedas in der Mitte halten. Vorher festlegen, wer die erwachenden Statuen übernimmt.'],
   ['Uyanan heykeller önce sana gelir; yerini değiştirme, seslen.','Waking statues come for you first; stay put and call out.','Erwachende Statuen kommen zuerst zu euch; stehen bleiben und Bescheid geben.'],
   ['Küçük heykelleri hemen öldür. Earthen Guardian dönerken geri çekil.','Kill small statues at once. Step back while an Earthen Guardian spins.','Kleine Statuen sofort töten. Zurückweichen, wenn ein Earthen Guardian wirbelt.'],
   ['Ground Tremor\'un dışında dur ve uyanan heykeli tank\'a gelene kadar yavaşlat.','Stay out of Ground Tremor and slow woken statues until the tank has them.','Außerhalb von Ground Tremor stehen und Statuen verlangsamen, bis der Tank sie hat.'])
 ]
};
