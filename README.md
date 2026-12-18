# ValueScout

[Open the public stock screener](https://valuescout-in-adh47.chummycaramel8.chatgpt.site)

ValueScout ranks Indian equities using peer valuations, financial quality, liquidity and price trends. It is a research tool. It cannot trade or predict returns.

## What to try

- Filter the undervalued screen by market cap, return on equity and debt.
- Open a stock report to see the peer group, price history, risk flags and scenario assumptions.
- Use Ask Scout for rule-based searches such as “P/E below 15 and ROE above 12” or “Compare INFY and TCS”.
- Compare up to four companies and export the selected screen to CSV.

## Run locally

Use Node.js 24 and npm. The web application uses React, Vinext, a Cloudflare Worker and D1.

1. Clone this repository and run `npm ci`. You can run `npm run dev` immediately for the setup screen and the link to the populated web app.
2. Prepare the market inputs described in [data/README.md](data/README.md) and run `npm run prepare-data`. Alternatively, put a compatible snapshot in `data/universe.json`.
3. Run `npm run build` to generate the local Worker configuration.
4. Create the two local D1 tables with `npm run db:local`.
5. Start the app with `npm run dev` and open the URL printed in the terminal.

The public deployment uses its own market snapshot. This source repository excludes vendor-supplied price archives, hosted project identifiers, private databases and visitor information. The data preparation script accepts files you supply. No broker credentials are required.

## Code map

| Path | Purpose |
| --- | --- |
| `lib/market.ts` | Ranking, bank-specific valuation, technical indicators and risk flags |
| `lib/screen.ts` | Filters, rankings and the deterministic research assistant |
| `lib/feeds.ts` | Price and financial file validation |
| `app/api/market` | End-of-day data checks and cached closes |
| `app/api/research` | Account-specific watchlists and research inputs |
| `app/` | Screener, price charts, comparison and scenario controls |

## Scoring and limitations

The initial weights are 45% valuation, 35% quality and 20% technicals. The price scenario uses a capped sector multiple adjusted for quality and unusual earnings. Banks use book value. Similar companies may differ in risk and capital structure, so all scenarios need independent review.

Prices use end-of-day observations. The service checks TejHQ and the NSE archive when available. The financial statements are updated separately via CSV. Always check the date, corporate actions and company filings before relying on a result.

Run `npm test` for the portable validation tests. The tests in `tests/research.test.mjs` exercise the original December 2026 dataset when you have that snapshot installed.

## Deployment notes

The hosted product uses a trusted identity proxy. If self-hosting, strip inbound identity headers and use a trusted authentication layer before enabling account storage. Anonymous watchlists stay in the visitor’s browser. Supply your own deployment configuration, D1 binding and appropriately licensed market data.
