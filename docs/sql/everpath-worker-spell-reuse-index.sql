-- Applied 2026-12-18. No worker function or data changes.
BEGIN;
SET LOCAL lock_timeout='750ms';
SET LOCAL statement_timeout='8s';
CREATE INDEX IF NOT EXISTS provider_sync_spell_reuse_idx ON forever.provider_sync_queue (path) INCLUDE (job_id) WHERE state='queued' AND NOT refresh_required AND family='spells/{id}';
COMMIT;
