-- Applied to shared Supabase on 2026-12-18. Replay only during a suitable maintenance window.
BEGIN;
SET LOCAL lock_timeout='750ms';
SET LOCAL statement_timeout='8s';
CREATE INDEX IF NOT EXISTS provider_sync_queue_family_fk_idx ON forever.provider_sync_queue (family);
CREATE INDEX IF NOT EXISTS provider_entity_index_detail_job_id_fk_idx ON forever.provider_entity_index (detail_job_id);
CREATE INDEX IF NOT EXISTS provider_entity_index_list_job_id_fk_idx ON forever.provider_entity_index (list_job_id);
CREATE INDEX IF NOT EXISTS provider_delta_targets_source_job_id_fk_idx ON forever.provider_delta_targets (source_job_id);
CREATE INDEX IF NOT EXISTS quest_instances_instance_slug_fk_idx ON forever.quest_instances (instance_slug);
ALTER TABLE forever.provider_sync_queue SET (autovacuum_vacuum_scale_factor=0.1, autovacuum_analyze_scale_factor=0.05);
ALTER TABLE forever.provider_entity_index SET (autovacuum_vacuum_scale_factor=0.1, autovacuum_analyze_scale_factor=0.05);
COMMIT;
-- Roll back maintenance thresholds only if resource pressure increases:
-- ALTER TABLE forever.provider_sync_queue RESET (autovacuum_vacuum_scale_factor,autovacuum_analyze_scale_factor);
-- ALTER TABLE forever.provider_entity_index RESET (autovacuum_vacuum_scale_factor,autovacuum_analyze_scale_factor);
