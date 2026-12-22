/** [Turkish, English, German] */
export type LocalText=[string,string,string];
export type StatRank={stat:LocalText;target?:LocalText;why:LocalText};
export type SlotAdvice={slot:LocalText;want:LocalText;why:LocalText};
export type StatGuide={summary:LocalText;ranks:StatRank[];slots:SlotAdvice[];caveat:LocalText};
/** `level` is only given where the page cannot look it up from the class records. */
export type RotationStep={title:LocalText;spell?:string;level?:number;when:LocalText};
export type RotationList={title:LocalText;steps:RotationStep[]};
export type RotationGuide={summary:LocalText;lists:RotationList[];tips:LocalText[];caveat:LocalText};
export const same=(v:string):LocalText=>[v,v,v];
export const step=(spell:string,when:LocalText,level?:number):RotationStep=>({title:same(spell),spell,when,level});
export const level60:LocalText=['60. seviye içindir; açılmamış yeteneği atla. Sınıf ayarlarıyla değişebilir.','Written for level 60; skip what you have not unlocked. Class tuning may change it.','Für Stufe 60; nicht freigeschaltete Fähigkeiten überspringen. Klassenanpassungen können es ändern.'];
export const casterCaveat:LocalText=['Bu bir öneri. Stat sırası üzerindeki eşyalara göre değişebilir; %17 hedefi raid boss\'ları içindir.','This is a recommendation. The order can shift with your gear; the 17% target is for raid bosses.','Dies ist eine Empfehlung. Die Reihenfolge kann sich mit eurer Ausrüstung ändern; 17 % gelten für Raidbosse.'];
export const meleeCaveat:LocalText=['Bu bir öneri. Yüzdeler 63. seviye raid boss\'larına göredir; dungeon\'larda daha azı yeter.','This is a recommendation. The percentages are for level 63 raid bosses; dungeons need less.','Dies ist eine Empfehlung. Die Prozentwerte gelten für Raidbosse der Stufe 63; Dungeons brauchen weniger.'];
