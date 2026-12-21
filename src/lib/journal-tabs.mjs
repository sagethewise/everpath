// Keep the journal's tab surface independent from coverage diagnostics and access records.
export function journalTabs(kind){
 return kind==='raid'?['location','overview','strategy','bosses','trash','prep']:['location','quests','strategy','bosses','trash'];
}
export function showInstanceAccess(kind,tab){
 return kind==='raid'?tab==='overview':tab==='quests';
}
