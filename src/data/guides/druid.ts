import {casterCaveat,level60,step,type RotationGuide,type StatGuide} from './types.ts';
export const druidStats:Record<string,StatGuide>={
 'druid:balance':{
  summary:['Önce Hit hedefini tamamla, sonra her parçada Spell Power\'a bak. Crit\'i eşit parçalar arasında seçim yaparken kullan.','Reach the Hit target first, then look for Spell Power on every piece. Use Crit to decide between equal pieces.','Zuerst das Trefferziel erreichen, dann auf jedem Teil Zaubermacht suchen. Krit entscheidet zwischen gleichwertigen Teilen.'],
  ranks:[
   {stat:['Hit','Hit','Trefferwertung'],target:['Raid boss\'larında %17','17% on raid bosses','17 % bei Raidbossen'],why:['Iskalanan büyü hem hasarı hem harcanan süreyi çöpe atar. Nature\'s Reach %4 verir, eşyadan %13 kalır. Kendi seviyendeki düşmana %4 yeter.','A missed spell wastes damage and time. Nature\'s Reach gives 4%, leaving 13% for gear. Enemies of your own level need only 4%.','Ein verfehlter Zauber kostet Schaden und Zeit. Nature\'s Reach gibt 4 %, bleiben 13 % für Ausrüstung. Gegner eurer Stufe brauchen nur 4 %.']},
   {stat:['Spell Power','Spell Power','Zaubermacht'],why:['Tüm büyülerini güçlendirir. En çok Starfire yararlanır, Wrath daha az.','Strengthens every spell. Starfire gains the most, Wrath less.','Stärkt alle Zauber. Starfire profitiert am meisten, Wrath weniger.']},
   {stat:['Crit','Crit','Krit'],why:['Crit yapan büyü %50 fazla vurur, Vengeance ile daha da fazla. Hit tamamsa Spell Power ile yarışır.','Critical spells hit 50% harder, more with Vengeance. Once Hit is done it rivals Spell Power.','Kritische Zauber treffen 50 % härter, mit Vengeance noch mehr. Ist Treffer erledigt, konkurriert Krit mit Zaubermacht.']},
   {stat:['Intellect','Intellect','Intelligenz'],why:['1 Intellect 15 mana verir; 60 Intellect %1 Crit ekler. Uzun savaşta mananı uzatır.','1 Intellect gives 15 mana; 60 Intellect add 1% Crit. It stretches your mana in long fights.','1 Intelligenz gibt 15 Mana; 60 Intelligenz geben 1 % Krit. Verlängert euer Mana in langen Kämpfen.']},
   {stat:['MP5 ve Spirit','MP5 and Spirit','MP5 und Willenskraft'],why:['Mana bitiyorsa değerlidir. Savaş bitmeden manan kalıyorsa Spell Power al.','Valuable if you run dry. If you end fights with mana left, take Spell Power.','Wertvoll, wenn euch das Mana ausgeht. Bleibt Mana übrig, lieber Zaubermacht.']}
  ],
  slots:[
   {slot:['Silah','Weapon','Waffe'],want:['Spell Power, sonra Crit','Spell Power, then Crit','Zaubermacht, dann Krit'],why:['Silahın DPS\'i büyüne etki etmez. Staff ile tek elli silah ve off-hand\'i toplam Spell Power üzerinden karşılaştır.','Weapon DPS does not affect spells. Compare a staff with a one-hander plus off-hand by total Spell Power.','Waffen-DPS wirkt nicht auf Zauber. Stab und Einhandwaffe mit Nebenhand nach gesamter Zaubermacht vergleichen.']},
   {slot:['Göğüs, baş, bacak','Chest, head, legs','Brust, Kopf, Beine'],want:['Spell Power + Crit','Spell Power + Crit','Zaubermacht + Krit'],why:['Deri caster eşyasında Crit en sık bu üç parçada; göğüslerin yarısından fazlasında var.','On caster leather Crit is most common here; over half of the chests have it.','Bei Zauberleder ist Krit hier am häufigsten; über die Hälfte der Brustteile hat ihn.']},
   {slot:['Omuz','Shoulders','Schultern'],want:['Spell Power, varsa Hit','Spell Power, Hit if present','Zaubermacht, möglichst Treffer'],why:['Hit deri caster eşyasında azdır: yaklaşık dokuz omuzluktan birinde. Çıkarsa değerlendir.','Hit is scarce on caster leather: about one shoulder in nine. Consider it when it appears.','Treffer ist auf Zauberleder selten: etwa jedes neunte Schulterteil. Beachten, wenn er auftaucht.']},
   {slot:['Eldiven, bot, bileklik, kemer','Gloves, boots, bracers, belt','Handschuhe, Stiefel, Armschienen, Gürtel'],want:['En yüksek Spell Power','Highest Spell Power','Höchste Zaubermacht'],why:['Crit ve Hit burada nadir. Deride iyi parça yoksa kumaş da giyebilirsin.','Crit and Hit are rare here. If no good leather drops, cloth works too.','Krit und Treffer sind hier selten. Gibt es kein gutes Leder, geht auch Stoff.']},
   {slot:['Pelerin ve kolye','Cloak and necklace','Umhang und Halskette'],want:['Spell Power + Intellect','Spell Power + Intellect','Zaubermacht + Intelligenz'],why:['Hit neredeyse hiç çıkmaz, onu burada arama.','Hit almost never appears, so do not look for it here.','Treffer kommt fast nie vor, sucht ihn nicht hier.']},
   {slot:['Yüzük','Rings','Ringe'],want:['Hit, sonra Spell Power','Hit, then Spell Power','Treffer, dann Zaubermacht'],why:['Hit eksiğini kapatmanın en iyi yolu: yaklaşık yedi yüzükten birinde var ve iki yuvan var.','The best way to close a Hit gap: about one ring in seven has it, and you wear two.','Der beste Weg bei fehlendem Treffer: etwa jeder siebte Ring hat ihn, und ihr tragt zwei.']},
   {slot:['Trinket','Trinkets','Schmuckstücke'],want:['Spell Power','Spell Power','Zaubermacht'],why:['Kullanım etkisi varsa, savaş başında Starfire\'larına denk getir.','If it has an on-use effect, line it up with your Starfires.','Einen Benutzen-Effekt mit euren Starfires abstimmen.']}
  ],caveat:casterCaveat
 },
 'druid:restoration':{
  summary:['Healing Power büyülerini güçlendirir, Intellect ve Spirit savaşı bitirmeni sağlar. Manan bitiyorsa mana stat\'larına kay.','Healing Power strengthens your heals; Intellect and Spirit let you finish the fight. If you run dry, move towards mana stats.','Heilkraft stärkt eure Zauber, Intelligenz und Willenskraft tragen euch durch den Kampf. Geht das Mana aus, mehr Manawerte.'],
  ranks:[
   {stat:['Healing Power','Healing Power','Heilkraft'],why:['Her iyileştirmeyi büyütür, böylece aynı can için daha az büyü atarsın. Üçte biri Spell Power olarak da sayılır.','Makes every heal bigger, so you cast fewer. A third of it also counts as Spell Power.','Vergrößert jede Heilung, ihr zaubert also weniger. Ein Drittel zählt auch als Zaubermacht.']},
   {stat:['Intellect','Intellect','Intelligenz'],why:['1 Intellect 15 mana verir. 60 Intellect %1 Crit ekler.','1 Intellect gives 15 mana. 60 Intellect add 1% Crit.','1 Intelligenz gibt 15 Mana. 60 Intelligenz geben 1 % Krit.']},
   {stat:['Spirit','Spirit','Willenskraft'],why:['Büyü atmadığın sürede mana kazandırır; Reflection ile yarısı büyü atarken de işler.','Restores mana while you are not casting; with Reflection half of it works while casting too.','Stellt Mana her, wenn ihr nicht zaubert; mit Reflection wirkt die Hälfte auch beim Zaubern.']},
   {stat:['MP5','MP5','MP5'],why:['Büyü atsan da atmasan da aynı işler. Aralıksız iyileştirdiğin savaşlarda Spirit\'ten iyidir.','Works the same whether you cast or not. Better than Spirit in fights without a pause.','Wirkt immer gleich. Besser als Willenskraft in Kämpfen ohne Pause.']},
   {stat:['Crit','Crit','Krit'],why:['Crit yapan iyileştirme %50 güçlüdür ama ne zaman geleceği belli olmaz. En sona bırak.','A critical heal is 50% stronger, but you cannot plan for it. Leave it for last.','Eine kritische Heilung ist 50 % stärker, aber nicht planbar. Zuletzt beachten.']}
  ],
  slots:[
   {slot:['Silah','Weapon','Waffe'],want:['Healing Power, sonra MP5','Healing Power, then MP5','Heilkraft, dann MP5'],why:['Tek elli silah ve off-hand\'in toplamını staff ile karşılaştır.','Compare a one-hander plus off-hand with a staff by their total.','Einhandwaffe plus Nebenhand mit einem Stab nach der Summe vergleichen.']},
   {slot:['Baş, göğüs, bacak','Head, chest, legs','Kopf, Brust, Beine'],want:['Healing Power + Spirit','Healing Power + Spirit','Heilkraft + Willenskraft'],why:['Spirit bu parçaların yarısından fazlasında var. En çok stat da burada, ilk bunları yenile.','More than half of these pieces carry Spirit. They also have the most stats, so upgrade them first.','Über die Hälfte dieser Teile hat Willenskraft. Sie tragen auch die meisten Werte, also zuerst aufwerten.']},
   {slot:['Omuz ve bot','Shoulders and boots','Schultern und Stiefel'],want:['Healing Power + Intellect','Healing Power + Intellect','Heilkraft + Intelligenz'],why:['Intellect neredeyse hepsinde var; aralarında Healing Power ile seç.','Nearly all have Intellect, so choose by Healing Power.','Fast alle haben Intelligenz, also nach Heilkraft auswählen.']},
   {slot:['Eldiven, bileklik, kemer','Gloves, bracers, belt','Handschuhe, Armschienen, Gürtel'],want:['En yüksek Healing Power','Highest Healing Power','Höchste Heilkraft'],why:['Deride Healing Power en sık burada: yaklaşık her beş parçadan ikisinde.','On leather Healing Power is most common here: about two pieces in five.','Auf Leder ist Heilkraft hier am häufigsten: etwa zwei von fünf Teilen.']},
   {slot:['Pelerin','Cloak','Umhang'],want:['Healing Power + Spirit','Healing Power + Spirit','Heilkraft + Willenskraft'],why:['Pelerinlerin yarısında Spirit var, MP5 ise az.','Half of the cloaks have Spirit; MP5 is uncommon.','Die Hälfte der Umhänge hat Willenskraft; MP5 ist selten.']},
   {slot:['Yüzük ve kolye','Rings and necklace','Ringe und Halskette'],want:['MP5 + Healing Power','MP5 + Healing Power','MP5 + Heilkraft'],why:['MP5 bulmanın en kolay yolu: yaklaşık her dört parçadan birinde.','The easiest place to find MP5: about one piece in four.','Der leichteste Platz für MP5: etwa jedes vierte Teil.']},
   {slot:['Trinket','Trinkets','Schmuckstücke'],want:['MP5 veya Healing Power','MP5 or Healing Power','MP5 oder Heilkraft'],why:['Uzun boss\'larda mana veren bir trinket çoğu zaman daha çok iş görür.','On long bosses a trinket that restores mana usually does more.','Bei langen Bossen bringt ein Manaschmuckstück meist mehr.']}
  ],
  caveat:['Bu bir öneri. Healer stat\'ları, savaşların uzunluğuna ve grubunun aldığı hasara göre değişir.','This is a recommendation. Healer stats depend on how long your fights last and how much damage your group takes.','Dies ist eine Empfehlung. Heilerwerte hängen von Kampfdauer und erlittenem Schaden ab.']
 }
};
export const druidRotations:Record<string,RotationGuide>={
 'druid:balance':{
  summary:['Moonfire ve Insect Swarm hedefin üstünde kalsın. Arada bir Wrath, iki Starfire döngüsünü sürdür.','Keep Moonfire and Insect Swarm on the target. In between, repeat one Wrath and two Starfires.','Moonfire und Insect Swarm auf dem Ziel halten. Dazwischen ein Wrath und zwei Starfires wiederholen.'],
  lists:[
   {title:['Savaşa giriş','Opening','Einstieg'],steps:[
    step('Wrath',['Pull\'dan 2-3 saniye önce başlat ki tank vururken yerine ulaşsın.','Start it 2-3 seconds before the pull so it lands with the tank\'s first hit.','2-3 Sekunden vor dem Pull beginnen, damit er mit dem ersten Treffer des Tanks ankommt.'])]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[
    step('Moonfire',['Hedefte yoksa at, bitmeden yenileme.','Cast if it is missing; do not refresh it early.','Wirken, wenn es fehlt; nicht zu früh erneuern.']),
    step('Insect Swarm',['Hedefte yoksa at. Düşmanın vuruş şansını da azaltır.','Cast if it is missing. It also lowers the enemy\'s chance to hit.','Wirken, wenn es fehlt. Senkt auch die Trefferchance des Gegners.']),
    step('Starfire',['Eclipse yükün varken. Her Wrath iki yük verir ve Starfire\'ı hızlandırır.','While you have an Eclipse charge. Each Wrath grants two and speeds up Starfire.','Solange ihr eine Eclipse-Aufladung habt. Jeder Wrath gibt zwei und beschleunigt Starfire.']),
    step('Wrath',['Eclipse yükün bitince. En çok dört yük birikir; doluyken atma.','When you are out of Eclipse charges. You can hold four, so do not cast it at full.','Wenn die Eclipse-Aufladungen verbraucht sind. Maximal vier, also nicht bei voller Zahl wirken.'])]},
   {title:['Birden çok hedef','Several targets','Mehrere Ziele'],steps:[
    {title:['2-3 düşman','2-3 enemies','2-3 Gegner'],when:['Moonfire ve Insect Swarm\'ı hepsine dağıt, ilk ölecek hedefte tek hedef sırasını sürdür.','Put Moonfire and Insect Swarm on all of them and keep the single-target order on the first to die.','Moonfire und Insect Swarm auf alle verteilen und beim ersten Ziel die Einzelziel-Reihenfolge fortsetzen.']},
    step('Hurricane',['4 ve daha çok düşmanda. Tank aggro\'yu kurmadan başlatma.','Against 4 or more. Do not start before the tank has threat.','Ab 4 Gegnern. Nicht beginnen, bevor der Tank Bedrohung hat.'])]}
  ],
  tips:[['Manan bitiyorsa Starfire\'ı yalnızca Omen of Clarity çıkınca at, kalan sürede Wrath\'a devam et.','If you run low on mana, cast Starfire only on Omen of Clarity and use Wrath the rest of the time.','Bei wenig Mana Starfire nur bei Omen of Clarity wirken und sonst Wrath nutzen.']],
  caveat:level60
 },
 'druid:restoration':{
  summary:['Hasar gelmeden Rejuvenation\'ı koy, hasar gelince Regrowth ile toparla. Healer\'da sabit bir sıra yoktur; duruma göre seç.','Place Rejuvenation before the damage and recover with Regrowth after it. Healing has no fixed order; choose by situation.','Rejuvenation vor dem Schaden setzen und danach mit Regrowth auffangen. Heilen hat keine feste Reihenfolge; nach Lage entscheiden.'],
  lists:[
   {title:['Tank','Tank','Tank'],steps:[
    step('Rejuvenation',['Savaş boyunca üstünde kalsın.','Keep it on the tank for the whole fight.','Während des ganzen Kampfes auf dem Tank halten.']),
    step('Regrowth',['Etkisini koru; tank hızlı can kaybediyorsa yeniden at.','Keep its effect up and cast again when the tank drops quickly.','Effekt aufrechterhalten und erneut wirken, wenn der Tank schnell Leben verliert.']),
    step('Swiftmend',['Tank tehlikedeyse. Üstünde Rejuvenation veya Regrowth olmalı; anında iyileştirir, 15 saniyede bir hazır.','When the tank is in danger. Needs your Rejuvenation or Regrowth on the target; instant, ready every 15 seconds.','Wenn der Tank in Gefahr ist. Braucht euer Rejuvenation oder Regrowth auf dem Ziel; sofort, alle 15 Sekunden.'])]},
   {title:['Grup','Group','Gruppe'],steps:[
    step('Rejuvenation',['Birazdan hasar alacak oyunculara önceden koy.','Put it on players who are about to take damage.','Vorab auf Spieler legen, die gleich Schaden nehmen.']),
    step('Wild Growth',['Grubun çoğu hasar aldıysa. Pahalıdır, Omen of Clarity çıkınca at.','When most of the group is hurt. It is expensive, so use Omen of Clarity for it.','Wenn die meisten verletzt sind. Teuer, daher bei Omen of Clarity wirken.']),
    step('Tranquility',['Herkes düşüyorsa. Durup kanalize etmen gerekir, güvenli bir yer seç.','When everyone is falling. You must stand still and channel, so pick a safe spot.','Wenn alle fallen. Ihr müsst stehen und kanalisieren, also einen sicheren Platz wählen.'])]},
   {title:['Acil durum','Emergency','Notfall'],steps:[
    step('Nature\'s Swiftness',['Ardından gelen Healing Touch\'ı anında yapar. 3 dakikada bir.','Makes the next Healing Touch instant. Ready every 3 minutes.','Macht das nächste Healing Touch sofort. Alle 3 Minuten.']),
    step('Rebirth',['Savaş sırasında ölen bir oyuncuyu kaldırır. Önce tank veya healer.','Brings a dead player back in combat. Tank or healer first.','Belebt einen Spieler im Kampf wieder. Zuerst Tank oder Heiler.'])]},
   {title:['Mana','Mana','Mana'],steps:[
    step('Innervate',['Manan yarıya inince kullan; tamamen bitmesini bekleme.','Use it at about half mana; do not wait until you are empty.','Etwa bei halbem Mana nutzen; nicht warten, bis es leer ist.']),
    {title:['Düşük rank kullan','Use lower ranks','Niedrigere Ränge nutzen'],when:['Hafif hasarda düşük rank Regrowth veya Rejuvenation at; fazla iyileştirme boşa giden manadır.','For light damage cast a lower rank of Regrowth or Rejuvenation; overhealing is wasted mana.','Bei leichtem Schaden niedrigere Ränge von Regrowth oder Rejuvenation wirken; Überheilung ist verschwendetes Mana.']}]}
  ],
  tips:[['Healing Touch yavaş ve pahalıdır; onu Nature\'s Swiftness ile acil duruma sakla.','Healing Touch is slow and expensive; keep it for emergencies with Nature\'s Swiftness.','Healing Touch ist langsam und teuer; für Notfälle mit Nature\'s Swiftness aufheben.']],
  caveat:level60
 }
};
