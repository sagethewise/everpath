// Count only explicitly required, canonical entry quests in the current filtered wing.
// This is a record count, not a proof of access; alternatives and non-quest gates may exist.
export function canonicalAccessQuest(row){const q=row?.quest;return Number.isSafeInteger(q?.id)&&q.id>0&&q.id<=999999999&&['detailed','indexed'].includes(q.status)?q.id:null}
export function entryQuestProgress(rows,progress){
 const ids=new Set();let otherRequirements=0;
 for(const row of rows){if(row.scope!=='initial-entry'||row.requirement!=='required')continue;const id=canonicalAccessQuest(row);if(id!==null&&row.evidence!=='classic-reference')ids.add(id);else otherRequirements++}
 return {total:ids.size,completed:[...ids].filter(id=>progress[id]==='completed').length,active:[...ids].filter(id=>progress[id]==='active').length,otherRequirements}
}
