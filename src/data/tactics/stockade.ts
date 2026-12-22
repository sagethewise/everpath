import {boss,type DungeonTactics} from './types.ts';
export const stockade:DungeonTactics={
 slug:'stockade',
 wings:[{wing:'The Stockade',slug:'stockade',
  pull:['Hücreleri birer birer aç ve grubu temiz koridora çek. Mahkûmlar canı azalınca kaçar; kaçanı yavaşlat.','Take one cell at a time and pull into the cleared hallway. Prisoners run when hurt; slow the runner.','Eine Zelle nach der anderen und in den geräumten Gang ziehen. Verletzte Gefangene fliehen; Fliehende verlangsamen.'],
  trash:[
   {name:'Defias Insurgent',kind:'melee',tip:['Battle Shout ile herkesi güçlendirir. Önce onu öldür ya da kontrol altına al.','Strengthens everyone with Battle Shout. Kill or control it first.','Stärkt alle mit Battle Shout. Zuerst töten oder kontrollieren.']},
   {name:'Defias Convict',kind:'melee',tip:['Backhand tank\'ı 2 saniye sersemletir; o an yeni hücre açma.','Backhand stuns the tank for 2 seconds; open no new cell then.','Backhand betäubt den Tank 2 Sekunden; dann keine neue Zelle öffnen.']},
   {name:'Defias Captive',kind:'melee',tip:['Infected Wound tank\'ın aldığı hasarı artırır; hastalığı kaldır.','Infected Wound raises the damage the tank takes; cure the disease.','Infected Wound erhöht den Schaden am Tank; Krankheit heilen.']},
   {name:'Defias Inmate',kind:'melee',tip:['Rend ile kanatır. En son; hücreler arasında tank\'ı doldur.','Bleeds the tank with Rend. Last; refill the tank between cells.','Lässt mit Rend bluten. Zuletzt; zwischen Zellen den Tank heilen.']}
  ]}],
 bosses:[
  boss('Targorr the Dread',
   ['Enrage olunca hızlanır; savunmanı ona sakla.','He speeds up when enraged, so save a defensive.','Bei Enrage wird er schneller; Defensive aufheben.'],
   ['Thrash ve Enrage birleşince can bir anda düşer; hızlı heal\'in hazır olsun.','Thrash with Enrage drops health in an instant; have a fast heal ready.','Thrash mit Enrage senkt das Leben schlagartig; schnelle Heilung bereithalten.'],
   null,
   null),
  boss('Dextren Ward',
   ['Temiz koridora geri çek; Intimidating Shout sizi hücrelere koşturur.','Pull him to the cleared hall; Intimidating Shout sends you into the cells.','In den geräumten Gang ziehen; Intimidating Shout treibt euch in die Zellen.'],
   ['Bağırışın menzili 8 yard; ondan uzakta dur.','His shout reaches 8 yards; stand further away.','Sein Ruf reicht 8 Meter; weiter weg stehen.'],
   null,
   null),
  boss('Kam Deepfury',
   null,
   ['Shield Slam sersemletince tank\'ı boş bırakma.','Keep healing the tank through the Shield Slam stun.','Den Tank während der Betäubung durch Shield Slam weiterheilen.'],
   ['Kalkanıyla önünü kapatır, arkasından vur.','He blocks with his shield, so attack from behind.','Er blockt mit dem Schild; von hinten angreifen.'],
   null),
  boss('Hamhock',
   ['Bazil\'den uzakta dövüş; ikisi birden çok ağır gelir.','Fight him away from Bazil; both together are too much.','Fern von Bazil kämpfen; beide zusammen sind zu viel.'],
   null,
   ['Chain Lightning\'i kes. Bloodlust alan mahkûmu durdur.','Interrupt Chain Lightning and stop any prisoner with Bloodlust.','Chain Lightning unterbrechen und Gefangene mit Bloodlust aufhalten.'],
   null),
  boss('Bazil Thredd',
   ['Smoke Bomb\'dan çıkınca aggro\'yu yeniden al.','Take threat back after Smoke Bomb wears off.','Nach Smoke Bomb die Bedrohung zurückholen.'],
   ['Smoke Bomb 4 saniye sersemletir; yanına yaklaşma.','Smoke Bomb stuns for 4 seconds; do not go near him.','Smoke Bomb betäubt 4 Sekunden; nicht in seine Nähe gehen.'],
   null,
   null)
 ]
};
