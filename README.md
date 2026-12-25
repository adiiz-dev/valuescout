# ValueScout

[Open the public stock screener](https://valuescout-in-adh47.chummycaramel8.chatgpt.site)

ValueScout ranks Indian equities using peer valuations, financial quality, liquidity and price trends. It supports research and editable delivery order drafts. You confirm any trade on Zerodha. Scores do not predict returns.

## What to try

- Filter the undervalued screen by market cap, return on equity and debt.
- Open a stock report to see the peer group, price history, risk flags and scenario assumptions.
- Use Ask Scout for rule-based searches such as “P/E below 15 and ROE above 12” or “Compare INFY and TCS”.
- Use **All stocks** to browse the whole directory. Results scroll continuously. Search, comparison, CSV exports and the assistant have no fixed result count. Ask for “top 20 undervalued” to limit an answer yourself.
- Use **News** for market or watchlist headlines, open company news from a report, or ask “News for INFY”.
- The wider directory is separate from valuation coverage. Listings without adequate financials can still appear in search, watchlists, comparisons and price filters. Missing values display as dashes. Check the price and indicator dates before using them.

## Run locally

Use Node.js 24 and npm. The web application uses React, Vinext, a Cloudflare Worker and D1.

1. Clone this repository and run `npm ci`. You can run `npm run dev` immediately for market headlines, the setup screen and a link to the populated web app.
2. Prepare the market inputs described in [data/README.md](data/README.md) and run `npm run prepare-data`. Alternatively, put a compatible snapshot in `data/universe.json`. For a wider directory, supply `EQUITY_L.csv` and run `npm run prepare-listings`.
3. Run `npm run build` to generate the local Worker configuration.
4. Create the two local D1 tables with `npm run db:local`.
5. Start the app with `npm run dev` and open the URL printed in the terminal.

The public deployment uses its own market snapshot. This source repository excludes vendor-supplied price archives, hosted project identifiers, private databases and visitor information. The data preparation script accepts files you supply. No broker credentials are required.

## Kite Publisher

Open [Kite setup in ValueScout](https://valuescout-in-adh47.chummycaramel8.chatgpt.site/#kite-setup). The stock screener and local drafts work without a key.

1. Sign in or register at [Kite Connect Developers](https://developers.kite.trade/). Use **Create +** and select the free [Publisher](https://kite.trade/publisher/) app type.
2. Name the app ValueScout. Copy the website and redirect URL from the Setup tab for the deployment you intend to use. The public redirect is `https://valuescout-in-adh47.chummycaramel8.chatgpt.site/api/kite/return`.
3. In **Kite → Setup**, enter only the public Publisher API key. The browser keeps it in session storage for that tab. Use **Remove key** to clear it. Operators may choose to set the Worker binding `KITE_PUBLISHER_PUBLIC_KEY` for all visitors. Its value is deliberately public. Never set or paste an API secret, broker password, PIN, request token or access token.
4. Open a stock report, select **Kite**, choose a side, and enter shares and a limit price. Check each draft and the totals. **Review in Kite** sends the basket directly from the browser to [Zerodha’s hosted order page](https://kite.trade/docs/connect/v3/basket/). Verify the actual quote, instrument, tick size, fees, funds and holdings on Kite. You decide whether to confirm.

The basket holds up to ten distinct NSE EQ symbols for delivery (CNC) with day limit orders. This restriction applies only to a single basket. Drafts live in page memory. Closing or refreshing the page clears them. The callback ignores the query and redirects to a neutral message. Check order status in Kite before resubmitting. Exclude callback query strings from any proxy or analytics logs. No broker session, portfolio API, automated execution or Kite live price feed is used. Ordinary transaction charges may still apply.

## Market news

The app needs no paid API key. GET `/api/news` aggregates recent publisher links. Add `?symbol=INFY` to narrow by company. The server checks the [Zenpub index](https://github.com/qxakshat/zenpub) and the [GDELT Project](https://www.gdeltproject.org/). It caches responses and respects upstream availability. The browser can also request the shared public index without sending its watchlist. If the providers fail, the interface distinguishes cached or saved articles from newly fetched results.

Titles are matched to company names, symbols and selected aliases. Matches can be wrong or incomplete. Timestamps are formatted in IST and may reflect indexing time. News never changes the valuation score.

## Code map

| Path | Purpose |
| --- | --- |
| `lib/market.ts` | Ranking, bank-specific valuation, technical indicators and risk flags |
| `lib/screen.ts` | Filters, rankings and the deterministic research assistant |
| `lib/feeds.ts` | Price and financial file validation |
| `app/api/news`, `lib/news.ts` | News aggregation, trusted publisher links and ticker matching |
| `app/api/listings`, `lib/listings.ts` | Equity directory, price-only entries and missing-data checks |
| `app/Kite.tsx`, `lib/kite.ts`, `app/api/kite` | Order validation, Publisher setup, browser handoff and return |
| `app/api/market` | End-of-day data checks and cached closes |
| `app/api/research` | Account-specific watchlists and research inputs |
| `app/` | Screener, price charts, comparison and scenario controls |

## Scoring and limitations

The initial weights are 45% valuation, 35% quality and 20% technicals. The price scenario uses a capped sector multiple adjusted for quality and unusual earnings. Banks use book value. Similar companies may differ in risk and capital structure, so all scenarios need independent review.

Prices use end-of-day observations. The service checks the NSE archive, a [public bhavcopy mirror](https://github.com/parthparikh88/nse-index-closes) and TejHQ when available. The wider list uses its own dated indicator snapshot. A new price alone does not update that snapshot. The financial statements are updated separately via CSV. Always check the date, corporate actions and company filings before relying on a result.

Run `npm test` for the portable validation tests. The tests in `tests/research.test.mjs` exercise the original December 2026 dataset when you have that snapshot installed.

## Deployment notes

The hosted product uses a trusted identity proxy. If self-hosting, strip inbound identity headers and use a trusted authentication layer before enabling account storage. Anonymous watchlists stay in the visitor’s browser. Supply your own deployment configuration, D1 binding and appropriately licensed market data.
