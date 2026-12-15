# Demo fixtures

Recorded data that the backend serves in demo mode (no `ANGLER_API_KEY`, or `DEMO_MODE=true`). Do not edit by hand.

Regenerate with `pnpm --filter @angler-pocket/api record-fixtures [wallet]`, while the New York exchange is closed (the demo
replays the recording at its own time, so a recording made in the session shows "Market open" and no After Hours story). The
recorders refuse to run while it is open, or when it opens within an hour, from the committed sessions
(`data/market-sessions.json`), and say when to run; `--force` skips the check, for tests of the recorders. Set `DEMO_MODE=true`, `ANGLER_API_KEY` and
`COINGECKO_API_KEY` (an Analyst plan, because of the top holders endpoint) in `apps/api/.env`. The script records
everything the demo needs in one run, through the same Coingecko module as live mode, and prints the number of Coingecko
calls. All numbers and category names of the recording are in `scripts/record/config.ts`. A run writes to a staging
directory and moves the result in at the end, so a failed run keeps the old recording.

- `after-hours.json`: what the After Hours feed read in the same run: the equity news, the SEC answer for each ticker it
  asked about, the ticker map rows of those tickers, the snapshots of their tokens and the hourly candles of the tokens
  it chose. The feed replays it at `recordedAt`; everything the feed adds, such as `priceAtLastCloseUsd` (the candle at the last close), is derived from these candles when it is served, so a new field needs no new recording. The run needs `SEC_USER_AGENT` too. `pnpm --filter @angler-pocket/api
  record-after-hours` records only this file.
- `earnings.json`: what the earnings events read in the same run: the companies and their 8-K item 2.02 filings, the map
  rows of their tokens, the snapshots (with the price of the candles at `asOf`) and the candles. The recorder looks at
  every ticker of the ticker map for releases of the last 6.9 days that came while the market was closed, and records the
  events that are under way at the time of the recording (released since the last close, with a price and a move for their
  token); that time is `asOf`, as for the rest of the demo. Only when nobody reported since the close does it take the newest
  release of the last days and replay it an hour after it (it says so in the log), so the demo still has an event. `pnpm --filter @angler-pocket/api
  record-earnings` records only this file.
- `smart-wallets.json`: the track records of wallets before news, as the Movers API sends them (`/api/wallets/track-record`
  of `MOVERS_BASE_URL`), validated with the shared schema. It needs no key and no closed market. `pnpm --filter
  @angler-pocket/api record-smart-wallets` records only this file; `record-fixtures` records it with the rest and keeps the
  old file when Movers cannot be read. The activity feed has no recording: it reads the chain, so the demo answers with no buys.
- `manifest.json`: the recording time and the token directory of the news tokens (symbol, Solana mint, stablecoin flag).
- `angler/<SYMBOL>.json`: Angler news items for the coin, as the API sent them.
- `ohlcv/<mint>.json`: the pool OHLCV that `/tokens/:mint/ohlcv` serves, for each timeframe (`1h` to `90d`), as
  `[time in s, open, high, low, close, volume]`, with the time at which the series was fetched. The news reaction reads
  the hourly `7d` series, as live mode does. There is one for every token of the wallet, of the news coins, of the After
  Hours feed and of the earnings events, so the chart of every story opens in demo mode; the recorders
  (`record-fixtures`, `record-after-hours`, `record-earnings`) fetch them through the live market, so each candle is per UI
  token like the price. A token whose pool has no price has no file and answers `404 no_market`, as it does live.
- `portfolio/wallet.json`: the sample wallet and the holdings that the live portfolio service keeps for it (priced,
  above the dust and liquidity rules) and that have a chart.
- `portfolio/snapshots.json`: the Coingecko onchain snapshots (price, 24 hour change, reserve, top pool) of those tokens
  and of the news tokens. The prices and the candles of every file are per UI token (the onchain price divided by the
  multiplier at its own time); a snapshot also holds `rawPriceUsd`, `multiplier` and `multiplierSource` as recorded,
  see `docs/features/scaled-ui-amount.md`.

The demo has the shapes of live mode. What differs: the data is as of the recording, so prices do not move, and no time
is shifted: an article has the time it was recorded at on every route (`/after-hours`, `/news`, `/tokens/:mint/news`,
`/alerts`) and a candle keeps its own time, so a price at an article is the recorded price at that time.
The recorded wallet is served for every wallet address, and demo mode makes no RPC call.

How the sample wallet is picked, when no address is given: the largest holders of the tokenized stocks of the feed and of
the news tokens (Coingecko top holders), kept when they are plain wallets (owned by the system program, on the curve) with
fewer token accounts than a cap, which drops vaults, exchanges and bots. A wallet must hold a tokenized stock and at least
one news token above the dust value. Of those: a wallet worth at most `maxValueUsd` (the stocks and news tokens it holds)
first, then the most tokenized stocks, then one that holds SKR, then the most news tokens; a tie goes to the smaller total.
The rules are in `scripts/record/picks/sample-wallet.ts` and the limits in `scripts/record/config.ts`. An address given as the argument or
as `SAMPLE_WALLET` overrides this. Put the address in `EXPO_PUBLIC_SAMPLE_WALLET` of `apps/mobile/.env.example`.

How the news coins are picked, in order:

1. The top coins by market cap of the Coingecko `solana-ecosystem` category.
2. Minus every coin in the Coingecko categories for stablecoins, wrapped, bridged, tokenized and liquid-staking coins
   (a pegged or wrapped coin is not a token of its own). The script reads each category page by page and logs how many
   coins each one held.
3. Minus every coin whose home chain is not Solana (Coingecko lists the home chain first, so a coin that lists another
   chain first is a bridged copy). The native coin is kept, with the wrapped SOL mint.
4. The first coins of that list that have news, up to the configured count. A coin without news is skipped.

The stablecoins with a Solana mint are stored in the manifest with `stablecoin: true`, so the demo skips news matching
for them too. Live mode does not read this flag: it decides at run time from Coingecko (`STABLECOIN_CATEGORIES`).
