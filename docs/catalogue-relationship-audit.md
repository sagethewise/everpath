# Shared catalogue relationship audit — 2026-12-20

Read-only Supabase inspection against the shared Forever schema. Counts are a point-in-time source inventory, not proof of complete game data.

| Relationship | Count | Gap |
|---|---:|---|
| Directional quest-chain links | 8,554 | 20 missing target catalogue rows; 0 self-links |
| Canonical instance–quest associations | 73 across 13 slugs | Not a complete dungeon quest inventory |
| Distinct NPCs referenced by typed quest contacts | 2,155 | 2,123 not present in the **creature** index; contact-derived NPC catalogue remains a separate source |
| Class–spell associations | 2,131 | All matched to the spell catalogue and marked matched |
| Class–quest references | 8 | All target quest IDs exist |
| Profession–spell associations | 2,497 | 1,305 detail matched, 1,189 pending, 3 not indexed |
| Distinct direct boss/trash/notable loot item IDs | 3,945 | All in item index; excludes any nested/non-array loot shapes |

The three recipe IDs absent from the spell index are 1277779 (alchemy), 1277781 (enchanting), 1277783 (leatherworking). Keep records pending until independent spell identity is available.

## Integration changes

- Everpath quest details use the same canonical quest-chain RPC as Dungeon Diaries. Archived starts/ends and other detailed fields are supplementary. When the quest is indexed only, the known relationships remain usable without an upstream lookup.
- Preserve missing target IDs with explicit ID-only labels; alternative prerequisite relationships do not become sequential mandatory steps.
- Dungeon quest planner reads existing canonical instance associations by exact slug (explicit aliases only), then augments with archived instance and zone records and a bounded number of canonical quest reads. When Supabase is configured, no upstream quest lookups are made by this planner. Missing records remain partial.
- Dungeon Diaries quest contact records preserve instance names and exclude instance-local coordinates from world-map coordinates. Both projects display pending quest detail state.
- Both loot services preserve provider encounter IDs independently of creature IDs. Encounter IDs must not be used as NPC identifiers.
- The provider index has one parent record for Scarlet Monastery, Maraudon, Blackrock Spire, Dire Maul and Stratholme. Do not invent per-wing provider IDs. Dungeon Diaries already scopes wing loot by reviewed boss names. Everpath still needs explicit wing-level UI entries and per-wing association handling based on the reviewed guide mappings; the parent records cannot be split safely by ID alone.
- The 20 missing quest targets and 3 missing spell IDs were not filled by guesswork. No database writes or deployments performed.

## Verification

Everpath: 315 passing tests and TypeScript check.
Dungeon Diaries: 24 passing Forever service tests and TypeScript check.
No production browser smoke test or deployment performed.
