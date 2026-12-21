# DB-first reverse loot and quest links — 2026-12-20

Migration 20261220162201 was applied to the shared Supabase project. Two service-role-only, SECURITY INVOKER RPCs query existing records: everpath_item_instance_loot and everpath_quest_item_links. RewardFrom has a partial GIN expression index. No provider requests or new raw records were made. The migration's wing manifest is copied from the reviewed 14 display identities; test guards drift.

Archive audit:
- 49 full dungeon/raid payloads, source-record, roughly 526 KB stored.
- 3,742 matching item-to-quest reward reference rows from item rewardFrom (exact item ID/name and quest ID/name); 5,601 quest_rewards rows have no non-empty rewards array and no non-empty rewardChoices was found in quest detail. Inverse references preserve reward kind and evidence rather than inventing amounts or guarantees.
- 73 quest-instance reference records, 72 distinct quests and 13 instance slugs; all editorials. No assertion of attunement or entry requirement.
- Item 7683 → Interrogator Vishas, encounter 444, Scarlet Monastery parent 189, sm-graveyard exact reviewed guide association. Item 7684 has a boss row in sm-graveyard and separate unassigned notable reference, not a second inferred drop.
- Quest 1053 → four choice rewards (Black Menace, Bonebiter, Orb of Lorica, Sword of Serenity). Quest 377 → three choice rewards and stockade editorial reference. Missing quest returns no references, exists false.
- Service role reads verified; anonymous/authenticated execute denied. Security advisors returned no findings mentioning the two new functions (existing project-wide findings remain).
- Both UIs show independent lazy-loaded panels in TR/EN/DE, with exact ID links and safe parent-unassigned handling. The Dungeon Journal modal can open the canonical catalogues. NPC endpoints were added to production allowlist and local Vite route registration, resolving prior registry/allowlist discrepancy.
- Browser visual validation, preview, production deployment and push not performed.
