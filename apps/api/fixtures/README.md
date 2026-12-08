# Demo fixtures

Recorded data that the backend serves in demo mode (no `ANGLER_API_KEY`, or `DEMO_MODE=true`). Do not edit by hand.

Regenerate with `pnpm --filter @angler-pocket/api record-fixtures`. The script needs `ANGLER_API_KEY` and the
Coingecko variables in `apps/api/.env`. It picks the coins from Coingecko data, then records everything the demo needs
in one run.

- `manifest.json`: the recording time and the token directory (symbol, Solana mint, stablecoin flag).
- `angler/<SYMBOL>.json`: Angler news items for the coin, reduced to the fields that our schema reads.
- `coingecko/<SYMBOL>.json`: Coingecko OHLC candles (`[time ms, open, high, low, close]`) for the price reaction.

How the coins are picked: the top coins by market cap of the Coingecko `solana-ecosystem` category, minus every coin
in the Coingecko categories (read page by page until the last one; the script logs how many coins each category held) for stablecoins, wrapped, bridged, tokenized and liquid-staking coins (a pegged or wrapped coin is not a token of its own). The stablecoins with a Solana mint are stored in the manifest with
`stablecoin: true`, so the demo skips news matching for them too.

When the API serves the fixtures, it shifts every publication time by the age of the recording, and it looks prices up
at the unshifted time. The demo therefore always looks fresh and keeps a consistent price reaction.
