# DB-first integration audit — 2026-12-20

## Supabase coverage (source archive, not a claim of complete game coverage)

Read-only checks against the shared project:

| Entity / import job | Present | Expected |
|---|---:|---:|
| Dungeon / raid detail | 49 | 49 |
| Gathering queries | 217 | 217 |
| Profession pages | 32 | 32 |
| Item details | 24,294 | 24,294 |
| Vendor details | 1,105 | 1,105 |
| Creature details | 4,177 | 4,179 |
| Spell details | 18,413 | 32,248 |

Quest catalogue: 4,504 detailed, 1,095 indexed, 2 not implemented, 1 reference. Index presence is not proof of full quest details or a validated chain. Missing details remain unknown. The 49 instance details exclude the separately archived instance index.

## Runtime integration

- Share the exact-request provider archive reader across the production server registry, including its short-lived cache and in-flight request deduplication.
- Read the archive before testing for a ForeverDB API key or upstream quota for gathering, instance list/detail, profession trainers, profession skills and acquisition items/vendors.
- Keep exact archived profession page parameters (100 rows at offset zero for trainer metadata); retain the previous bounded live request for archive misses.
- The dungeon journal selects separate wing records by ID and loads raid loot using the same exact-ID route. Editorial raid guides remain supplemental; their snapshot is accepted only on matching identity and only if the exact detail is unavailable or no ID is available.
- Profession skill evidence requires exact spell ID and normalized name; conflicting or missing evidence remains unresolved. No name-only skill transfer.
- Preserve available static references as labelled fallback, not as proof of full provider coverage.
- Zindan Günlükleri's existing canonical QuestService, ItemService, LootService and related catalogue services remain in place; their service tests were rerun. No schema migration or new import was required.

## Remaining

- 13,835 spell details, 2 creature details, 1,095 indexed quests pending details; unsupported/reference quests stay classified separately.
- Local Blizzard recipes, community trainer observations, NPC and gathering reference data are not equivalent to the provider archive. Do not delete them wholesale before per-field coverage and provenance verification.
- Current auction prices and explicitly requested provider diagnostics intentionally remain live.
- Exact archived records are available only with server-side Supabase access. Browser clients must not receive database credentials.
- No new preview or production deployment was requested. Local test/type checks do not establish production behavior or performance.
