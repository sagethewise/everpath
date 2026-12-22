import {boss,type DungeonTactics} from './types.ts';
export const excavationWetlands:DungeonTactics={
 slug:'excavation-wetlands',
 wings:[{wing:'Excavation Site: Wetlands',slug:'excavation-wetlands',
  pull:['Otların arasında gizlenen raptorlar vardır. Yavaş ilerle ve kıyıda, temiz zeminde dövüş.','Raptors hide in the grass. Move slowly and fight on cleared ground by the shore.','Im Gras verstecken sich Raptoren. Langsam vorgehen und auf geräumtem Boden am Ufer kämpfen.'],
  trash:[
   {name:'Dragonmaw Thaumaturgist',kind:'caster',tip:['İlk hedef. Fire Elemental çağırır ve Immolate atar.','First target. Summons a Fire Elemental and casts Immolate.','Erstes Ziel. Beschwört ein Feuerelementar und wirkt Immolate.']},
   {name:'Dragonmaw Saboteur',kind:'melee',tip:['Bomb bir alana Fire hasarı verir; toplu durmayın.','Bomb deals Fire damage in an area; do not bunch up.','Bomb verursacht Feuerschaden in einem Bereich; nicht eng stehen.']},
   {name:'Dragonmaw Warder',kind:'melee',tip:['Mortal Strike tank\'a giden heal\'i azaltır. O sürerken yeni grup çekme.','Mortal Strike weakens heals on the tank. Pull nothing new while it lasts.','Mortal Strike schwächt Heilung am Tank. Solange nichts Neues ziehen.']},
   {name:'Highland Lurker',kind:'melee',tip:['Zehri yavaşlatır ve hasarınızı düşürür; kaldırın.','Its venom slows you and lowers your damage; cure it.','Sein Gift verlangsamt und senkt euren Schaden; heilen.']}
  ]}],
 bosses:[
  boss('Saltspine',
   ['Göl kıyısındaki temiz zemine çek. Dust Storm\'da daha çok ıskalarsın, aggro\'yu önceden kur.','Pull it to clear ground by the lake. You miss more in Dust Storm, so build threat early.','Auf geräumten Boden am See ziehen. Im Dust Storm verfehlt ihr öfter, also früh Bedrohung aufbauen.'],
   null,
   null,
   ['Dust Storm 10 yard\'a ulaşır; dışından vur.','Dust Storm reaches 10 yards; attack from outside it.','Dust Storm reicht 10 Meter; von außerhalb angreifen.']),
  boss('Shadetooth',
   ['Otları önceden temizle. %30\'da Enrage olur; savunmanı ona sakla.','Clear the grass beforehand. It enrages at 30%, so save a defensive.','Vorher das Gras räumen. Bei 30 % Enrage; Defensive aufheben.'],
   ['Terrifying Roar\'dan önce tank\'ı doldur; Fear Ward varsa ona ver.','Fill the tank before Terrifying Roar and give them Fear Ward if you have it.','Den Tank vor Terrifying Roar auffüllen und ihm Fear Ward geben.'],
   ['Yanındaki iki Thicket Hunter önce ölmeli.','The two Thicket Hunters beside it die first.','Die zwei Thicket Hunters daneben sterben zuerst.'],
   null),
  boss('Highland Horror',
   null,
   ['Entangling Roots\'tan önce tank\'ı kurtar.','Free the tank from Entangling Roots first.','Zuerst den Tank aus Entangling Roots befreien.'],
   null,
   ['Wild Regeneration\'ı üstünden dispel et.','Dispel Wild Regeneration from it.','Wild Regeneration von ihm bannen.']),
  boss('Relic Guardian',
   ['Yüzünü gruptan çevir ve duvara yaslan. Knock Away\'den sonra hemen dön.','Face it away with a wall behind you, and return at once after Knock Away.','Wegdrehen, Wand im Rücken und nach Knock Away sofort zurück.'],
   ['War Stomp\'un erişemediği uzaklıkta kal.','Keep a distance War Stomp cannot cover.','Einen Abstand halten, den War Stomp nicht erreicht.'],
   ['Knock Away\'den sonra tank dönene kadar vurmayı yavaşlat.','Slow down after Knock Away until the tank is back.','Nach Knock Away drosseln, bis der Tank zurück ist.'],
   null)
 ]
};
