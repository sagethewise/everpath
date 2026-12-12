# Everpath — WoW Forever Companion

**v2.12.0 · Vercel-ready full source · Unofficial fan project**

The Alliance/Horde identity, maps, 2,494 recipes, 110 pets, 75 mounts and saved quest snapshot are preserved. No database or domain is needed.

Read [KURULUM.md](KURULUM.md) for Turkish setup and [VERI-KAPSAMI.md](VERI-KAPSAMI.md) for coverage. This is a **full project, not a patch**. Extract to a new folder, copy your existing `.env` next to `package.json`, stop the previous server and run:

```sh
npm ci
npm run dev
```

Node.js 24 recommended. Existing Blizzard / ForeverDB keys are used; configure them as Production secrets in Vercel. Use the same browser/origin/port to retain local progress. Secrets are never bundled.

- **Living Atlas:** one zone browser for Quests, NPC services, Trainers, Gathering and Dungeons & raids. Old Gathering Atlas bookmarks redirect with their filters. Required skill badges, exact skill input and a ready filter replace the duplicate workflow.
- **Quests:** zone-specific authenticated queries; names, level requirements, start/turn-in contacts where supplied. Missing positions remain list entries. Quest category alone never supplies map coordinates.
- **NPCs:** selection shows only that NPC's pin; restore all with one action. Vendor title, combined quest roles and on-demand vendor inventory explain the interaction. Gossip is unknown unless explicitly reported.
- **Mounts:** 75 saved entries, with the full discovered Forever index available through Refresh catalog. All details now use the same acquisition panel. There are 61 curated teaching-item links plus one related class-quest reference; 40 include vendor leads and one a dungeon-drop lead. Classic references stay labelled; item links alone do not establish availability.
- **Pets:** renamed throughout the interface. All 110 imported records remain, with 26 community location leads and 22 teaching-item/vendor bridges. Open a pet for acquisition details and a bounded live item-source check; White Kitten’s two seller/region pairs stay separate.
- **Auction House:** unknown names resolved by exact item ID, primarily Blizzard static item API and a bounded ForeverDB fallback. Visible-page queue, deduplication, positive/negative cache and rolling fallback budget. Icons capped at 30×30 px. Existing crafting basket, bid exclusion and whole-lot estimates remain.

## v2.11 collection sources and free-tier use

Blizzard Forever collection details now retain source categories, explicit teaching-item IDs, requirements and faction fields rather than dropping them. No acquisition is taken from Classic/Retail media fallbacks. Unmapped items are suggestions requiring an explicit user selection; names never become verified item links. Per-entity source panels use existing local endpoints and preserve collections. `npm run api:mounts` imports every available mount by default and is included in `api:sync`.

All local dev ForeverDB services share a 25/minute and 4,500/UTC-day safety budget, short cache and concurrent request deduplication. Only usage counters persist in `imports/runtime`; 402/429 responses stop further requests until the appropriate reset/cooldown. Other applications and processes are not accounted for by this local guard. Runtime and import caches, keys and QA middleware are excluded from this full package.

See [SURUM-DURUMU.md](SURUM-DURUMU.md) for the completed-work matrix, exact reference coverage and live-data limits.

## World discovery

NPC categories use stable colors and letter markers across zones, with group/type filters and a compact map key. Innkeepers and other services require explicit reported titles; unknown services are not inferred. Trainer mode loads the 12 documented profession trainer lists with bounded requests/cache. General class/weapon trainer coverage is linked to the provider directory because a dedicated API is not documented. Dungeon/raid mode uses the documented paged index and on-demand boss details, with region/type filters. No-key fallbacks include six labelled Classic trainer references, four saved innkeeper audit records and ten partial instance references.

Mining normalization additionally accepts explicit string nodes, object-ID joins and singular zone context. Missing region coverage is distinguished from no gathering in game. Explicit source coordinates may be pinned (up to 500 visible); counts never become approximate/random positions. Optional `npm run api:atlas` writes a key-free coverage report for the user's own connection.

## v2.10 Atlas detail workflows

Quest links open a real quest-ID lookup, with previous/next chain relations and separate start/turn-in contacts. A location action switches to the correct available region and shows only that contact's pin. Explicit instance-local or incompatible map positions remain unpinned. NPC IDs from the saved starter snapshot are never sent as quest IDs.

Vendor inventories use 30-item pages with stack/unit/base prices, explicit non-gold costs, limited stock and reputation context. Fishing retains zone skill, no-escape skill, catches and zone-specific pools; skinning retains creature levels and material IDs separately from creature IDs. Skill recommendations open mapped regions with the current profession/skill preserved. Recipe links follow actual material/recipe IDs.

Trainer details show profession-wide rank requirements and scan recipe pages of 100 for explicit matches to the selected trainer ID. Dungeon details retain notable loot. Item names in vendor, material and loot details open a small item panel with reported level/binding/stats and disenchant materials. Merchant's Favor and recent per-entity observations load only when opened. All added details use local server endpoints and the existing key; no new environment variables or dependencies.

`API-OLANAKLARI.md` records implemented behavior and limits. `API-PLAN-v2.9.md` preserves the previous planning document. The app never imports the synthetic test fixtures in `tests/`; the QA-only middleware is excluded from this package.

## v2.9 visible zone levels

