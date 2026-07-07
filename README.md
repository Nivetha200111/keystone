# Keystone

External visualization layer for a ServiceNow CMDB modernization pipeline.

Messy infrastructure data (spreadsheets, legacy tools, CSVs) is ingested, an AI
maps each record to a CMDB class, ServiceNow's IRE (Identification and
Reconciliation Engine) deduplicates and reconciles, humans review low-confidence
mappings, and clean CIs land in the CMDB. Keystone shows what the AI and IRE
did. It is **read only** — it never writes to ServiceNow.

It covers the **Comprehend** pillar of the CPR framework (Comprehend, Prioritize,
Remediate) plus headline KPIs.

## Sections

1. **Signals** — headline numbers: CIs created, duplicates merged by IRE,
   relationships inferred, records needing review.
2. **Migration playback** — press play and the real ingest replays in sequence.
   A Sankey grows source files into reconciliation outcomes while the network
   graph gains a node per new CI. Scrub to any point in time.
3. **Topology** — the full network of CIs and relationships. Node shape encodes
   class. Filter by class, source and confidence band. Click a node for
   provenance.
4. **CI register** — sortable table of every CI. Click a row for the same
   provenance drawer.

## Tech

- React 18 + Vite
- `d3-sankey` for the reconciliation flow
- `react-force-graph-2d` for the topology and playback graphs
- Vercel serverless function (`api/proxy.js`) for the ServiceNow proxy
- No component framework — a small hand-written design system in
  `src/styles/global.css`

## Running locally

### With mock data (zero backend)

Mock data is the default, so this just works:

```bash
npm install
npm run dev
```

Open http://localhost:5173. The mock set has 12 CIs across server / database /
application classes, 8 relationships, a 20-event timeline with mixed operations
and confidence, and a health object. It is deliberately messy: blank owners,
duplicates the IRE merged, and a couple of `INSERT_AS_INCOMPLETE` records.

### Against a live ServiceNow instance

Copy the example env and fill it in:

```bash
cp .env.example .env
```

```
VITE_USE_MOCK=false
VITE_SN_BASE=https://ven08793.service-now.com
VITE_SN_USER=your_user
VITE_SN_PASS=your_pass
```

Then `npm run dev`. The Vite dev server proxies `/api/proxy?path=...` to
`VITE_SN_BASE`, injecting basic auth server-side so credentials never reach the
browser and CORS is avoided. This mirrors the production Vercel function.

The app expects these endpoints under `/api/kest/keystone`:

| Endpoint         | Shape                                                           | Status          |
| ---------------- | --------------------------------------------------------------- | --------------- |
| `/cis`           | `[{ sys_id, name, ip, os, ram, status }]`                       | confirmed live  |
| `/relationships` | `[{ parent_sys_id, child_sys_id, type }]`                       | may 404 for now |
| `/timeline`      | `[{ seq, ts, name, className, operation, source, confidence }]` | may 404 for now |
| `/health`        | `{ score, completeness, correctness, compliance }`              | may 404 for now |

Every endpoint is treated as optionally missing. A 404 or empty response
degrades to a clear empty state rather than an error. The CI table and graphs
enrich each CI by joining it to its migration event by name, so `/cis` alone
still renders a useful register.

## Deploying to Vercel

1. Push the repo and import it in Vercel. Framework preset: **Vite**.
2. Set these **server-side** environment variables in the Vercel dashboard (not
   the `VITE_` client names — these never ship to the browser):

   ```
   SN_BASE=https://ven08793.service-now.com
   SN_USER=your_user
   SN_PASS=your_pass
   ```

3. Set `VITE_USE_MOCK=false` in Vercel so the build hits the live proxy.
4. Deploy. The browser calls `/api/proxy?path=/api/kest/keystone/cis`; the
   serverless function in `api/proxy.js` injects basic auth and forwards the
   request. Only `GET` within the `/api/kest/keystone` namespace is allowed.

## Credential handling

Credentials are never bundled into the client. In development the Vite proxy
injects them; in production the serverless function does. The `VITE_SN_USER` /
`VITE_SN_PASS` names exist only for local dev convenience and are read by the
dev proxy, not by client code.

## Design

One opinionated direction: disciplined operator tooling. A graphite greyscale
ramp with a single ochre signal accent used only for the current/active state
and the figure an operator acts on. Status is shown by shape plus text, never
color alone. Space Grotesk for display, IBM Plex Sans for UI labels, IBM Plex
Mono for every data value. Motion appears only where it means something — the
playback ticks and the graph growth.

## Notes

- `npm audit` reports a moderate/high advisory in `esbuild`/`vite`. It affects
  the **dev server only** and is not present in the production build. Upgrading
  requires a breaking Vite major bump, so it is intentionally left in place.
- The timeline endpoint does not carry an AI reasoning string, so the
  provenance drawer synthesizes one from the class, source, operation and
  confidence. If the endpoint later returns a `reasoning` field, it is used
  verbatim.

## Structure

```
api/proxy.js            ServiceNow basic-auth proxy (Vercel serverless)
src/lib/api.js          fetch layer, mock/live toggle, 404 + empty handling
src/lib/mock.js         baked-in messy sample data
src/lib/derive.js       pure transforms: classify, enrich, KPIs, graph, sankey
src/components/         Nav, KpiSection, Playback, Sankey, NetworkGraph,
                        Topology, CiTable, ProvenancePanel, Glyphs, ...
src/styles/global.css   the design system
```
