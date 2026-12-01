# Everpath Living Atlas v2.5.0

Read [KURULUM.md](KURULUM.md) for Turkish setup and [VERI-KAPSAMI.md](VERI-KAPSAMI.md) for the source/API coverage matrix.

```sh
npm ci
npm run dev
```

Living Atlas contains Quests, NPCs and Gathering. Source-free Pets/Mounts map tabs have been removed. Mounts now prioritizes a documented acquisition guide with item/vendor lookup; the collection checklist is preserved separately. The Teldrassil illustration remains a separate preview without geographic positioning.

No Supabase project or domain is required. Live lookups use the user's local `.env`, which is not shipped. Saved public references are explicitly partial: one mount and four herbs in two zones. They are not presented as live API measurements.
