# Data source register — initial audit

Status: inventory / planned consolidation, not proof of coverage or redistribution permission.

| Source | Role | Terms / status | Decision |
|---|---|---|---|
| Blizzard Game Data API | Official identifiers and supported game data | https://develop.battle.net/ ; verify Forever namespaces and caching/redistribution terms | Retain |
| ForeverDB | Forever-specific structured data | https://foreverdb.net/ ; existing access, verify exact scope and quotas before shared storage | Retain |
| Warcraft Wiki | Class, race, talents, systems and documented content | https://warcraft.wiki.gg/wiki/Warcraft_Wiki:Copyrights ; CC BY-SA 4.0 for licensable material, per-file exceptions | Planned pilot; no import yet |
| Efficient Games / EG Link | Existing supplemental data where used | Exact source, coverage, permissions and attribution pending audit | Retain until replacement tested |
| Map / library sources | Existing map or code dependencies where used | Exact identity, license and attribution pending audit; MIT and Creative Commons are licenses, not sources | Retain until audited |
| Everpath addon | First-party observed data | CC BY 4.0 only for explicitly licensed original contributions; underlying game rights reserved | Expand |
| Community reports | Player observations | Explicit contribution permission and moderation required | Expand |

Audit per provider: endpoint, record categories, counts, unique records, provenance, actual license/contract, permitted storage/redistribution, quotas, last successful sync, replacement coverage and regression tests. Never remove notices merely because a provider is no longer queried; retained derived data may still require attribution.
