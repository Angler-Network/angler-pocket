# Demo fixtures

Recorded data that the backend serves in demo mode (no `ANGLER_API_KEY`, or `DEMO_MODE=true`). Do not edit by hand.

Regenerate with `pnpm --filter @angler-pocket/api record-fixtures`. Set `DEMO_MODE=true` and `ANGLER_API_KEY` in
`apps/api/.env`: the script needs the Angler key, and `DEMO_MODE=true` lets it run without a Coingecko key. It picks the
coins from Coingecko data, then records everything the demo needs in one run. All numbers and category names of the
recording are in `scripts/recording/config.ts`.

- `manifest.json`: the recording time and the token directory (symbol, Solana mint, stablecoin flag).
- `angler/<SYMBOL>.json`: Angler news items for the coin, as the API sent them.
- `coingecko/<SYMBOL>.json`: Coingecko coin OHLC candles (`[time ms, open, high, low, close]`, 4 hour candles over 30
  days) for the price reaction. The demo uses coin OHLC because the pool OHLCV that live mode uses needs a Coingecko key.

How the coins are picked, in order:

1. The top coins by market cap of the Coingecko `solana-ecosystem` category.
2. Minus every coin in the Coingecko categories for stablecoins, wrapped, bridged, tokenized and liquid-staking coins
   (a pegged or wrapped coin is not a token of its own). The script reads each category page by page and logs how many
   coins each one held.
3. Minus every coin whose home chain is not Solana (Coingecko lists the home chain first, so a coin that lists another
   chain first is a bridged copy). The native coin is kept, with the wrapped SOL mint.
4. The first coins of that list that have news, up to the configured count. A coin without news is skipped.

The stablecoins with a Solana mint are stored in the manifest with `stablecoin: true`, so the demo skips news matching
for them too, and so does live mode.

When the API serves the fixtures, it shifts every publication time by the age of the recording, and it looks prices up
at the unshifted time. The demo therefore always looks fresh and keeps a consistent price reaction.
