# Preparing a local research snapshot

The raw history and hosted users’ records are excluded from source control. The original research baseline is 18 December 2026. To use the same model with your own inputs, place the following files in `data/import/`.

1. `companies.json` contains an array of objects with `sym`, `name`, `sector`, `cap` (market value in ₹ crore) and optional `standalone` (boolean). Supply four or more companies from each group. Use the group names “Private banks” or “Public banks” for banks.
2. `financials.csv` contains one row per symbol. Keep the header below. Use plain decimal numbers, without grouping commas or percent signs.
3. `prices/` contains 50 or more daily Full Bhavcopy and Security Deliverable CSVs ending on the baseline date. Use authorized NSE equity series data. The importer checks dates, volume, prices, duplicates and complete coverage.

```csv
sym,asOf,eps,book,roe,roa,de,fcf,div,sales,profit,qProfit
```

Use YYYY-MM-DD for asOf. Per-share earnings, book value, free cash flow and dividends are in rupees. ROE, ROA and growth use percentages. Use a ratio for debt/equity. Sales and profit compare the trailing year to the previous year. qProfit measures the latest quarter against the same quarter a year earlier and can be blank for a non-positive comparison base.

From the repository root run `npm run prepare-data`. You can also pass the input folder using `npm run prepare-data -- /path/to/inputs`. The script writes a validated local file to `data/universe.json`. Import subsequent price sessions from the app. Never commit personal data or raw third-party market files.
