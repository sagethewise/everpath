# EP-DATA-02 — Warcraft Wiki pilot

Status: API access unverified; staging only. The indexed Druid Forever article contains ability and talent tables but is not proof of API access or exact revision. No Wiki content has been imported.

Run from repository root with Node 24:

```sh
npm run api:wiki:probe
node --test tests/warcraft-wiki-probe.test.mjs
```

Probe makes at most two read-only requests, stops on error, records revision and section metadata to `imports/wiki-pilot/probe.json`. Do not publish this report as verified gameplay data. No credentials required. Respect https://support.wiki.gg/wiki/Automation_policy; on HTTP 429 honor Retry-After before any manual retry. On 403 do not bypass restrictions.

Next: inspect actual pinned revision table structure, implement tested ability and talent parser with explicit unknown spell IDs, ranks and column placement; retain source article/revision, attribution and CC BY-SA license. Compare with ForeverDB/Blizzard and game observations before publishing. Verify permission for assets separately. No production change or scheduled sync.
