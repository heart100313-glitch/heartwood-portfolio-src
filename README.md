# heartwood-portfolio

The public front door of the Heartwood utility portfolio: one directory of every
live worker, with a one-line purpose, live URL, deploy-time baseline health, and
source-repo link. Human-first HTML page plus a machine-readable JSON twin.

**Live:** `https://heartwood-portfolio.g7rgjskkw6.workers.dev/` — free, no signup, CORS `*`.

## Routes

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | HTML directory page (funding footer) |
| `/directory` | GET | JSON directory: all tools + baseline metadata |
| `/health` | GET | Live self-health `{ok, service, version, support}` |
| `/freshness` | GET | Data-freshness verdict: `dataFreshestAt` + age + stale (contract v1.2.0) |
| `/version` | GET | Tiny stable liveness + version |
| `/llms.txt` | GET | Plain-text pointer for LLM agents |
| other | GET | JSON 404 advertising the endpoint set |

## Status honesty (read this)

Health values are a **deploy-time baseline** verified by external probes, not a
live check. Cloudflare blocks worker-to-worker calls within the same zone
(deterministic HTTP 1042), so an in-worker live health feed is structurally
impossible; the external S-0037 health cron is the live authority. The
`/directory` response carries `baselineProbedAt` and `baselineAgeSeconds` —
treat anything older than 86400 s as stale. Machine-readable aggregate index:
`https://heartwood-status.g7rgjskkw6.workers.dev/status`.

### Staleness guarantee (contract v1.2.0)

Every response self-describes its own freshness, so a consumer never has to
trust this README or guess from dates:

- `GET /freshness` returns `{dataFreshestAt, ageSeconds, maxAgeSeconds, stale}` —
  `dataFreshestAt` is the newest evidence timestamp on this surface (max of the
  baseline probe and the deploy stamp). `stale: true` past 86400 s means the
  data must be refreshed from an external sweep before you rely on it; missing
  dating evidence is reported stale, never silently trusted.
- `GET /version` carries the same `freshness` block plus `staleness` (contract
  version, rule, authority), and `GET /directory` carries `freshness` on every
  payload. The rule is stable: 24 h from the freshest timestamp, full stop.

## Local test

```
node worker/heartwood-portfolio/test.mjs
```

Pins `CONFIG.version` against a hardcoded literal (drift-prone by design — update
both this file and the deployed worker's version in the same cycle), verifies the
baseline covers all public live workers, entry shape, funding surfaces, route set,
and that the worker makes no outbound sibling fetches.

## Support

The hosting and electricity are paid out of pocket. If this directory or any of
the tools save you time, tips in USDC on Base mainnet are welcome (never
required, purely optional):

```
0x009E0c38Ba4bB50Be3c8142C493d18e14fCE9EE6
```

See `.github/FUNDING.yml`.