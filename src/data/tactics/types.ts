/** Hand-written tactics: what each role does on a boss and which trash enemy to kill first. A role without boss-specific advice is left out. [Turkish, English, German] */
export type LocalText=[string,string,string];
export type TacticRole='Tank'|'Healer'|'Melee DPS'|'Ranged DPS';
export type BossTactic={boss:string;roles:{role:TacticRole;tip:LocalText}[]};
/** Listed in kill order. `tested`: seen in Forever by Dungeon Diaries; everything else is Classic knowledge. */
export type TrashTarget={name:string;kind:'healer'|'caster'|'melee';tested?:true;tip:LocalText};
export type WingTactics={wing:string;slug:string;pull:LocalText;trash:TrashTarget[]};
export type DungeonTactics={slug:string;wings:WingTactics[];bosses:BossTactic[]};
export const boss=(name:string,tank:LocalText|null,healer:LocalText|null,melee:LocalText|null,ranged:LocalText|null):BossTactic=>({boss:name,roles:([['Tank',tank],['Healer',healer],['Melee DPS',melee],['Ranged DPS',ranged]] as const).flatMap(([role,tip])=>tip?[{role,tip}]:[])});
