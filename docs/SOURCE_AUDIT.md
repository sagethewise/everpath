# EP-DATA-01 — Source consolidation audit

Baseline: 2026-12-08T05:43:36.014Z; EG Link commit 2a8e1ca08a230b202298e07fc6be4247e8e27ec8. Repository snapshot, not an authenticated provider comparison.

| Area | Sources | Imported | Mapped | Unit |
|---|---|---:|---:|---|
| Quests | eg-link | 2688 | 2339 | records |
| Quest starts | eg-link | 2342 | 2339 | records |
| Quest turn-ins | eg-link | 2273 | 2271 | records |
| Quest objectives | eg-link | 2111 | 1135 | records |
| Prerequisite evidence | eg-link | 1341 | 0 | records |
| NPCs and services | eg-link | 2047 | 2042 | NPC identities |
| Profession trainers | eg-link | 156 | 155 | records |
| Class trainers | eg-link | 96 | 96 | records |
| Weapon trainers | eg-link | 8 | 8 | records |
| Vendors | eg-link | 576 | 575 | records |
| Vendor inventory lines | eg-link | 8168 | 0 | inventory lines |
| Herbalism | eg-link, foreverdb, local-reference | 216 | 179 | resource / zone links |
| Mining | eg-link, foreverdb, local-reference | 120 | 53 | resource / zone links |
| Skinning | eg-link, foreverdb, local-reference | 149 | 107 | resource / zone links |
| Fishing | eg-link, foreverdb, local-reference | 145 | 62 | resource / zone links |
| Flight points / route IDs | eg-link, openmap | 69 | 57 | records |
| Client flight references | openmap | 290 | 0 | directed client paths |
| Flight routes | eg-link | 713 | 0 | directed route variants |
| ships | openmap, foreverdb | 7 | 0 | records |
| zeppelins | openmap, foreverdb | 3 | 0 | records |
| airships | openmap, foreverdb | 2 | 0 | records |
| trams | openmap, foreverdb | 1 | 0 | records |
| Directed transport departures | openmap, foreverdb | 27 | 0 | directed legs |
| Mage portal destinations | eg-link | 4 | 0 | records |
| Observed teleport landings | eg-link | 4 | 3 | records |
| Dungeon / raid entrances | foreverdb, local-reference | 10 | 0 | records |
| Mounts | blizzard, local-reference | 75 | 0 | records |
| Mount teaching-item links | local-reference | 62 | 0 | records |
| Profession recipes | blizzard | 2494 | 0 | records |
| Recipe materials | blizzard | 589 | 0 | records |
| Hunter beasts | eg-link | 22 | 22 | records |
| Zone maps | local-reference | 51 | 51 | records |

## Code evidence
- scripts/world-data.mjs reads eg-world.json.gz and transport-departures.json; observed NPCs, quests, vendors, gathering, travel and hunter data depend on the snapshot.
- scripts/import-eg-world.mjs joins historical observations by ID and validates positions; source is not a runtime network dependency in this path.
- scripts/import-openmap-transport.mjs imports directed client flight and transport legs. Tram retained from ForeverDB reference.
- scripts/audit-data-coverage.mjs and src/data/data-coverage.json expose saved counts; DataCoverage.tsx displays these and an optional one-request upstream summary. Provider summary totals alone are not parity.
- VERI-KAPSAMI.md documents limitations of ForeverDB gathering coordinates, class/weapon trainers, mount acquisition and other fields; these are historical documentation, not fresh API results.

## Retention gates
Retain Blizzard and ForeverDB. Pilot Warcraft Wiki separately. Do not delete EG Link/OpenMap snapshots or attribution until replacement is validated at field level. Preserve exact entity IDs, map IDs, faction, build, directed edges, vendor price/stack/standing and quest contacts separately. Compare positions with compatible map context; observation coordinates do not prove exact spawns. Missing, unknown and not applicable remain distinct. No provider's totals prove replacement parity. Keep old licensed snapshots and rollback until migration approval.

## Known quality flags
{
  "invalidFlightHops": 2,
  "unknownMaps": 394,
  "instanceOrInvalidPositions": 0,
  "unmappedMapIds": [
    1414,
    1415
  ],
  "duplicateNpcKeys": 0,
  "duplicateQuestIds": 0
}

## Next steps
1. Run bounded authenticated provider capability checks; record response build and field coverage without secrets.
2. Compare exact IDs and field assertions against baseline by dataset, including maps and routes; report matched, missing and conflicting fields.
3. Prioritize addon observations for class/weapon trainers, vendor inventories, quest objectives, gathering coordinates and transport.
4. Test Warcraft Wiki API and licensing before ingest. No new data imported, no source removed, no database migration.