World and continent maps show character-level badges without hover or selection. The same level guidance stays visible above each zone map, across its content tabs. All region-list rows distinguish a known range, a capital city and unknown levels. Zephras Isle and Darkspear Islands have visible island links above the overview; their uncalibrated world positions are not invented. Existing 48 navigation centers and all artwork are unchanged.

The local 41-range reference is dated 2026-11-13 and credited to ForeverDB's published Zones guide (build 1.60.1.70938), not advertised as a live `/zones` API level field. It describes suggested character levels, never zone entry gates or gathering skill. Durotar, Wetlands and Arathi Highlands estimates were refreshed from that guide. Narrow screens can scroll the overview horizontally or choose a continent; badges remain readable rather than shrinking with the image.

Read [API-OLANAKLARI.md](API-OLANAKLARI.md) for the Turkish API capability and development list: current usage, fields that adapters drop, priorities and unavailable data. The implemented flows and remaining provider limits are listed in SURUM-DURUMU.md.

## v2.8 navigation, media and local calculation

The first Living Atlas tab is Azeroth, using the existing approved world image and 48 region navigation pins. A pin opens the region's Quests view. Azeroth/Kalimdor/Eastern Kingdoms are selectable in the Zone control; continent views crop the same approved image and retain its navigation coordinates. Existing region and gathering bookmarks continue to work.

Atlas uses the shared faction tokens with sufficient CSS specificity, including Horde backgrounds. Recipe details calculate the selected craft quantity's material cost in place through the same AH quote service; the separate shopping basket remains available. The learning panel shows reported recipe-scroll item identities and trainer/vendor/quest/drop sources separately from crafted items.

Mount cards lazily resolve Blizzard creature-display media using the local connection. A shared Classic/Retail appearance is accepted only when mount ID and English name both match, and is labelled as an appearance reference. No acquisition facts are copied from that fallback. AH icon boxes contain images only and remain blank without one; repeated market names include their exact IDs. City access references are visible, while an unreported ID/city/realm mapping remains unknown. Story explains Everpath's roleplay purpose.

`npm run dev` remains the standard command. `npm.cmd` is only the Windows executable entry for the same command, useful when PowerShell blocks its script wrapper. This is a full source package; extract and copy the existing local `.env` beside package.json instead of mixing files into v1.5.

## Validation and limits

175 automated tests plus TypeScript/Vite build pass. v2.9 desktop checks also cover all 48 visible level badges with no overlaps, both continent crops, search, Teldrassil/Zephras level summaries and Darkspear unknown status. Desktop browser checks cover focused pins/restoring all, gathering skill details, the 75-mount catalog and pet locations/search. v2.10 browser workflows were tested with explicitly labelled synthetic API fixtures; normal no-key operation was also checked. This environment has no user credentials: authenticated live responses and current AH item coverage were not verified here. General NPC conversation, complete companion acquisition and individual gathering spawn coordinates are not fabricated. The 26 pet location records are community leads, not verified Forever availability. See coverage details before interpreting an empty result as absence in game.

Local middleware exists under `npm run dev`, not static hosting or `npm run preview`. The recipe-data bundle retains an existing size advisory; page code is lazy loaded. No dependencies were added.

Sources: [ForeverDB.net](https://foreverdb.net), [developer docs](https://foreverdb.net/developers), [foreverbase companion location reference](https://foreverbase.org/en/start/companion-pets/). Warcraft names and artwork belong to their owners. Everpath is not affiliated with Blizzard. Collections, journals and baskets are local records, not Battle.net sync.

## v2.12 production deployment

Everpath is the WoW Forever tool by Dungeon Diaries, prepared for `everpath.zindangunlukleri.com`. `api/everpath.mjs` provides all 18 existing local source routes through one Node.js 24 Vercel Function. Existing frontend URLs remain the same; Vercel rewrites `/__everpath/:path` to that function. Local `npm run dev` keeps working.

See [VERCEL-KURULUM.md](VERCEL-KURULUM.md) for the intended project/domain, key names and verification steps. Function files never write a usage ledger to Vercel's read-only filesystem. Short public ForeverDB responses and upstream cooldowns use regional Runtime Cache; process-local 25/minute and 4,500/day counters remain additional safeguards, not an atomic account-wide quota guarantee across serverless instances. The provider remains authoritative for account limits. No database is required.

## Data Completeness Program

The cumulative live-data development branch adds the Data Coverage Dashboard (`#/coverage`), observed travel and Hunter Pets to Living Atlas, and merges licensed EG Link records with existing Blizzard / ForeverDB flows. See [program scope, reproduction and remaining gaps](docs/data/DATA-COMPLETENESS-PROGRAM.md). Production is not updated by this development branch.

## License and data governance

Everpath is an independent fan project (https://everpath.zindangunlukleri.com). Original software that we have authority to license is MIT-licensed; see [LICENSE](LICENSE). Third-party content, game assets and data are not covered by this blanket software grant. Explicitly licensed original datasets use CC BY 4.0; eligible Warcraft Wiki adaptations use CC BY-SA 4.0. Existing provider rights and notices remain in force.

- [License scope and notices](NOTICE.md)
- [Contribution policy](CONTRIBUTING.md)
- [Data sources](docs/DATA_SOURCES.md)
- [Data governance](docs/DATA_GOVERNANCE.md)
