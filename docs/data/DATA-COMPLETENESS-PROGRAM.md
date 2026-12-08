# Everpath Data Completeness Program — first cumulative release

Target branch: `feature/live-data-completeness`. Production remains `main`. Cinematic / Origins changes stay on `feature/everpath-world-companion`.

The starting commit `e409b682a22f6d7ea0c86f774ea4985e7be04efd` was verified READY in Vercel, with `tsc -b && vite build` completing successfully. The original local suite had two stale expectations for the former 200-quest / 140-NPC limits; regression tests now verify the existing five-page ceiling and full three-page results rather than reducing data again.

## Source inventory and reconciliation

| Source | Current use | Refresh / policy |
| --- | --- | --- |
| Blizzard Game Data API | Existing 13 professions, 2,494 recipes, materials, 75 mount identities, media, Auction House | Existing authenticated server adapters and import commands retained; Classic/Retail media never supplies Forever acquisition facts. |
| ForeverDB | Existing quests, vendor stock, profession trainers, gathering, dungeon/raid index, item/acquisition lookups | Existing server key and 25/minute, 4,500/UTC-day safety budget retained. Regional cache and in-flight deduplication retained. No world-wide request fanout on dashboard load. |
| Efficient Games / EG Link | Expanded cumulative NPC, trainer, vendor, quest, gathering, flight, teleport and hunter data | CC BY 4.0 compilation and observations, attributed with a description of changes. Live `wowf` builds starting at 70790; beta product excluded. Historical observations are not a promise of current availability. |
| Existing references and artwork | Gathering fallback, mount teaching-item links, partial instance entries, local maps | Original record provenance and limitations retained. Suggested search areas remain distinct from observed positions. |

The exact upstream revision, all selected build/dataset counts, canonical identity counts and exclusions are recorded in `src/data/eg-world.json.gz` and `src/data/data-coverage.json`. The source snapshot is losslessly gzip-compressed to keep the repository small and is read only on the server. The importer uses an existing public checkout, validates its license, and makes **zero ForeverDB requests**.

```sh
git clone --depth 1 https://github.com/JIVESCORP/eg-link-output-wowf.git /tmp/eg-link-output-wowf
npm run data:import-eg -- --source=/tmp/eg-link-output-wowf
npm run data:coverage
npm run check
```

Re-running the import preserves the selected historical observations in the upstream checkout. It does not copy beta records into live. No source records are added by name guessing, coordinate averaging, random placement or density counts. Missing map IDs remain unknown; continent and instance coordinates are withheld from zone maps. Known ID-to-zone associations come from the project's existing references. Source update time is distinct from each observation's build and date.

## Implemented behavior

- `#/coverage` compares saved-source identities, imported records, UI eligibility before filters, source positions, quality findings and every one of 51 zones. It distinguishes unknown totals from zero. It records the last actual atlas view's filter/result/pin counts in session storage and makes them visible for comparison. `With position` does not mean calibrated or independently verified.
- Opening the dashboard makes no upstream calls. A manual source-total check uses at most one guarded ForeverDB `/meta` request. Environment health exposes booleans, never keys.
- NPC and quest endpoints merge ForeverDB and EG observations by exact IDs and zone/map context. A partial, empty, unavailable or limited API response cannot replace saved observations with an empty list. `Search all saved zones` includes unpositioned records. It does not imply all-world live API coverage.
- Quest details retain separate starts and turn-ins, client-described objective definitions and observed objective-progress positions. Positions can open the appropriate existing zone map. Explicit client next-quest links remain distinct from confirmed requirements. Prerequisite samples are labelled common completion histories, not confirmed dependencies or AND/OR rules. NPC observer faction never becomes a quest restriction. ForeverDB `a`/`h` factions are normalized explicitly.
- All observed trainer lessons are reachable through `observed-trainer`, including class, weapon and profession filters. Class and weapon selection makes no profession API fanout. Skill strings/IDs and explicit trainer titles determine profession matches; unknown requirements and prices remain unknown.
- Vendor stock has separate ForeverDB / observed EG source choices. Historical standing-specific prices and stock limits remain labelled, with complete local paging. Absence of a price at the chosen standing is not treated as free.
- Herbalism, mining, skinning and fishing retain previous references and gain explicitly recorded gathering casts/loot positions. Game-object and creature IDs remain separate from material item IDs. The same material can have separate reference and observation entries with different evidence.
- Travel exposes observed flight points, ordered hops, directed connections, sampled durations, prices by standing and Frequent Flier rank. Route planning combines recorded trips only, never creates a reverse edge, and does not claim the fastest route. Missing master names use their reported flight point IDs. Inconsistent hop endpoints remain in the source/audit but cannot be planned. Travel also lists 14 attributed client-reference transport services with ordered stops and four mage portal spells found in trainer observations. Unknown operation, fares, docks, return legs and schedules stay unknown. Mage origins are dynamic. Separate teleport landing observations are retained.
- Hunter Pets exposes tames, Beast Lore (including untameable reports), observed levels/families, abilities, diet, attack speeds and Beast Training costs. Creature sighting/death positions do not become verified taming locations. Existing companion-pet routes remain hidden as previously requested.
- All 51 existing zone maps remain usable through the same interactive map component. Artwork is unchanged. Six zone assets currently lack a trusted UI map association; those gaps stay visible.
- Heavy observed trainer data moved behind the existing server function; it is no longer bundled in the Atlas JavaScript. Existing build configuration, strict TypeScript and Vercel region/rewrites are retained.

