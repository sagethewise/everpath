// Keep the journal's tab surface independent from coverage diagnostics and access records.
export function journalTabs(kind){
 return kind==='raid'?['location','overview','strategy','bosses','trash','prep']:['location','quests','strategy','bosses','trash'];
}
export function showInstanceAccess(kind,tab){
 return kind==='raid'?tab==='overview':tab==='quests';
}

/** Stable identity for canonical instances, including separate parent-backed wings. */
export function instanceIdentity(instance) {
 return String(instance.wingSlug??instance.slug??instance.id??instance.name);
}
export function journalPanelKey(instance,tab) {
 return JSON.stringify([instanceIdentity(instance),tab]);
}
