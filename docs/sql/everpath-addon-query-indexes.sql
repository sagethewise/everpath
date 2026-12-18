-- Applied and verified 2026-12-18; no data or permission changes.
BEGIN;
SET LOCAL lock_timeout='750ms';
SET LOCAL statement_timeout='8s';
CREATE INDEX IF NOT EXISTS addon_observed_npc_zone_id_idx ON addon_data.observations (lower(payload->'position'->>'zone'), (payload->'npc'->>'npcID')) WHERE kind='npc_observation' AND quality='observed';
CREATE INDEX IF NOT EXISTS addon_observed_gathering_profession_zone_idx ON addon_data.observations ((payload->>'profession'), lower(payload->'position'->>'zone')) WHERE kind='gathering' AND quality='observed';
COMMIT;
