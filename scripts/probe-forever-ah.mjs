#!/usr/bin/env node
/**
 * Everpath — read-only Blizzard WoW Forever Auction House availability probe.
 * Never saves secrets, bearer tokens, raw auction listings or modifies the app's data.
 * Run with: node --env-file=.env scripts/probe-forever-ah.mjs
 * Optional: --house-id <ID> after an index returns a matching ID.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const VALID_REGIONS = new Set(['eu', 'us', 'kr', 'tw']);
const argIndex = process.argv.indexOf('--house-id');
const houseArg = argIndex === -1 ? null : process.argv[argIndex + 1];
if (argIndex !== -1 && !/^[1-9]\d*$/.test(houseArg ?? '')) {
  throw new Error('Use --house-id followed by a positive integer');
}
const houseId = houseArg === null ? null : Number(houseArg);
if (houseId !== null && !Number.isSafeInteger(houseId)) throw new Error('Invalid house ID');
const region = (process.env.BLIZZARD_REGION || 'eu').toLowerCase();
if (!VALID_REGIONS.has(region)) throw new Error('Unsupported BLIZZARD_REGION');
const namespace = `dynamic-forever-${region}`;
const locale = process.env.BLIZZARD_LOCALE || 'en_GB';
const hostname = `${region}.api.blizzard.com`;

function getUrl(endpoint) {
  const allowed = /^\/data\/wow\/ruleset\/(?:index|[1-9]\d*\/auctions\/(?:[1-9]\d*(?:\/commodities)?)?)$/;
  if (!allowed.test(endpoint)) throw new Error('Blocked endpoint');
  const url = new URL(`https://${hostname}${endpoint}`);
  url.searchParams.set('namespace', namespace);
  url.searchParams.set('locale', locale);
  return url;
}

function summarize(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { shape: 'unexpected' };
  return {
    keys: Object.keys(payload).slice(0, 20),
    arrays: Object.entries(payload).filter(([, v]) => Array.isArray(v)).map(([key, values]) => ({
      key, count: values.length,
      firstEntryFields: values[0] && typeof values[0] === 'object' ? Object.keys(values[0]).slice(0, 16) : [],
    })),
  };
}

function extractIds(payload, collection) {
  return Array.isArray(payload?.[collection])
    ? payload[collection].map((entry) => Number(entry?.id)).filter((id) => Number.isSafeInteger(id) && id > 0)
    : [];
}

async function accessToken() {
  const id = process.env.BLIZZARD_CLIENT_ID;
  const secret = process.env.BLIZZARD_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Missing BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET in .env');
  const response = await fetch('https://oauth.battle.net/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`OAuth HTTP ${response.status}`);
  const payload = await response.json();
  if (typeof payload.access_token !== 'string') throw new Error('OAuth token absent');
  return payload.access_token;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, region, namespace, urls: [String(getUrl('/data/wow/ruleset/index'))], note: 'No API calls and no file writes' }, null, 2));
    return;
  }
  const token = await accessToken();
  const report = {
    checkedAt: new Date().toISOString(), region, namespace,
    checks: [],
    note: 'Diagnostic only. A successful HTTP response does not verify Forever AH ruleset/realm mapping, freshness or publishing rights.',
  };
  async function check(label, endpoint) {
    try {
      const response = await fetch(getUrl(endpoint), {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(25000),
      });
      const entry = { label, status: response.status, ok: response.ok };
      if (!response.ok) {
        entry.retryAfter = response.headers.get('retry-after') ?? undefined;
        report.checks.push(entry);
        return null;
      }
      const body = await response.json();
      entry.summary = summarize(body);
      report.checks.push(entry);
      return body;
    } catch (error) {
      report.checks.push({ label, ok: false, error: error instanceof Error ? error.message : 'Request error' });
      return null;
    }
  }
  const index = await check('ruleset-index', '/data/wow/ruleset/index');
  report.rulesetIds = extractIds(index, 'rulesets');
  if (report.rulesetIds.length) {
    const id = report.rulesetIds[0];
    report.probedRulesetId = id;
    const auctionIndex = await check('auction-house-index', `/data/wow/ruleset/${id}/auctions/`);
    report.auctionHouseIds = extractIds(auctionIndex, 'auctions');
    if (houseId !== null) {
      if (report.auctionHouseIds.includes(houseId)) {
        await check('auction-house-detail', `/data/wow/ruleset/${id}/auctions/${houseId}`);
      } else {
        report.houseProbeSkipped = 'Requested house ID not confirmed in index';
      }
    }
  }
  await mkdir(path.resolve('imports'), { recursive: true });
  await writeFile(path.resolve('imports/forever-ah-probe.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  console.log('\nDiagnostic saved at imports/forever-ah-probe.json; no auction listings stored.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Probe failed');
  process.exitCode = 1;
});
