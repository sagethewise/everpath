# Database-first recipe and material navigation

Verified against the shared Supabase archive on 2026-12-20:
- 2,497 recipe catalogue rows; 2,494 have non-empty reagents; 2,311 have an output item ID. No empty reagent arrays; missing reagent records are not interpreted as zero requirements.
- Mageroyal (item 785): 12 recipe links and 21 acquisition references (9 vendor, 8 gathering, 4 addon observations), plus a quest reward reference.
- These are archive counts, not claims that all items, sources or spell descriptions are complete.

Item reverse links now open exact spell IDs with the profession slug and canonical recipe name. The existing recipe archive panel can load independently of the spell-detail status without requiring a matching local Blizzard recipe. The server checks profession, spell ID and name before returning the archived record. Local profession navigation is offered only for an exact imported ID, profession and name match.

Vendor and creature links open the existing NPC detail route with explicit IDs. Vendor listings are not stock confirmation, gathering references are not confirmed spawn coordinates, loot-window observations are not proof of acquisition. No database writes, schema changes, preview or production deployments are required for this batch.

Wing-specific instance identities and encounter scoping are unchanged.
