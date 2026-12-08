# Demo fixtures

Recorded data that the backend serves in demo mode (no `ANGLER_API_KEY`, or `DEMO_MODE=true`). Do not edit by hand.

Regenerate with `pnpm --filter @angler-pocket/api record-fixtures [wallet]`. Set `DEMO_MODE=true` and `ANGLER_API_KEY` in
`apps/api/.env`: the script needs the Angler key, and `DEMO_MODE=true` lets it run without a Coingecko key. It picks the
coins from Coingecko data, then records everything the demo needs in one run. All numbers and category names of the
recording are in `scripts/recording/config.ts`.

- `manifest.json`: the recording time and the token directory of the news tokens (symbol, Solana mint, stablecoin flag).
- `angler/<SYMBOL>.json`: Angler news items for the coin, as the API sent them.
- `ohlcv/<mint>.json`: Coingecko coin OHLC (`[time ms, open, high, low, close]`) for the news tokens and the sample
  wallet tokens, by the `days` parameter of the series (1, 7, 30, 90). The news reaction reads the 30 day series (4 hour
  candles); `/tokens/:mint/ohlcv` reads the series that is closest to each timeframe (`src/demo/ohlc-sources.ts`).
- `portfolio/wallet.json`: the sample wallet and its balances above the dust rule, read from the chain with the same
  `BalanceReader` as live mode. The wallet is `SAMPLE_WALLET` or the first argument of the script (use the address of
  `EXPO_PUBLIC_SAMPLE_WALLET`).
- `portfolio/snapshots.json`: the Coingecko price and 24 hour change of those tokens and of the news tokens.

What differs from live mode: the keyless Coingecko API has coin data, not pool data. A demo candle has no volume (0), a
demo snapshot has no pool liquidity, and the candle size follows `days` (30 minutes up to 2 days, 4 hours up to 30 days,
4 days above), so the `1h` chart has 2 candles and `90d` has 4 day candles. Any wallet other than the sample wallet has
its balances read from the chain; a token that was not recorded is unpriced and left out as dust.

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
