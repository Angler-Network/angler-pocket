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
- **Candles.** The open of a candle is divided by the multiplier at its start, the close by the multiplier at its end
  (the last instant of the candle, or now for the candle that is still open). A split or a dividend step inside a
  window is therefore not a move: a stock that is flat across an 8 for 1 split shows +0.0%, not +700%. This holds for
  the candle that contains the step too, and for the price now, which is the close of the last candle. Every move of
  the product (since the close, the article or the release) is computed from these candles.
- **24 hour change.** Coingecko computes it from raw prices. It is corrected by the ratio of the multipliers 24 hours
  ago and now, so a step inside the day is not a change.
- **Portfolio.** The RPC already returns `uiAmountString` scaled by the multiplier (checked on the top holders of the
  four tokens above). The value of a holding is `UI amount x adjusted price`; the amount is not divided again.

The multiplier comes from the chain (`getMultipleAccounts`, `jsonParsed`, at most 100 mints per call), in
`apps/api/src/solana/mint-multipliers.ts`, and is kept for `MINT_MULTIPLIER_TTL_SECONDS`. The parser of the extension
(`apps/api/src/solana/scaled-ui.ts`) is the one the swap uses, so there is one reader of the extension.

A mint whose multiplier is unknown gets no price: it is left out of the snapshots as a mint whose pricing failed, and
its candles are refused. Unknown means: never read, or an account that is not a parsed mint (another account type,
data that the node could not parse, an extension state that breaks the schema). Only a missing account and a parsed
mint without the extension count as multiplier 1. When the node cannot be read, the last good multiplier of a mint is
served for at most `MINT_MULTIPLIER_STALE_SECONDS` (default one day) and tried again after
`MINT_MULTIPLIER_TTL_SECONDS`. An old multiplier stays right, because a step is evaluated by its time, until a new
corporate action is announced.

## Limits

- **Two steps in one window.** The account holds only one step: `multiplier` (in force before the timestamp) and
  `newMultiplier` (in force from it). The multiplier of the step before that is not on the chain account. A candle
  from before the previous step is divided by `multiplier`, which is the value after that older step, and not by the
  value in force then. If the older step was a split, those candles are off by the whole split (for example 8 times too
  high) and show a fake jump at the older step. A token with two steps in a chart window therefore has wrong candles
  before its previous step. The windows reach back 7 days (feed) and 90 days (chart), so this can happen. There is no
  source for the history of multipliers in our data; it would need the transaction history of the mint.
- A candle that contains a step has an exact open and close. The high is the lower of the two divisions of the raw
  high and the low is the higher of the two divisions of the raw low, and both keep the open and the close inside the
  range. The range can be narrower than the real one in that one candle; it is never 8 times too high.
- A price per UI token times the UI amount is the value; the raw price is shown on the detail screen.

## Guard on the public URL

The hourly live smoke (`apps/api/scripts/live-smoke.ts`, workflow `live-smoke`) reads `/after-hours`, picks the tokenized
stocks of the response whose multiplier is not 1, and compares the price shown with the Coingecko coin price of the
same mint (`/simple/token_price/solana`, which is per share). A price off by more than `LIVE_SMOKE_PRICE_TOLERANCE_PCT`
(default 5) fails the check, and the issue that the workflow opens names the token, both prices and the multiplier.
At most `LIVE_SMOKE_MAX_STOCKS` (default 5) tokens are read, the largest multiplier first. A repository secret
`COINGECKO_API_KEY` lets the check read them in batches; without it the check reads one token per request (the keyless
plan allows one address) and is skipped for the rest of the run when Coingecko answers 429 or a 5xx. The tolerance
catches a split or a large step. It does not catch a dividend step (about 0.1 to 3 percent), and the coin price of
Coingecko is itself not adjusted for those steps (MCDx on 8 December: 2 percent above the adjusted price).

## Reference close

The "since the US close" move starts from the price of the token on Solana at the close, not from the exchange close
price. No source of an equity close price with terms that allow showing it was found: the free market data APIs were
checked on 8 December (Nasdaq, Alpha Vantage, FMP, Finnhub, Massive, Tiingo, Twelve Data, Stooq) and the OpenAPI of our
own Angler API has none. Angler has `MarketReaction` and `ReactionPoint`: prices of an asset at instants around the
publication of a story (`-10m` to `60m`), from a provider that is not named to customers, and an instant is left out
when the market is closed. That is not the close of the last session. So the app shows no reference close.
