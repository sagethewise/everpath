# Data source register — initial audit

Status: inventory / planned consolidation, not proof of coverage or redistribution permission.

| Source | Role | Terms / status | Decision |
|---|---|---|---|
| Blizzard Game Data API | Official identifiers and supported game data | https://develop.battle.net/ ; verify Forever namespaces and caching/redistribution terms | Retain |
| ForeverDB | Forever-specific structured data | https://foreverdb.net/ ; existing access, verify exact scope and quotas before shared storage | Retain |
| Warcraft Wiki | Class, race, talents, systems and documented content | https://warcraft.wiki.gg/wiki/Warcraft_Wiki:Copyrights ; CC BY-SA 4.0 for licensable material, per-file exceptions | Planned pilot; no import yet |
| Efficient Games / EG Link | Transitional supplemental data only | Preserve applicable licenses and attribution | Retire after replacement coverage and regression checks |
| Map / library sources | Existing map or code dependencies where used | Exact identity, license and attribution pending audit; MIT and Creative Commons are licenses, not sources | Retain until audited |
| Everpath addon | First-party observed data | CC BY 4.0 only for explicitly licensed original contributions; underlying game rights reserved | Expand |
| Community reports | Player observations | Explicit contribution permission and moderation required | Expand |

Audit per provider: endpoint, record categories, counts, unique records, provenance, actual license/contract, permitted storage/redistribution, quotas, last successful sync, replacement coverage and regression tests. Never remove notices merely because a provider is no longer queried; retained derived data may still require attribution.

## Multi-source acquisition policy

Acquisition order for **every** dataset and field: Blizzard Game Data API (only verified Forever-compatible namespaces and records), then ForeverDB, then Warcraft Wiki (pinned Forever-compatible revisions), then Everpath add-on observations. EG Link is a transitional gap filler only while replacement coverage is being established. Existing licensed local sources remain available while coverage is validated. Reuse approved stored data before issuing a new network request.

| Dataset | Fields to check in Blizzard, ForeverDB and Warcraft Wiki before observation fallback |
|---|---|
| NPCs | Identity, faction, roles, zone, map ID, coordinates |
| Trainers | Identity, class/profession, lessons, rank, required level/skill, prices, reputation conditions |
| Vendors | Identity, inventory item IDs, stack, price, stock, currency, reputation conditions |
| Gathering | Resource identity, profession, skill requirements, region, map ID and positions |
| Flight masters and routes | NPC identity, node ID, faction, directed destination, fares and route restrictions |
| Other transport | Stops, directed links, faction, transport type and requirements |

This is a discovery order, not an assertion that any particular endpoint supports these fields. Track support as untested, available, partial, unavailable, or access-denied per provider and field. Probe bounded documented endpoints, preserve HTTP outcomes, and do not circumvent denied access.

Resolve values field by field. Only fill absent or invalid fields from a lower-priority provider; retain all source assertions and flag conflicts. Current verified Forever evidence takes precedence over incompatible Classic, Retail or obsolete build data. Compare faction, race, map context, direction, rank, currency, reputation and build before joining. Player interaction positions are not necessarily exact NPC spawn positions; observed vendor inventories, fares and gathering points are not necessarily exhaustive.

Keep source revision, build, observed/fetched timestamp, license and attribution per assertion. Store and publish only within applicable provider permissions. Do not equate a short-lived response cache with a licensed durable dataset. No new paid service, broad scrape, or production source replacement is implied by this policy.

## EG Link exit strategy

The target architecture has four retained providers: Blizzard, ForeverDB, Warcraft Wiki and first-party Everpath add-on observations. Everpath add-ons are a permanent independent observation and validation source, not a dependency to minimize. Their collection coverage is currently incomplete. EG Link is temporary: do not expand its role where another approved provider or first-party observations can supply the field. Inventory all direct imports, generated artifacts, API merges, UI fallbacks and derived records. Compare replacement coverage per field and build, including NPC positions, trainer lessons and prices, vendor inventory, quests, gathering, transport, and hunter data. Keep existing functionality until replacement parity and regression checks are demonstrated; then remove EG Link runtime and ingestion dependencies, and retire its stored data only after provenance review and explicit approval. Retain attribution for any surviving derived records. Do not claim independence while EG Link-derived data remains in use. No immediate deletion or production switch is authorized by this policy.