## Acceptance checks

1. Saved data works without either API key and remains visible when an upstream request fails or returns no records.
2. Same entity/zone keys merge roles, quests and provenance rather than duplicating identities. Start/turn-in and typed NPC/object IDs remain separate.
3. Every zone is present in the dashboard. Filters can reduce visible counts, with their effect observable.
4. Coordinates require explicit finite numeric source positions in a matching known zone; unknown/continent/instance positions are withheld.
5. Directed flight variants, missing prices, full vendor pages, profession/class/weapon filters and quest objectives have functional regressions.
6. Preview health, API responses and TR/EN/DE + Alliance/Horde + mobile behavior must be checked before any release to `main`.

## Remaining work and data limits

| Gap | Evidence / next action |
| --- | --- |
| Ships and zeppelins | No permitted verified route/schedule source connected. Do not fabricate route endpoints, departure cycles or travel times. |
| Portals | Four observed teleport spells provide landing evidence; origin connections / portal schedules require another verified source. |
| Dungeon / raid entrances | Existing live index/details retained; saved reference has ten entries and no independently verified entrance pins. Complete entrance coverage still requires explicit world-zone source coordinates. |
| Unknown UI map IDs | The audit lists exact IDs. Two are continent maps; others require verified zone association/calibration before pinning. |
| Fishing / skinning and other gathering | Explicit observations expand coverage, but neither every spawn nor every beast/drop relation is known. Classic search areas are still references. |
| Prerequisites | Statistical candidate lists are not a complete prerequisite graph. Exact requirements / alternatives need source-confirmed rules. |
| Recipe acquisition and mount acquisition | Existing flows retained; catalog identity coverage is independent of trainer/vendor/drop completeness. |
| Data freshness | EG data is a versioned saved import; no background scheduled refresh was created. Manual reproduction commands and provenance are supplied. |
| Account quota | Existing per-process safety counters and regional cache are not an atomic account-wide quota ledger. Provider 402/429 and cooldowns remain authoritative. |
| UI translation | New controls and evidence explanations support TR/EN/DE. Source-native game names/text remain in their supplied language; untranslated legacy interface text remains a separate backlog. |

Official source references: https://github.com/JIVESCORP/eg-link-output-wowf / DATASETS.md, https://foreverdb.net/developers, https://develop.battle.net/documentation/world-of-warcraft .

## Validation record

See [performed checks, exact counts and remaining blockers](VALIDATION.md). The current preview’s ForeverDB metadata request is rejected with HTTP 403 despite a configured key. This is not counted as successful live-source validation; saved EG data remains usable.

### Verified zone identities and client-only quests

`src/data/zone-identities.json` records the six previously missing map identities and their physical world-map context. Source positions on Zephras Isle (2991) and Darkspear Islands (2997) are outdoor world positions, not dungeon instances. The importer accepts those IDs only for the matching verified UI map; continent coordinates never become zone coordinates.

Client quest-cache entries may now join the five new zones through a verified `zoneAreaId`. These carry `observed:false` when there is no interaction evidence, remain unconfirmed availability, and cannot generate contacts or map pins. The dashboard counts them explicitly within its partial scope. Existing observed identities are preserved.

