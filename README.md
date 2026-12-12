# London Receipt

[London Receipt](https://london.carlosmezquita.dev/) compares job offers after tax, pension, student loans, rent and commuting.

Try [£65k in a Hackney flatshare vs £80k living alone](https://london.carlosmezquita.dev/?s=65000&rent=1255&travel=180&cmp=1&s2=80000&rent2=2015&travel2=180).

## Run locally

Requires Bun 1.3 and Node.js 22.19 or newer.

```sh
bun install --frozen-lockfile
bun run dev
```

Run `bun test` for payroll, rounding and share previews. Run `bun run build` for type checks and the production bundle. Use `bunx wrangler dev` after building to test Worker-generated previews.

## Design

Production uses Cloudflare Web Analytics with SPA tracking disabled. Set the public site token in the Worker variable `WEB_ANALYTICS_TOKEN`. Never use an API key.

In Cloudflare HTTP Analytics, filter by host `london.carlosmezquita.dev`, POST and status 204. Group by path under `/events/` for action counts. These are requests, including repeat clicks. `share-x` counts opening the composer.

- [Payroll](src/engine/offer.ts) uses integer pence. [Monthly estimates](src/engine/month.ts) reconcile rounding and search for a matching salary in £100 steps.
- [London budgets](src/engine/london.ts) use borough averages and TfL fares. See the [sources and assumptions](public/uk-salary-and-benefits.md).
- React calculates locally. The [Worker](worker/index.ts) generates link metadata and uses the same PNG renderer as the browser. Offer values appear in URLs, browser history and shared previews. Use sample values for public links.

Estimates use 2026/27 rates for England. The 2029 scenario isolates the pension NI change with other rates held constant.
