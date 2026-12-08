# Prices of tokenized stocks: the scaled UI amount

The xStocks and other tokenized stocks on Solana are Token-2022 mints with the `scaledUiAmountConfig` extension.
The extension holds a `multiplier` that moves with corporate actions (splits, dividends). A wallet shows
`raw amount x multiplier / 10^decimals`, but the pool prices one raw unit. The price of one UI token (one share
equivalent) is therefore:

```
price per UI token = onchain price per raw unit / multiplier in force at the instant of that price
```

The extension has one step: `multiplier` holds until `newMultiplierEffectiveTimestamp`, then `newMultiplier`. A mint
without the extension has the multiplier 1.

## Measured on 8 December 2026

| Token | Onchain price (raw) | Multiplier in force | Shown (raw / multiplier) | Coingecko coin price |
| ----- | ------------------: | ------------------: | -----------------------: | -------------------: |
| SNDKx |              700.50 |              8.0000 |                    87.56 |                87.14 |
| STRCx |               99.94 |              1.1115 |                    89.91 |                90.16 |
| MCDx  |              284.84 |              1.0261 |                   277.59 |               285.06 |
| NVDAx |              131.62 |              1.0028 |                   131.25 |               131.38 |

The Coingecko coin price is adjusted for the SNDKx split and the STRCx step, but not for the MCDx and NVDAx steps,
so it is not a replacement for the division.

## Where it is applied

One place: `createMarket` (`apps/api/src/coingecko/market.ts`). Every price in the API comes from it, so the After
Hours feed, the chart, the news reactions, the alerts, the earnings events and the portfolio all get the same price.

- **Snapshot price.** Divided by the multiplier at the time of the read. The snapshot also carries `rawPriceUsd`,
  `multiplier` and `multiplierSource` (`token-2022 scaledUiAmountConfig` or `none`), which reach the app in
  `TokenizedStock`.
- **Candles.** Each candle is divided by the multiplier at its own start time. A split or a dividend step inside a
  window is therefore not a move: a stock that is flat across an 8 for 1 split shows +0.0%, not +700%. Every move of
  the product (since the close, the article or the release) is computed from these candles.
- **24 hour change.** Coingecko computes it from raw prices. It is corrected by the ratio of the multipliers 24 hours
  ago and now, so a step inside the day is not a change.
- **Portfolio.** The RPC already returns `uiAmountString` scaled by the multiplier (checked on the top holders of the
  four tokens above). The value of a holding is `UI amount x adjusted price`; the amount is not divided again.

The multiplier comes from the chain (`getMultipleAccounts`, `jsonParsed`, at most 100 mints per call), in
`apps/api/src/solana/mint-multipliers.ts`, and is kept for `MINT_MULTIPLIER_TTL_SECONDS`. The parser of the extension
(`apps/api/src/solana/scaled-ui.ts`) is the one the swap uses, so there is one reader of the extension.

If the multiplier of a mint cannot be read, the price is not served (the snapshot batch fails, and the usual rules for
a missing price apply). A price whose multiplier is unknown can be off by the whole split.

## Limits

- The account holds one step. A candle older than the previous change is divided by the old `multiplier`. The windows
  of the product are at most 7 days of hourly candles for the feed and 90 days for the chart; a token with two steps
  inside the window shows a small jump at the older step.
- A candle that contains the step is divided by the multiplier at its start.
- A price per UI token times the UI amount is the value; the raw price is only shown on the detail screen.

## Reference close

The "since the US close" move starts from the price of the token on Solana at the close, not from the exchange close
price. No source of an equity close price with terms that allow showing it was found: the free market data APIs were
checked on 8 December (Nasdaq, Alpha Vantage, FMP, Finnhub, Massive, Tiingo, Twelve Data, Stooq) and the OpenAPI of our
own Angler API has none. Angler has `MarketReaction` and `ReactionPoint`: prices of an asset at instants around the
publication of a story (`-10m` to `60m`), from a provider that is not named to customers, and an instant is left out
when the market is closed. That is not the close of the last session. So the app shows no reference close.