`src/data/transit-reference.json` stores only factual endpoint names, ordered stops, transport kind and reported faction from the public ForeverDB client directory (checked 2026-12-08). Provider guide prose is not copied. No schedules, coordinates or inferred reverse legs are redistributed. The legacy direct Menethil–Auberdine service remains labelled unconfirmed and separate from the newer Southshore service.

### Departure-first Travel (8 December 2026)

Travel now renders an origin-based departure board without an atlas canvas. Players select their faction, travel method and boarding place, then see next stops, same-vehicle continuation and boarding hints. Origin clicks never navigate to a map. Flights use place names joined by exact taxi-node IDs, with their NPC identities and observed routing retained.

OpenMap client tables are now an additional cumulative source, imported offline with `npm run data:import-openmap -- --source=/checkout/openmap`. The pinned source commit, client build, MIT notice and directed rows are retained in `src/data/transport-departures.json`; the full notice is also in `docs/licenses/OpenMap.txt`. Only code/data tables are used; no OpenMap artwork is imported. The importer refuses unexpected point order so a source update cannot silently reverse a journey.

The dataset has 13 services / 27 directed departures. The Menethil → Southshore → Auberdine → Menethil loop uses actual directed rows; a stay-aboard destination is never presented as the next stop. The previous direct Menethil–Auberdine reference remains in the archive rather than appearing as a separate departure. Existing `transit-reference.json` records remain intact.

Menethil and Auberdine north/middle/south pier hints are explicitly **inferences from the relative recorded dock positions**, not verified in-game pier numbers. Raw world-yard receipts remain in source data, never converted into unverified map percentages. Stormwind's precise boarding pier and live waiting times remain unconfirmed. Current sources connect one Stormwind ship service to Auberdine; later-expansion routes are not assumed.

OpenMap supplies 69 client flight-point identities. They enrich the existing 65 observed/route points by exact taxi ID; unknown NPC IDs stay null. Class-restricted client nodes remain labelled. No new flight edges or prices are inferred from these identities.

### Cumulative flight completeness (8 December 2026)

The same pinned MIT OpenMap source now contributes 290 explicit directed flight paths, in addition to its identities. These are retained separately from all 713 EG observed trip variants. No reverse direction, travel time, reputation discount or player unlock is inferred from the client paths. Client fares remain a distinct, unmodified base-fare reference.

The catalog holds 69 exact taxi identities. Four client-only additions have no invented NPC ID or coordinates: two Nighthaven Druid points and two Alterac Valley references. General-world routing excludes the battleground points; Nighthaven paths require the explicit Druid class choice. Unpositioned route points can now use their client's textual region while keeping coordinates unknown.

The departure UI separates direct destinations from observed multi-leg connections, with observation/reference evidence badges, destination search, source filters, class access and shareable route state. Incomplete observations stay in diagnostics; a separately sourced direct client edge cannot inherit a fare, duration or observation badge from a trip with different stops.

The cumulative planner minimizes recorded flight legs and then prefers observed evidence for equal routes. It does not claim fastest/cheapest travel or currently learned flight points. All edges in one plan must support a common faction, so a search across all factions cannot splice Alliance and Horde legs through a neutral hub. Totals are unknown whenever any segment lacks its own matching observed fare or duration. The previous observed-only `path` and raw `routes` response fields remain for compatibility; new UI uses labelled `connections` and `journey` fields.

### Regional flight directory (8 December 2026)

The main Travel flight view now has only faction and region controls, regional flight-master selection, and reachable destinations grouped by region. One localized information note explains the all-normal-points-unlocked assumption, possible intermediate stops, same-continent routing and separate faction networks. Evidence, fare, duration, rank and class controls are removed from this view; existing detailed API fields and components remain available in the codebase.

The pinned OpenMap identities now retain their source continent IDs. `flightDirectory` computes directed reachability from cumulative compatible edges, refusing any cross-continent or cross-faction intermediate node. Shared hubs do not join the two faction networks. The ordinary directory has 65 unique origins; 286 of the 290 imported client directions fall within its normal-world, non-class scope. Druid-only and battleground data remain in the source catalog and existing APIs. Missing NPC identities use verified hub names without fabricated NPC IDs or coordinates. Selecting a faction with no recorded point keeps the selected region and shows an explicit empty state.
