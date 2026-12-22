import {dungeonPath} from '../lib/dungeon-path.mjs';
import {useTranslation} from '../lib/language';
import {recordText} from '../lib/atlas-labels';
import type {AtlasEntry} from '../data/atlas';
export function InstanceDetails({entry}:{entry:AtlasEntry}){
 const t=useTranslation();
 return <section className="ep-atlas-detail-block" aria-label={t('Instance entrance','Zindan girişi','Instanzeingang')}>
 <h3>{t('Entrance','Giriş','Eingang')}</h3><p>{recordText(entry.meta,t)}</p><p>{entry.zone} · {entry.x}, {entry.y}</p>
 <a className="ep-explore-save" href={dungeonPath(entry.name.split(' · ')[0])}>{t('Open dungeon journal','Zindan günlüğünü aç','Dungeon-Journal öffnen')}</a>
 </section>;
}
