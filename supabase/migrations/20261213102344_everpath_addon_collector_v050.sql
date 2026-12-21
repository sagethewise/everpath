alter table addon_data.observations
drop constraint observations_addon_check,
drop constraint observations_check,
drop constraint observations_check1,
add constraint observations_addon_check check(addon in ('explorer','gathering','flight','collector')),
add constraint observations_kind_check check(
(addon='explorer' and kind='npc_observation') or
(addon='gathering' and kind='gathering') or
(addon='flight' and kind in ('flight_master_snapshot','transport_journey')) or
(addon='collector' and kind in ('quest_observation','encounter_observation','loot_observation','profession_observation','character_observation') and addon_version='0.5.0' and (payload->>'module' = replace(kind,'_observation','')) is true)),
add constraint observations_review_check check((kind<>'transport_journey' and addon<>'collector') or quality='needs_review'),
add constraint observations_metadata_present check(payload ?& array['id','kind','clientBuild','observedAt']);
