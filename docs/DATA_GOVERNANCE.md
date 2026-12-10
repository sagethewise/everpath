# Forever Data Platform — governance baseline

## Architecture and release gates
Use source adapters for Blizzard, ForeverDB and (after a successful access/licensing pilot) Warcraft Wiki. Keep existing sources until coverage parity and regression tests pass. Both sites should consume a validated shared dataset, subject to provider storage and redistribution permissions. No live infrastructure or schema changes are part of this policy.

## Record contract
Track game_version, game_build, entity_type, entity_id, field, source_id, source_url, source_revision, attribution, license_id, rights_status, observed_at, synced_at, verification_status, transformations and conflict status. Store source assertions separately from canonical values. Never treat absent values as zero or invent missing coordinates, spell levels or requirements. Keep unknown distinct from not applicable.

## Licensing boundaries
Separate original code (MIT), explicitly licensed original observations (CC BY 4.0), Wiki-derived content (CC BY-SA 4.0 when applicable), and restricted third-party data. For each Wiki reuse preserve article title, authors or attribution link, permanent revision URL, license link, and description of modifications/translation. Apply ShareAlike to adapted licensed content and relevant database rights when required; avoid imposing incompatible restrictions. Do not publish a mixed database dump until rights are reviewed. Review media separately. See NOTICE.md.

## Ingestion controls
Use documented APIs, identify the client appropriately, honor limits, retry with backoff, and maintain incremental revisions. Quarantine malformed or conflicting records. No production API keys or private logs in Git. Use least privilege; raw imports private by default; public read views expose only approved fields. No direct execution of uploaded Lua/SavedVariables; parse as data, validate size/schema and redact identifiers. Keep release snapshots and rollback paths.

## Pilot and acceptance
1. Audit current providers and permissions.
2. Test MediaWiki API with small Forever-only Druid/class/race pilot; record revisions and license evidence.
3. Design shared schema and migration in a separate branch; no production changes without approval.
4. Compare field-level coverage and correctness before replacing any provider.
5. Expand opt-in addon imports with moderation and explicit licensing.
6. Publish localized attribution and source status with each affected dataset.

Unknown rights or unverified records must not be automatically published. This is an engineering policy, not a guarantee of third-party permission.
