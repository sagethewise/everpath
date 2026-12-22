import {casterCaveat,level60,same,step,type LocalText,type RotationGuide,type SlotAdvice,type StatGuide,type StatRank} from './types.ts';
const hit:StatRank={stat:['Hit','Hit','Trefferwertung'],target:['Raid boss\'larında %17','17% on raid bosses','17 % bei Raidbossen'],why:['Iskalanan büyü manayı ve süreyi çöpe atar. Kendi seviyende %4, iki seviye üstünde %6 yeter; dungeon için hedefin düşük.','A missed spell wastes mana and time. 4% is enough at your own level and 6% against enemies two levels higher, so dungeons need little.','Ein verfehlter Zauber kostet Mana und Zeit. Auf eurer Stufe reichen 4 %, zwei Stufen höher 6 %; Dungeons brauchen also wenig.']};
const hands:SlotAdvice={slot:['Eldiven, bot, omuz','Gloves, boots, shoulders','Handschuhe, Stiefel, Schultern'],want:['Spell Power, Hit eksikse Hit','Spell Power, or Hit if you lack it','Zaubermacht, bei Bedarf Treffer'],why:['Kumaşta Hit en sık botta: yaklaşık her yedi parçadan birinde. Omuz ve göğüste biraz daha az.','On cloth Hit is most common on boots: about one piece in seven. Shoulders and chests follow.','Auf Stoff ist Treffer bei Stiefeln am häufigsten: etwa jedes siebte Teil. Schultern und Brust folgen.']};
const small:SlotAdvice={slot:['Bileklik ve kemer','Bracers and belt','Armschienen und Gürtel'],want:['Spell Power + Intellect','Spell Power + Intellect','Zaubermacht + Intelligenz'],why:['Hit ve Crit burada nadir. Düz Spell Power çoğu zaman kazanır.','Hit and Crit are rare here. Plain Spell Power usually wins.','Treffer und Krit sind hier selten. Reine Zaubermacht gewinnt meist.']};
const rings:SlotAdvice={slot:['Yüzük','Rings','Ringe'],want:['Hit, sonra Spell Power','Hit, then Spell Power','Treffer, dann Zaubermacht'],why:['İki yuvan var ve yaklaşık yedi yüzükten birinde Hit bulunur. Hit tamamsa Crit\'e bak.','You wear two, and about one ring in seven has Hit. Once Hit is done, look for Crit.','Ihr tragt zwei, und etwa jeder siebte Ring hat Treffer. Danach zählt Krit.']};
const slots=(weapon:SlotAdvice,big:SlotAdvice,cloak:SlotAdvice,trinket:SlotAdvice)=>[weapon,big,hands,small,cloak,rings,trinket];
const bigSlot:LocalText=['Baş, göğüs, bacak','Head, chest, legs','Kopf, Brust, Beine'],weaponSlot:LocalText=['Silah ve wand','Weapon and wand','Waffe und Zauberstab'],cloakSlot:LocalText=['Pelerin ve kolye','Cloak and necklace','Umhang und Halskette'],trinketSlot:LocalText=['Trinket','Trinkets','Schmuckstücke'];
export const mageStats:Record<string,StatGuide>={
 'mage:arcane':{
  summary:['Hit hedefini tamamla, sonra Spell Power ve Crit topla. Intellect bu spec\'te hasara da dönüşür, onu küçümseme.','Reach the Hit target, then stack Spell Power and Crit. For this spec Intellect also turns into damage, so do not overlook it.','Trefferziel erreichen, dann Zaubermacht und Krit sammeln. Intelligenz wird hier auch zu Schaden, also nicht unterschätzen.'],
  ranks:[hit,
   {stat:['Spell Power','Spell Power','Zaubermacht'],why:['Her büyüne doğrudan hasar ekler. Hit\'ten sonra ilk aradığın stat bu olsun.','Adds damage to every spell. After Hit this is the first stat to look for.','Erhöht den Schaden jedes Zaubers. Nach Treffer der erste Wert.']},
   {stat:['Crit','Crit','Krit'],why:['Spell Power\'a çok yakın değerde. Crit yapan Fire Blast, Pyroblast\'ını da hızlandırır.','Worth nearly as much as Spell Power. A critical Fire Blast also speeds up your Pyroblast.','Fast so viel wert wie Zaubermacht. Ein kritischer Fire Blast beschleunigt auch euren Pyroblast.']},
   {stat:['Intellect','Intellect','Intelligenz'],why:['Her Arcane Blast yığını Intellect\'inin %12\'sini büyü hasarına çevirir; dört yığında %48. Ayrıca 1 Intellect 15 mana verir.','Each Arcane Blast stack turns 12% of your Intellect into spell damage, 48% at four stacks. Each point also gives 15 mana.','Jeder Stapel Arcane Blast wandelt 12 % eurer Intelligenz in Zauberschaden um, 48 % bei vier. Jeder Punkt gibt zudem 15 Mana.']},
   {stat:['Spirit','Spirit','Willenskraft'],why:['Arcane Meditation ve Mage Armor ile büyü atarken de mana kazandırır. MP5 yerine bunu seç.','With Arcane Meditation and Mage Armor it restores mana even while casting. Choose it over MP5.','Mit Arcane Meditation und Mage Armor stellt sie auch beim Zaubern Mana her. Besser als MP5.']}],
  slots:slots(
   {slot:weaponSlot,want:['Spell Power + Intellect','Spell Power + Intellect','Zaubermacht + Intelligenz'],why:['Silahın DPS\'i büyüne etki etmez. Wand hasarı ise manan bittiğinde işe yarar.','Weapon DPS does not affect spells. Wand damage helps when you are out of mana.','Waffen-DPS wirkt nicht auf Zauber. Zauberstabschaden hilft, wenn das Mana leer ist.']},
   {slot:bigSlot,want:['Spell Power + Crit, bol Intellect','Spell Power + Crit, plenty of Intellect','Zaubermacht + Krit, viel Intelligenz'],why:['En yüksek statlar burada. Crit, kumaş başlıkların üçte birinden fazlasında var.','These carry the most stats. Over a third of cloth helmets have Crit.','Hier sind die meisten Werte. Über ein Drittel der Stoffhelme hat Krit.']},
   {slot:cloakSlot,want:['Spell Power + Intellect','Spell Power + Intellect','Zaubermacht + Intelligenz'],why:['Crit ve Hit az çıkar; iki eşit parçada Intellect\'i yüksek olanı al.','Crit and Hit are uncommon; between equals take the one with more Intellect.','Krit und Treffer sind selten; bei Gleichstand das Teil mit mehr Intelligenz nehmen.']},
   {slot:trinketSlot,want:['Kullanınca Spell Power veren','On-use Spell Power','Zaubermacht zum Benutzen'],why:['Arcane Power ile aynı anda kullan.','Use it together with Arcane Power.','Zusammen mit Arcane Power benutzen.']}),
  caveat:casterCaveat},
 'mage:fire':{
  summary:['Hit hedefini tamamla, sonra Spell Power. Crit bu spec\'i asıl çalıştıran stat: hem Ignite hem hızlı Pyroblast ondan gelir.','Reach the Hit target, then Spell Power. Crit is what makes this spec work: it feeds both Ignite and fast Pyroblasts.','Trefferziel erreichen, dann Zaubermacht. Krit treibt diese Spezialisierung an: Ignite und schnelle Pyroblasts kommen daher.'],
  ranks:[hit,
   {stat:['Spell Power','Spell Power','Zaubermacht'],why:['Fire Damage yazan eşya da aynı işi görür, ama Arcane büyülerine etki etmez.','Fire Damage on gear does the same job, but not for your Arcane spells.','Feuerschaden auf Ausrüstung wirkt gleich, aber nicht für Arkanzauber.']},
   {stat:['Crit','Crit','Krit'],why:['Crit yapan Fire büyüsü Ignite bırakır ve Heating Up yığar; üç yığın Pyroblast\'ı çok hızlandırır.','A Fire crit leaves Ignite and stacks Heating Up; three stacks make Pyroblast much faster.','Ein Feuer-Krit hinterlässt Ignite und stapelt Heating Up; drei Stapel machen Pyroblast viel schneller.']},
   {stat:['Intellect','Intellect','Intelligenz'],why:['1 Intellect 15 mana, 54 Intellect %1 Crit.','1 Intellect is 15 mana, 54 Intellect is 1% Crit.','1 Intelligenz sind 15 Mana, 54 Intelligenz 1 % Krit.']},
   {stat:['Spirit ve MP5','Spirit and MP5','Willenskraft und MP5'],why:['Yalnızca manan savaş bitmeden tükeniyorsa.','Only if you run dry before the fight ends.','Nur wenn euch vor Kampfende das Mana ausgeht.']}],
  slots:slots(
   {slot:weaponSlot,want:['Spell Power veya Fire Damage, sonra Crit','Spell Power or Fire Damage, then Crit','Zaubermacht oder Feuerschaden, dann Krit'],why:['Staff\'ı, tek elli silah ve off-hand\'in toplamıyla karşılaştır.','Compare a staff with the total of a one-hander plus off-hand.','Stab mit der Summe aus Einhandwaffe und Nebenhand vergleichen.']},
   {slot:bigSlot,want:['Spell Power + Crit','Spell Power + Crit','Zaubermacht + Krit'],why:['Kumaşta Crit en çok başta, göğüste ve bacakta: yaklaşık her üç parçadan birinde.','On cloth Crit is most common on head, chest and legs: about one piece in three.','Auf Stoff ist Krit bei Kopf, Brust und Beinen am häufigsten: etwa jedes dritte Teil.']},
   {slot:cloakSlot,want:['Spell Power, varsa Crit','Spell Power, Crit if present','Zaubermacht, möglichst Krit'],why:['Crit burada az; bulmak için Spell Power\'dan vazgeçme.','Crit is uncommon here; do not give up Spell Power to find it.','Krit ist hier selten; dafür keine Zaubermacht aufgeben.']},
   {slot:trinketSlot,want:['Kullanınca Spell Power veren','On-use Spell Power','Zaubermacht zum Benutzen'],why:['Combustion ile birlikte, hedefte beş Scorch yığını varken kullan.','Use it with Combustion while the target has five Scorch stacks.','Mit Combustion benutzen, wenn das Ziel fünf Scorch-Stapel hat.']}),
  caveat:casterCaveat},
 'mage:frost':{
  summary:['Precision aldıysan Hit hedefin %11\'e iner. Sonra Spell Power veya Frost Damage, ardından Crit.','With Precision your Hit target from gear drops to 11%. Then Spell Power or Frost Damage, then Crit.','Mit Precision sinkt das Trefferziel der Ausrüstung auf 11 %. Dann Zaubermacht oder Frostschaden, dann Krit.'],
  ranks:[{...hit,target:['Raid\'de eşyadan %11','11% from gear in raids','11 % durch Ausrüstung im Raid']},
   {stat:['Spell Power veya Frost Damage','Spell Power or Frost Damage','Zaubermacht oder Frostschaden'],why:['İkisi Frost büyülerinde aynı değerde. Eşyada hangisi yüksekse onu al.','Both are worth the same for Frost spells. Take whichever is higher.','Für Frostzauber sind beide gleich viel wert. Nehmt den höheren Wert.']},
   {stat:['Crit','Crit','Krit'],why:['Ice Shards, Crit yapan Frost büyülerini daha da güçlendirir. Shatter donmuş hedefte Crit şansını zaten yükseltir.','Ice Shards makes Frost crits hit harder. Shatter already raises your Crit against frozen targets.','Ice Shards verstärkt kritische Frostzauber. Shatter erhöht euren Krit gegen gefrorene Ziele ohnehin.']},
   {stat:['Intellect','Intellect','Intelligenz'],why:['1 Intellect 15 mana, 54 Intellect %1 Crit.','1 Intellect is 15 mana, 54 Intellect is 1% Crit.','1 Intelligenz sind 15 Mana, 54 Intelligenz 1 % Krit.']},
   {stat:['MP5, sonra Spirit','MP5, then Spirit','MP5, dann Willenskraft'],why:['Frostbolt\'u aralıksız attığın için MP5, Spirit\'ten daha düzenli çalışır.','You cast Frostbolt without pause, so MP5 works more steadily than Spirit.','Ihr wirkt Frostbolt ohne Pause, daher arbeitet MP5 gleichmäßiger als Willenskraft.']}],
  slots:slots(
   {slot:weaponSlot,want:['Spell Power veya Frost Damage','Spell Power or Frost Damage','Zaubermacht oder Frostschaden'],why:['Silahın DPS\'ine bakma, büyülerine etkisi yok.','Ignore weapon DPS; it does nothing for your spells.','Waffen-DPS ignorieren; sie wirkt nicht auf Zauber.']},
   {slot:bigSlot,want:['Spell Power + Crit','Spell Power + Crit','Zaubermacht + Krit'],why:['Hit\'i küçük parçalardan tamamladıysan bu yuvaları Crit için kullan.','If smaller slots cover your Hit, use these for Crit.','Decken kleinere Plätze euren Treffer, nutzt diese für Krit.']},
   {slot:cloakSlot,want:['Spell Power, kolyede MP5 de olur','Spell Power; MP5 is fine on a necklace','Zaubermacht; MP5 ist bei Halsketten in Ordnung'],why:['Kolyelerin yaklaşık beşte birinde MP5 var, pelerinlerde az.','About a fifth of necklaces have MP5; it is uncommon on cloaks.','Etwa ein Fünftel der Halsketten hat MP5; bei Umhängen ist es selten.']},
   {slot:trinketSlot,want:['Spell Power','Spell Power','Zaubermacht'],why:['Kullanım etkisini, hedefin uzun süre hayatta kalacağı ana sakla.','Save an on-use effect for a target that will live long enough.','Benutzen-Effekte für Ziele aufheben, die lange genug leben.']}),
  caveat:casterCaveat}
};
const ruby:LocalText=['Mana Ruby','Mana Ruby','Mana Ruby'];
const manaRuby={title:ruby,spell:'Conjure Mana Ruby',when:['Manan %80\'in altına inince kullan; 1000-1200 mana verir. 58. seviyeden önce Mana Agate, Jade veya Citrine kullan.','Use below about 80% mana; it restores 1000-1200. Before level 58 use a Mana Agate, Jade or Citrine.','Unter etwa 80 % Mana benutzen; stellt 1000-1200 her. Vor Stufe 58 Mana Agate, Jade oder Citrine nutzen.'] as LocalText};
const evocation=step('Evocation',['Manan %10-15 civarına inince, savaş uzun sürecekse.','Around 10-15% mana, if the fight will go on for a while.','Bei etwa 10-15 % Mana, wenn der Kampf noch dauert.']);
const mana={title:same('Mana'),steps:[manaRuby,evocation]};
const pyro=step('Pyroblast',['Heating Up üç yığına ulaşınca.','When Heating Up reaches three stacks.','Wenn Heating Up drei Stapel erreicht.']);
const barrage=step('Arcane Missiles',['Missile Barrage çıkınca. Bu sırada bedava ve iki kat hızlıdır.','When Missile Barrage triggers. It is free and twice as fast then.','Wenn Missile Barrage auslöst. Dann kostenlos und doppelt so schnell.']);
export const mageRotations:Record<string,RotationGuide>={
 'mage:arcane':{
  summary:['Arcane Blast\'i dört yığında tut; Pyroblast ve Arcane Missiles\'ı hazır olduklarında araya koy.','Keep Arcane Blast at four stacks and fit in Pyroblast and Arcane Missiles when they are ready.','Arcane Blast auf vier Stapeln halten und Pyroblast sowie Arcane Missiles einschieben, sobald sie bereit sind.'],
  lists:[
   {title:['Savaşa giriş','Opening','Einstieg'],steps:[step('Pyroblast',['Tank pull yaparken başlat; uzun sürer.','Start it as the tank pulls; it is a long cast.','Beim Pull des Tanks beginnen; lange Zauberzeit.'])]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[pyro,
    step('Fire Blast',['Heating Up üçten azken, her hazır olduğunda. Her vuruşu bir yığın ekler.','Whenever it is ready and Heating Up is below three. Every hit adds a stack.','Sobald bereit und Heating Up unter drei liegt. Jeder Treffer gibt einen Stapel.']),
    barrage,
    step('Arcane Wrath',['Arcane Blast dört yığındayken, her hazır olduğunda (6 saniye).','Whenever it is ready (6 seconds) and Arcane Blast is at four stacks.','Sobald bereit (6 Sekunden) und Arcane Blast vier Stapel hat.']),
    step('Arcane Blast',['Kalan sürede. 18 saniye içinde yenile, yoksa yığınlar düşer.','The rest of the time. Renew within 18 seconds or the stacks drop.','In der übrigen Zeit. Innerhalb von 18 Sekunden erneuern, sonst fallen die Stapel.'])]},
   {title:['Güçlü anlar','Cooldowns','Abklingzeiten'],steps:[
    step('Arcane Power',['Manan boldayken. 15 saniye boyunca %30 fazla hasar, %30 fazla mana.','When you have plenty of mana. 30% more damage and mana cost for 15 seconds.','Bei viel Mana. 15 Sekunden lang 30 % mehr Schaden und Manakosten.']),
    step('Presence of Mind',['Dört Arcane Blast yığınında; sıradaki uzun büyüyü anında atar.','At four Arcane Blast stacks; makes your next long cast instant.','Bei vier Stapeln Arcane Blast; macht den nächsten langen Zauber sofort.'])]},
   {title:['Birden çok hedef','Several targets','Mehrere Ziele'],steps:[
    step('Flamestrike',['Tank grubu topladıktan sonra. Çok aggro çeker, erken başlatma.','After the tank has gathered the group. It draws a lot of threat, so do not start early.','Nachdem der Tank die Gruppe gesammelt hat. Erzeugt viel Bedrohung, also nicht zu früh.']),
    step('Arcane Explosion',['Düşmanların arasında tekrarla. Aggro sana geçerse dur ve uzaklaş.','Repeat among the enemies. If they turn to you, stop and move away.','Zwischen den Gegnern wiederholen. Wenden sie sich euch zu, aufhören und wegbewegen.'])]},
   mana],
  tips:[['Arcane Blast her yığında pahalanır. Manan yetmeyecekse yığınların düşmesine izin ver.','Arcane Blast costs more with each stack. If your mana will not last, let the stacks drop.','Arcane Blast wird mit jedem Stapel teurer. Reicht das Mana nicht, die Stapel auslaufen lassen.']],caveat:level60},
 'mage:fire':{
  summary:['Önce Scorch ile hedefi zayıflat, sonra Fireball at. Üç Heating Up yığınında hemen Pyroblast\'a geç.','Weaken the target with Scorch first, then cast Fireball. Switch to Pyroblast as soon as you have three Heating Up stacks.','Das Ziel zuerst mit Scorch schwächen, dann Fireball. Bei drei Stapeln Heating Up sofort Pyroblast.'],
  lists:[
   {title:['Savaşa giriş','Opening','Einstieg'],steps:[
    step('Pyroblast',['Tank pull yaparken başlat.','Start it as the tank pulls.','Beim Pull des Tanks beginnen.']),
    step('Scorch',['Improved Scorch beş yığına ulaşana kadar. Kısa süren düşmanlarda bu adımı atla.','Until Improved Scorch reaches five stacks. Skip this on enemies that die quickly.','Bis Improved Scorch fünf Stapel hat. Bei schnell sterbenden Gegnern überspringen.'])]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[pyro,
    step('Scorch',['Hedefteki beş yığının süresi bitmek üzereyse; 30 saniye sürer.','When the five stacks on the target are about to end; they last 30 seconds.','Wenn die fünf Stapel auf dem Ziel bald enden; sie halten 30 Sekunden.']),
    step('Fire Blast',['Heating Up üçten azken, her hazır olduğunda.','Whenever it is ready and Heating Up is below three.','Sobald bereit und Heating Up unter drei liegt.']),
    barrage,
    step('Fireball',['Yukarıdakilerin hiçbiri hazır değilken.','When none of the above is ready.','Wenn nichts davon bereit ist.'])]},
   {title:['Güçlü an','Cooldown','Abklingzeit'],steps:[step('Combustion',['Hedefte beş Scorch yığını varken, trinket ile birlikte. 3 dakikada bir.','With five Scorch stacks on the target, together with your trinket. Every 3 minutes.','Bei fünf Scorch-Stapeln auf dem Ziel, zusammen mit dem Schmuckstück. Alle 3 Minuten.'])]},
   {title:['Birden çok hedef','Several targets','Mehrere Ziele'],steps:[
    step('Flamestrike',['Tank grubu toplayınca.','Once the tank has gathered the group.','Sobald der Tank die Gruppe gesammelt hat.']),
    step('Blast Wave',['Yakındayken. Düşmanları 6 saniye yavaşlatır, kaçmana da yarar.','At close range. Slows enemies for 6 seconds, which also helps you escape.','Im Nahbereich. Verlangsamt Gegner 6 Sekunden, auch gut zur Flucht.']),
    step('Cone of Cold',['Hepsi önündeyken.','When they are all in front of you.','Wenn alle vor euch stehen.']),
    step('Arcane Explosion',['Diğerleri beklerken.','While the others are on cooldown.','Während die anderen abklingen.'])]},
   mana],
  tips:[['Frostfire Bolt seçtiysen Fireball yerine onu at; Fingers of Frost çıktığında hemen kullan.','If you took Frostfire Bolt, cast it in place of Fireball and use it right away when Fingers of Frost triggers.','Mit Frostfire Bolt diesen statt Fireball wirken und bei Fingers of Frost sofort nutzen.']],caveat:level60},
 'mage:frost':{
  summary:['Frostbolt ana büyün. Fingers of Frost çıkınca Ice Lance, beş Winter\'s Chill yığınında Cone of Cold at.','Frostbolt is your main spell. Use Ice Lance on Fingers of Frost and Cone of Cold at five Winter\'s Chill stacks.','Frostbolt ist euer Hauptzauber. Ice Lance bei Fingers of Frost und Cone of Cold bei fünf Stapeln Winter\'s Chill.'],
  lists:[
   {title:['Savaşa giriş','Opening','Einstieg'],steps:[
    step('Frostbolt',['Tank pull yaparken başlat.','Start it as the tank pulls.','Beim Pull des Tanks beginnen.']),
    step('Ice Barrier',['Hemen ardından. Frigid Power ile Frost hasarını da artırır.','Right after. With Frigid Power it also raises your Frost damage.','Direkt danach. Mit Frigid Power erhöht es auch den Frostschaden.'])]},
   {title:['Tek hedef','Single target','Einzelziel'],steps:[
    step('Ice Barrier',['Frigid Power bitmek üzereyken yenile.','Renew when Frigid Power is about to end.','Erneuern, wenn Frigid Power bald endet.']),
    step('Cone of Cold',['Hedefte beş Winter\'s Chill yığını varken; yakına girmen gerekir.','At five Winter\'s Chill stacks on the target; you need to be close.','Bei fünf Stapeln Winter\'s Chill auf dem Ziel; ihr müsst nah heran.']),
    step('Ice Lance',['Fingers of Frost çıkınca veya hedef donmuşken. Donmuş hedefe dört kat vurur, 8 saniyede bir hazır.','When Fingers of Frost triggers or the target is frozen. It hits frozen targets for four times the damage and is ready every 8 seconds.','Wenn Fingers of Frost auslöst oder das Ziel gefroren ist. Trifft gefrorene Ziele mit vierfachem Schaden, alle 8 Sekunden bereit.']),
    step('Frostbolt',['Kalan sürede.','The rest of the time.','In der übrigen Zeit.'])]},
   {title:['Birden çok hedef','Several targets','Mehrere Ziele'],steps:[
    step('Blizzard',['Tank aggro\'yu kurduktan sonra, uzaktan.','From range, once the tank has threat.','Aus der Entfernung, sobald der Tank Bedrohung hat.']),
    step('Cone of Cold',['3 ve daha çok düşmanda, her hazır olduğunda.','Against 3 or more, whenever it is ready.','Ab 3 Gegnern, sobald bereit.']),
    step('Cold Snap',['Cone of Cold ve Ice Barrier\'ı yeniden hazırlar. Tehlikede Ice Block için sakla.','Resets Cone of Cold and Ice Barrier. In dangerous fights keep it for Ice Block.','Setzt Cone of Cold und Ice Barrier zurück. In gefährlichen Kämpfen für Ice Block aufheben.'])]},
   mana],
  tips:[['Frost Nova düşmanları yerinde tutar. Tank grubu topluyorsa kullanma, yoksa düşmanlar tanka gelemez.','Frost Nova holds enemies in place. Do not use it while the tank is gathering a group, or they cannot reach the tank.','Frost Nova hält Gegner fest. Nicht nutzen, während der Tank sammelt, sonst erreichen sie ihn nicht.']],caveat:level60}
};
