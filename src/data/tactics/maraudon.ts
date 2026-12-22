import {boss,type DungeonTactics} from './types.ts';
export const maraudon:DungeonTactics={
 slug:'maraudon',
 wings:[
  {wing:'Orange',slug:'maraudon-foulspore',
   pull:['Bu bölüm zehir doludur; grupta zehir kaldıran biri olsun. Ölen slime\'ların bıraktığı gazın içinde savaşma.','This part is full of poison, so bring someone who can cure it. Do not fight in the gas that dead slimes leave.','Dieser Teil ist voller Gift; jemand sollte es heilen können. Nicht im Gas toter Schleime kämpfen.'],
   trash:[
    {name:'Barbed Lasher',kind:'melee',tip:['İlk hedef. Herkesi yere düşürür ve büyüleri keser.','First target. It knocks the group down and breaks casts.','Erstes Ziel. Wirft die Gruppe um und unterbricht Zauber.']},
    {name:'Constrictor Vine',kind:'melee',tip:['Hedefini yerine kilitler. Freezing Trap ile beklet ya da hızla öldür.','Locks its target in place. Hold it in a Freezing Trap or burn it fast.','Hält sein Ziel fest. Mit Freezing Trap aufhalten oder schnell töten.']},
    {name:'Vile Larva',kind:'melee',tip:['Sürekli çıkarlar. Önce yuvalarını (Larva Spewer) kapat, sonra alan hasarıyla temizle.','They keep coming. Shut down the Larva Spewer first, then clear them with area damage.','Sie kommen ständig nach. Erst den Larva Spewer abschalten, dann Flächenschaden.']},
    {name:'Noxious Slime',kind:'melee',tip:['Noxious Cloud çevresine zehir yayar. Tank slime\'ı buluttan dışarı çeksin.','Noxious Cloud spreads poison around it. The tank drags it out of the cloud.','Noxious Cloud verbreitet Gift. Der Tank zieht den Schleim aus der Wolke.']}
   ]},
  {wing:'Purple',slug:'maraudon-wicked',
   pull:['Putridus Shadowstalker görünmeden gezer. Çekmeden önce birkaç saniye bekle ve devriyenin yolunu temizle.','Putridus Shadowstalkers patrol unseen. Wait a few seconds before each pull and clear their path first.','Putridus Shadowstalkers patrouillieren unsichtbar. Vor jedem Pull kurz warten und ihren Weg räumen.'],
   trash:[
    {name:'Deeprot Tangler',kind:'caster',tip:['Entangling Roots ile healer\'ı tank\'tan uzakta bırakır. Kes ya da kökü dispel et; ilk bunu öldür.','Entangling Roots strands your healer away from the tank. Interrupt or dispel it, and kill this one first.','Entangling Roots trennt den Heiler vom Tank. Unterbrechen oder bannen und zuerst töten.']},
    {name:'Putridus Trickster',kind:'melee',tip:['Gouge ile tank\'ı sersemletir ve aggro dağılır. Demon\'dur: Warlock birini Banish ile bekletsin.','Gouges the tank and threat is lost. It is a demon, so a Warlock can banish one.','Setzt den Tank mit Gouge außer Gefecht, Bedrohung geht verloren. Ein Dämon: Hexenmeister können einen verbannen.']},
    {name:'Cavern Shambler',kind:'melee',tip:['Wild Regeneration ile iyileşir, onu kes. Yakındakileri yere düşürür, healer uzakta dursun.','Heals with Wild Regeneration, so interrupt it. It knocks nearby players down; keep the healer away.','Heilt sich mit Wild Regeneration, unterbrechen. Wirft Nahe um; Heiler fernhalten.']},
    {name:'Deeprot Stomper',kind:'melee',tip:['War Stomp yakındaki herkesi sersemletir. Sona bırak, ranged öldürsün.','War Stomp stuns everyone close. Leave it for last and let ranged kill it.','War Stomp betäubt alle in der Nähe. Zuletzt töten, am besten durch Fernkämpfer.']}
   ]},
  {wing:'Earth Song Falls',slug:'maraudon-earth',
   pull:['Knockback seni suya veya başka gruba atar; her pull\'dan önce arkana bak. Hydra\'ları Rotgrip\'ten önce temizle.','Knockbacks throw you into the water or another pack, so check behind you before each pull. Clear the hydras before Rotgrip.','Rückstöße werfen euch ins Wasser oder in andere Gruppen; vor jedem Pull nach hinten schauen. Hydren vor Rotgrip räumen.'],
   trash:[
    {name:'Subterranean Diemetradon',kind:'melee',tip:['Birkaçı birlikte gelir. Sonic Burst yakındaki caster\'ları susturur; healer ve ranged tam menzilde dursun.','Several come together. Sonic Burst silences casters nearby, so healer and ranged stay at full range.','Kommen zu mehreren. Sonic Burst bringt nahe Zauberer zum Schweigen; Heiler und Fernkämpfer auf voller Reichweite.']},
    {name:'Theradrim Guardian',kind:'melee',tip:['Ölünce küçük parçalara bölünür. Alan hasarını o ana sakla; healer tank\'a sokulmasın.','Breaks into small shards when it dies. Save area damage for that, and keep the healer off the tank.','Zerfällt beim Tod in Splitter. Flächenschaden aufheben; Heiler nicht nah am Tank.']},
    {name:'Thessala Hydra',kind:'melee',tip:['Seni geri fırlatır. Tank sırtını kayaya versin.','Throws you back. The tank keeps rock behind them.','Schleudert euch zurück. Der Tank stellt sich mit dem Rücken an Fels.']},
    {name:'Primordial Behemoth',kind:'melee',tip:['Çift gezerler ve çok sert vururlar. Birini Hunter uzakta gezdirsin, öbürünü öldürün.','They come in pairs and hit very hard. A Hunter kites one while you kill the other.','Treten paarweise auf und treffen sehr hart. Ein Jäger beschäftigt einen, den anderen töten.']}
   ]}
 ],
 bosses:[
  boss('Noxxion',
   ['Onu kuru zemine çek. Bölününce çıkan parçaları topla.','Drag him onto dry ground. Gather the spawns when he splits.','Auf trockenen Boden ziehen. Bei der Teilung die Ableger sammeln.'],
   ['Toxic Volley zehrini bir sonraki bölünmeden önce temizle.','Clear the Toxic Volley poison before his next split.','Das Gift von Toxic Volley vor der nächsten Teilung entfernen.'],null,
   ['Bölünme için alan hasarı sakla; parçaları birlikte öldür.','Hold area damage for the split and kill the spawns together.','Flächenschaden für die Teilung aufheben und die Ableger zusammen töten.']),
  boss('Razorlash',
   ['Yüzünü duvara çevir. İsteğe bağlıdır, zor geliyorsa geç.','Turn it to a wall. It is optional, so skip it if you struggle.','Zur Wand drehen. Optional, bei Problemen auslassen.'],
   ['Puncture 10 saniye kanatır; tank\'a zamanla iyileştiren büyü koy.','Puncture bleeds for 10 seconds; put a heal over time on the tank.','Puncture blutet 10 Sekunden; dem Tank eine Heilung über Zeit geben.'],
   ['Cleave\'den kaçmak için arkadan vur.','Hit it from the back to avoid Cleave.','Von hinten schlagen, um Cleave zu meiden.'],null),
  boss('Lord Vyletongue',
   ['Muhafızlarını al; o uzağa ışınlanınca grubu yanına topla.','Take his guards; when he blinks away, regroup the party around you.','Seine Wachen übernehmen; springt er weg, die Gruppe um euch sammeln.'],
   ['Smoke Bomb\'dan uzak dur ki sersemlemeyesin.','Keep clear of Smoke Bomb or you will be stunned.','Von Smoke Bomb fernbleiben, sonst werdet ihr betäubt.'],
   ['O ışınlandıkça peşinden git; muhafızlardan önce ölmeli.','Follow him after each blink; he dies before the guards.','Ihm nach jedem Sprung folgen; er stirbt vor den Wachen.'],null),
  boss('Meshlok the Harvester',null,
   ['Earth Shock uzun büyünü keser; kısa heal\'lerle git.','Earth Shock breaks long casts, so use short heals.','Earth Shock bricht lange Zauber; kurze Heilungen nutzen.'],null,
   ['War Stomp\'un dışında, dağınık durun.','Stay spread and outside War Stomp.','Verteilt und außerhalb von War Stomp bleiben.']),
  boss('Celebras the Cursed',
   ['Çıkan ağaçları üstüne al ama Celebras\'ı da bırakma.','Pick up the treants, but do not lose Celebras.','Die Treants übernehmen, ohne Celebras zu verlieren.'],
   ['Entangling Roots\'a yakalanan arkadaşını dispel et.','Free allies caught in Entangling Roots.','Verbündete aus Entangling Roots befreien.'],
   ['Ağaçlara dönme; Celebras\'ta kal ve Wrath\'ı kes.','Ignore the treants; stay on Celebras and interrupt Wrath.','Treants ignorieren; bei Celebras bleiben und Wrath unterbrechen.'],null),
  boss('Landslide',
   ['Knock Away\'e karşı arkanda kaya olsun.','Have rock at your back for Knock Away.','Für Knock Away Fels im Rücken haben.'],
   ['Küçük parçalar çıkınca tank sersemleyebilir; öncesinde canını doldur.','The tank may be stunned as shardlings appear, so fill them up beforehand.','Beim Erscheinen der Splitter kann der Tank betäubt sein; vorher auffüllen.'],
   ['Parçaları kovalama, Landslide ölünce onlar da yok olur.','Do not chase the shardlings; they vanish when Landslide dies.','Splitter nicht jagen; sie verschwinden mit Landslides Tod.'],null),
  boss('Tinkerer Gizlock',
   ['Goblin Dragon Gun yalnızca sana gelsin: onu gruptan çevir ve dönme.','Only you should face the Goblin Dragon Gun: turn him away and keep him still.','Nur ihr steht vor der Goblin Dragon Gun: wegdrehen und still halten.'],null,
   ['Tank dışında herkes arkasında toplansın.','Everyone but the tank gathers behind him.','Alle außer dem Tank sammeln sich hinter ihm.'],
   ['Flash Bomb pet\'ini kaçırır; yanına geri çağır.','Flash Bomb scares your pet away; call it back.','Flash Bomb verscheucht euer Tier; zurückrufen.']),
  boss('Rotgrip',
   ['Sudan kıyıya çek. Fatal Bite için savunmanı sakla.','Pull it out of the water. Save a defensive for Fatal Bite.','Aus dem Wasser ans Ufer ziehen. Defensive für Fatal Bite aufheben.'],
   ['Bu kanatta tank\'a en çok vuran budur; başından itibaren büyük heal\'lerle git.','It hits the tank harder than anything else here, so use big heals from the start.','Trifft den Tank hier am härtesten; von Anfang an große Heilungen nutzen.'],
   ['Fatal Bite onu iyileştirir; hasarı hiç kesme.','Fatal Bite heals it, so never let your damage drop.','Fatal Bite heilt es, also den Schaden nie abreißen lassen.'],null),
  boss('Princess Theradras',
   ['Arka duvarda tut. Repulsive Gaze seni dondurur; Berserker Rage veya Fear Ward buna saklanır.','Hold her at the back wall. Repulsive Gaze paralyses you; Berserker Rage or Fear Ward is for that.','An der Rückwand halten. Repulsive Gaze lähmt euch; Berserker Rage oder Fear Ward dafür aufheben.'],
   ['Dust Field\'dan en az 20 yard uzakta dur. Boulder gelen oyuncuyu hemen doldur.','Stay 20 yards or more from Dust Field. Heal anyone hit by Boulder straight away.','Mindestens 20 Meter Abstand zu Dust Field. Von Boulder Getroffene sofort heilen.'],
   ['Dust Field başlayınca çık, bitince gir.','Step out when Dust Field begins and return when it ends.','Bei Dust Field hinausgehen und danach zurückkehren.'],
   ['Fear için yol üstündeki bütün gruplar temizlenmiş olmalı; Shaman Tremor Totem koysun.','Every pack on the way must be dead because of her fear; Shamans drop Tremor Totem.','Wegen der Furcht müssen alle Gruppen auf dem Weg tot sein; Schamanen stellen Tremor Totem.'])
 ]
};
