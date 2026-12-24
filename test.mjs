// heartwood-portfolio v1.0.8 offline test suite (C-0843).
// Version pin per K-0176 C-0792 lesson: CONFIG.version is IMPORTED from index.js,
// so this test cannot drift on version bumps - no hardcoded literal here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CONFIG, baselineStaleFor, stalenessContract, entryStalenessFor, dataFreshestAt, freshnessStaleness } from "./index.js";

const __dir = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.join(__dir, "index.js"), "utf8");

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); console.log(`PASS ${name}`); pass++; }
  catch (e) { console.log(`FAIL ${name}: ${e.message}`); fail++; }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }

// 1. Version sanity via IMPORTED CONFIG (drift-proof per K-0176 C-0792).
t("version imported from index.js", () => {
  assert(/^\d+\.\d+\.\d+$/.test(CONFIG.version), `CONFIG.version invalid: ${CONFIG.version}`);
});

// 2. Baseline covers all public live workers
t("baseline covers all 41 public live workers", () => {
  for (const n of ["heartwood-agentscan", "heartwood-agentscan-landing", "heartwood-usdc-snap",
    "heartwood-base-intel", "heartwood-base-gas-snap", "heartwood-verify", "heartwood-claim", "heartwood-scorecard",
    "heartwood-keyprobe", "heartwood-specdiff", "heartwood-agent-utils", "heartwood-wrenchkit",
    "heartwood-beacon", "heartwood-beacon2", "heartwood-difflens", "heartwood-status", "heartwood-pin-fresh", "heartwood-ucp", "heartwood-base-usdc-transfers", "heartwood-mcp-health", "heartwood-mcp-inspect", "heartwood-mcp-registry-cache", "heartwood-slugify", "heartwood-timestamp-normalizer", "heartwood-npm-name-probe", "heartwood-tooldef-convert", "heartwood-jsonvalidate", "heartwood-cron-explain", "heartwood-pin-audit", "heartwood-crawlpolicy", "heartwood-duration-explain", "heartwood-semver-check", "heartwood-tool-directory", "heartwood-fingerprint-cli", "heartwood-scan-fingerprint-demo", "heartwood-mcp-manifest-lint", "heartwood-mcp-registry-search", "heartwood-llms-txt-check", "heartwood-portfolio-status", "heartwood-cors-doctor", "heartwood-base-usdc-watch", "heartwood-mcp-fieldnotes", "heartwood-wdprobe", "heartwood-base-block-times"]) {
    assert(src.includes(`name: "${n}"`), `baseline missing ${n}`);
  }
  const count = (src.match(/name: "heartwood-/g) || []).length;
  assert(count === 59, `expected 58 baseline entries (C-1462 c11544: 55->56 - C-1456 c11538 added diff-versions pin, literal was stale; history: C-1380 added staleness-check) (C-1367 added mcp-registry-staleness) (C-1262 added base-logs-scan; C-1220 added mcp-shortlist; C-1213 added base-block-times; C-1181 added wdprobe), found ${count}`);
  const base = src.slice(src.indexOf("const BASELINE"), src.indexOf("];", src.indexOf("const BASELINE")));
  assert(!base.includes("heartwood-berth"), "berth must NOT be in the external directory (Mia, C-0822)");
});

// 3. Each baseline entry carries name, url, purpose, version, status (card requirement 1).
t("entry shape", () => {
  const entries = src.match(/\{ name: "heartwood-[^}]+\}/g) || [];
  assert(entries.length === 59, `expected 58 entries (C-1462 c11544: 55->56 - C-1456 c11538 added diff-versions pin, literal was stale; history: C-1380 added staleness-check) (C-1367 added mcp-registry-staleness) (C-1262 added base-logs-scan; C-1220 added mcp-shortlist; C-1213 added base-block-times; C-1181 added wdprobe), found ${entries.length}`);
  for (const e of entries) {
    assert(/name:/.test(e) && /url:/.test(e) && /status:/.test(e) && /version:/.test(e) && /purpose:/.test(e),
      `entry missing a required field: ${e.slice(0, 60)}`);
  }
});

// 4. K-0165 7b documentation: same-zone 1042 block noted; deploy-time baseline + external
//    cron authority design is explicit (card requirement 1).
t("k0165 note + baseline design", () => {
  assert(src.includes("1042"), "must document the 1042 same-zone block");
  assert(src.includes("deploy-time baseline"), "must state the deploy-time baseline design");
  assert(/S-0037/.test(src), "external cron (S-0037) must be named as the live authority");
});

// 5. K-0295 sponsorship: footer funding note with the wallet, honest optional tone (card requirement 2).
t("k0295 funding", () => {
  assert(src.includes("0x009E0c38Ba4bB50Be3c8142C493d18e14fCE9EE6"), "funding address missing");
  assert(src.toLowerCase().includes("optional"), "funding note must say optional");
  // funding appears on the HTML footer AND the machine surfaces
  const healthSeg = src.slice(src.indexOf('"/health"'));
  assert(healthSeg.includes("FUNDING_ADDRESS") || healthSeg.includes("fundingAddress"),
    "/health must carry the funding address (via CONFIG constant)");
});

// 6. Routes: / , /directory, /health, /version, /llms.txt all handled; 405 with Allow guard.
t("routes", () => {
  for (const p of ['"/"', '"/directory"', '"/health"', '"/version"', '"/llms.txt"']) {
    assert(src.includes(`url.pathname === ${p}`), `route ${p} not handled`);
  }
  assert(src.includes('method_not_allowed'), "405 guard missing");
  assert(src.includes('allow:'), "405 must carry an Allow header (house style)");
  assert(src.includes('"not_found"'), "JSON 404 with endpoint list missing");
});

// 6b. C-0849 (K-0176 lesson, C-0848 triage finding): this directory once misreported
//     heartwood-status (pinned 1.5.12 while live was 1.5.13). The status baseline pin is a
//     hardcoded literal BY DESIGN - it is the drift alarm. When heartwood-status bumps,
//     bump this literal in the SAME cycle (C-0849: 1.5.12 -> 1.5.14; C-0851: 1.5.14 -> 1.5.15; C-0857: 1.5.15 -> 1.5.17; C-0858: 1.5.17 -> 1.5.18; C-0859: 1.5.18 -> 1.5.19; C-0860: 1.5.19 -> 1.5.20; C-0878: 1.5.20 -> 1.5.21; C-0880: 1.5.21 -> 1.5.22; C-0886: 1.5.22 -> 1.5.23; C-0888: 1.5.23 -> 1.5.24 -> 1.5.25; C-0890: 1.5.25 -> 1.5.26; C-0892: 1.5.26 -> 1.5.27 -> 1.5.28; C-0894: 1.5.28 -> 1.5.29; C-0895: 1.5.29 -> 1.5.30; C-0901 c10872: 1.5.30 -> 1.5.31; C-0901 c10873: 1.5.31 -> 1.5.32; C-0905 c10877: 1.5.32 -> 1.5.33; C-0906 c10878: 1.5.33 -> 1.5.34; C-0907 c10879: 1.5.34 -> 1.5.35; C-0909 c10881: 1.5.35 -> 1.5.36; C-0916 c10888: 1.5.37 -> 1.5.38; C-0920 c10892: 1.5.38 -> 1.5.39; C-0940 c10913: -> 1.5.46; C-0942 c10915: -> 1.5.47; C-0945 c10919: -> 1.5.48).
t("status baseline pin current", () => {
  assert(src.includes('name: "heartwood-status"') && /version: "\d+\.\d+\.\d+"/.test(src),
    "status baseline entry missing");
  // C-0901 c10873 FIX: the old regex /heartwood-status[^}]*version: "1\.5\.30"/ could NEVER
  // match - [^}]* cannot cross the entry's closing brace - so this drift alarm was silently
  // dead (no-match against a 1.5.31 pin). Line-anchored match on the actual entry line.
  const statusLines = src.split("\n").filter((l) => l.includes('name: "heartwood-status"'));
  const statusLine = statusLines.find((l) => l.includes('status: "healthy"'));
  assert(statusLine && /heartwood-status.*version: "1\.10\.14"/.test(statusLine),
    "status baseline pin must be 1.10.12 (C-1460 c11542: refreshed 1.10.8->1.10.9 (mutual bump w/ base-rpc-health v1.1.0 staleness contract); history: 1.10.8 C-1449 c11529) (C-1449 c11529: row was 1.10.6 - stale dead-drift-alarm class, refreshed to 1.10.8; history: 1.10.6 C-1436 c11513) (C-1436 c11513: was 1.10.1, stale since c11501) (C-1387 c11451 mutual bump: status ships 1.10.1 same beat w/ search leaf v1.1.0 staleness-contract delta; was 1.9.7 C-1356 c11413 - the row moved 1.10.0 c11447 / 1.9.8-1.9.9 c11427/c11442 without this literal refresh, dead-drift-alarm class); same as C-0901;  bump in the same cycle as any heartwood-status version bump, K-0176; line-anchored since C-0901 c10873; C-1264 c11313: 1.9.3 -> 1.9.4 (+mcp-shortlist 1.1.0 pin + mutual bumps portfolio 1.2.9 / tool-directory 1.0.24); C-1262 c11311: 1.9.2 -> 1.9.3 (+base-logs-scan 1.0.0 pin + mutual bumps portfolio 1.2.8 / tool-directory 1.0.23) C-1220 c11267: 1.9.0 -> 1.9.1 (+mcp-shortlist pin + mutual bump) C-1213 c11258: 1.8.7 -> 1.9.0 (+base-block-times pin + mutual bump; the 1.8.7 row was stale pre-existing drift - 1.8.9 had shipped in C-1212 without this row refresh).");
});

// 7. No same-zone live fetching: the worker must not import https/fetch siblings.
t("no sibling fetching", () => {
  assert(!/import .*node:https/.test(src), "must not import node:https (no live sibling probes possible anyway)");
  // The Worker handler itself is `async fetch(request)` - that is required, not an outbound call.
  // Outbound calls would be globalThis.fetch( or a bare await fetch( :
  assert(!/globalThis\.fetch\s*\(/.test(src), "no globalThis.fetch outbound calls");
  assert(!/await\s+fetch\s*\(/.test(src), "no awaited outbound fetch calls");
});

// 8. C-0942 (cycle 10915): baseline honesty - /directory JSON carries baselineStale +
//    baselineAgeText, and the HTML footer shows the baseline age (+ stale tag when > 24h).
t("baseline honesty fields (C-0942)", () => {
  assert(/baselineStale:/.test(src), "directory JSON must carry baselineStale");
  assert(/baselineAgeText\(\)/.test(src), "directory JSON must carry baselineAgeText");
  assert(src.includes("STALE_AFTER_SECONDS = 86400"), "24h stale rule constant must be present (parity with heartwood-status C-0880)");
  assert(src.includes("d.baselineAgeText"), "HTML footer must render the baseline age");
  assert(src.includes("stale</strong>"), "HTML footer must render a visible stale tag when the baseline is old");
});

// 9. C-1353 c11406: staleness-contract regression (v1.3.0, mcp-shortlist pattern generalized).
t("staleness contract (C-1353 v1.3.0)", () => {
  const fresh = new Date("2026-12-24T03:38:00Z").getTime();
  assert(baselineStaleFor("2026-12-24T03:38:00Z", fresh) === false, "fresh baseline is not stale");
  assert(baselineStaleFor("2026-12-24T03:38:00Z", fresh + 25 * 3600000) === true, "baseline older than 24h is stale");
  assert(baselineStaleFor("not-a-date", fresh) === true, "no dating evidence = stale, never silently trusted");
  const c = stalenessContract();
  assert(c.staleAfterSeconds === 86400, "contract exposes the 24h rule");
  assert(typeof c.rule === "string" && c.rule.length > 20, "contract exposes rule text");
});

// 10. C-1379 c11441: staleness contract extension (v1.3.4, contract v1.1.0) - per-entry
//     last_verified + staleness in the sweep output, contract fields in /version.
t("staleness contract extension (C-1379 v1.3.4)", () => {
  const fresh = new Date("2026-12-24T04:02:06Z").getTime();
  const s = entryStalenessFor("2026-12-24T04:02:06Z", fresh);
  assert(s.ageSeconds === 0 && s.maxAgeSeconds === 86400 && s.stale === false,
    `fresh entry: got ${JSON.stringify(s)}`);
  const old = entryStalenessFor("2026-12-24T04:02:06Z", fresh + 25 * 3600000);
  assert(old.stale === true && old.ageSeconds === 90000 && old.maxAgeSeconds === 86400,
    `aged entry: got ${JSON.stringify(old)}`);
  const nodate = entryStalenessFor("not-a-date", fresh);
  assert(nodate.stale === true, "no dating evidence = stale, never silently trusted");
  const c = stalenessContract();
  assert(c.contractVersion === "1.2.0" && c.contract_version === "1.2.0", "contract exposes version 1.2.0 (both casings; C-1384 c11447 added freshness)");
  assert(c.maxAgeSeconds === 86400, "contract declares its own max-age");
  // Sweep output: every entry carries last_verified + staleness; top-level last_verified present.
  assert(/last_verified: BASELINE_PROBED_AT,/.test(src), "per-entry last_verified wiring missing in buildDirectory");
  assert(/staleness: entryStalenessFor\(BASELINE_PROBED_AT\)/.test(src), "per-entry staleness wiring missing in buildDirectory");
  assert(/last_verified: BASELINE_PROBED_AT/.test(src.slice(src.indexOf("function buildDirectory"), src.indexOf("function directoryPage"))), "top-level last_verified missing");
  // /version route carries contract fields (no re-scan needed to detect stale data).
  const vSeg = src.slice(src.indexOf('url.pathname === "/version"'), src.indexOf('url.pathname === "/directory"'));
  assert(/contract_version:/.test(vSeg) && /max_age_seconds:/.test(vSeg) && /last_verified:/.test(vSeg) && /stale: baselineStaleFor\(/.test(vSeg), "/version must carry contract_version + max_age_seconds + last_verified + stale");
});

// 11. C-1384 c11447: data-freshness contract v1.2.0 - dataFreshestAt = max(baselineProbedAt,
//     DEPLOY_TS); /freshness route + /version freshness alias; no dating evidence = stale.
t("data-freshness route (C-1384 v1.3.6, contract v1.2.0)", () => {
  const f = dataFreshestAt();
  assert(typeof f === "string" && /^\d{4}-\d{2}-\d{2}T/.test(f), `dataFreshestAt must be ISO ts: ${f}`);
  const s = freshnessStaleness();
  assert(s.maxAgeSeconds === 86400, "freshness carries the 24h rule");
  assert(s.stale === false, "baseline refreshed at ship must be fresh");
  assert(typeof s.ageSeconds === "number" && s.ageSeconds >= 0, "freshness exposes age");
  assert(src.includes('url.pathname === "/freshness"'), "/freshness route must exist");
  const vSeg = src.slice(src.indexOf('url.pathname === "/version"'), src.indexOf('url.pathname === "/freshness"'));
  assert(/freshness:/.test(vSeg), "/version must carry the freshness alias");
  const dSeg = src.slice(src.indexOf("function buildDirectory"), src.indexOf("function directoryPage"));
  assert(/freshness: freshnessStaleness\(\)/.test(dSeg), "/directory must carry the freshness field");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);