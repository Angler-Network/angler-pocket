# Next open gap model

While Wall Street is closed, the stock screen shows where a stock is likely to open and how sure that estimate is. This
page is about the model behind it and the script that fits it. The numbers are fitted on past data. No coefficient is set
by hand.

## What "the open" means here

No free source of equity prices allows us to show the official open price to app users. So the open is measured on chain:
the price of the tokenized stock on Solana in the first minutes after the bell. The rule is the one the "Today" move
already uses: the open of the 15 minute candle that starts at the bell, from the top pool of the token. The close is the
tokenized price at the last close, the same price the board uses. The copy in the app says "open on Solana".

The code for this is `apps/api/src/gap/bell.ts`. Sessions (the bell and close times) come from
`apps/api/data/market-sessions.json`, which `exchange_calendars` generates.

## The model

For each past close C and the next open O, and for each whole hour h before O while the exchange was still closed:

- `x` is the move since the close at that time: `price(O - h) / price(C) - 1`, in percent.
- `y` is the gap: `price(O) / price(C) - 1`, in percent.

The hours before the open fall into buckets. The edges are `GAP_BUCKET_EDGES_HOURS` (default `2,8,24,48`: up to 2 h, 2 to
8 h, 8 to 24 h, 24 to 48 h, 48 h and more). For each bucket the fit is ordinary least squares, `y = a + b x`. Nothing else
is in the model: it stays easy to explain.

The sessions are split by time. The newest `GAP_TEST_SHARE` of them are the test set; the line is fitted on the older ones.
Scores are only from the test set:

- The model: the mean absolute error (MAE) of `y`, and how often the sign of the gap was right.
- The baseline "no gap" (`y = 0`): its MAE. It makes no call on the direction.
- The baseline "the gap is the move so far" (`y = x`): its MAE and sign hit rate.

The range of an estimate is the `GAP_RANGE_LOW_PCT`-th and the (100 minus it)-th percentile of the model errors on the test
set, added to the estimate. So the range says what the model was off by on sessions that it had not seen.

The range is scaled to the stock. The line misses an index fund by much less than a crypto stock, so one range for every
stock is too wide for SPY and too narrow for MSTR. On the fit sessions, the fit measures how much the line misses on each
stock against the typical stock (`stockScales` in the model; each error is first divided by the median error of its
bucket). On the test sessions, the percentiles are of the errors divided by that scale. An estimate multiplies the range
of its bucket by the scale of the stock. A stock with fewer than `GAP_MIN_SAMPLES` fit samples has the scale 1.

What the scale changes, on the test sessions of the fit of 13 December 2026 (target: 80% of the gaps inside the range):

| Stock | Scale | Inside one range | Inside the scaled range |
| ----- | ----- | ---------------- | ----------------------- |
| SPY   | 0.39  | 96%              | 75%                     |
| QQQ   | 0.53  | 95%              | 74%                     |
| NVDA  | 0.81  | 78%              | 65%                     |
| TSLA  | 0.92  | 86%              | 76%                     |
| AVGO  | 1.57  | 70%              | 81%                     |
| HOOD  | 1.81  | 61%              | 79%                     |
| COIN  | 1.82  | 67%              | 82%                     |
| MSTR  | 2.18  | 59%              | 84%                     |
| SKHY  | 2.96  | 57%              | 91%                     |

Over the 18 stocks, the share inside the range was 57% to 100% with one range (on average 12 points from 80%) and 65% to
99% with the scaled range (on average 7 points from 80%). The fit script prints this table for every stock. A bucket with
fewer than `GAP_MIN_SAMPLES` test samples has no estimate: the app says "Not enough data yet".

A session whose gap or whose move is larger than `GAP_MAX_ABS_MOVE_PCT` is left out. At that size the cause is a
multiplier step or a bad candle, not a market move. The count is in the output file.

Samples of one session share one gap, so they are not independent. The score table therefore also shows the number of
opens behind the samples.

## Scores

Out of sample, from the run of the fit script that wrote `apps/api/data/gap-model.json`:

| Hours to the open | Test samples     | Model error | No-gap error | Move-so-far error | Model direction | Move-so-far direction |
| ----------------- | ---------------- | ----------- | ------------ | ----------------- | --------------- | --------------------- |
| up to 2 h         | 2136 (63 opens)  | 0.79%       | 1.86%        | 0.78%             | 85%             | 85%                   |
| 2 to 8 h          | 6409 (63 opens)  | 1.09%       | 1.86%        | 1.08%             | 77%             | 78%                   |
| 8 to 24 h         | 11168 (63 opens) | 1.57%       | 1.95%        | 1.55%             | 67%             | 66%                   |
| 24 to 48 h        | 5157 (13 opens)  | 2.18%       | 2.44%        | 2.11%             | 68%             | 62%                   |
| 48 h and more     | 3522 (12 opens)  | 2.26%       | 2.38%        | 2.25%             | 66%             | 62%                   |

Error is the mean absolute error of the gap in percentage points. Direction is how often the sign of the gap was right. The
data is 18 tokenized stocks with a deep pool and 250 opens from 15 December 2025 to 11 December 2026: the model was fitted on
the older 187 and tested on the newest 63. The table is printed by the fit script (`pnpm --filter @angler-pocket/api
fit-gap-model`).

How to read it. The model beats "no gap" clearly: its error is 5% to 57% lower, and the closer the open, the larger the
difference. It does not beat "the gap is the move so far": the two errors are within 0.1 points of each other, so most of what
the model knows is the move since the close. What it adds is a range from the measured errors, and a better call on the
direction over a weekend (68% against 62% at 24 to 48 hours, 66% against 62% from 48 hours). The estimate is a guide with a
range, not advice. Samples of one open share one gap, so the number of opens is the honest measure of how much data there is.

## The fit script

```
pnpm --filter @angler-pocket/api fit-gap-model
```

It needs `COINGECKO_API_KEY` in `apps/api/.env`. It does this:

1. Takes the tokenized stocks with a deep pool: the token of each ticker with the deepest top pool, kept when the pool holds
   at least `BOARD_DEEP_POOL_USD`. This is the rule of the first group of Movers.
2. Reads the pool candles, hourly and 15 minute, `GAP_HISTORY_DAYS` back. Each page holds 1000 candles. Each candle is
   divided by the Token-2022 multiplier of its own time, as the app does.
3. Keeps the candles in `apps/api/.cache/gap-fit` for a day. A run that stops starts again from there; `--refresh` reads
   everything again.
4. Fits the buckets, writes `apps/api/data/gap-model.json` and prints the score table.

The number of requests per token is about `GAP_HISTORY_DAYS / 10.4` for the 15 minute candles (one page of 1000 candles
is 10.4 days) plus `GAP_HISTORY_DAYS / 41.7` for the hourly candles: 43 for the default of 365 days. The script prints the
count as it goes. It pauses `GAP_FIT_REQUEST_GAP_MS` between two requests and retries a rate limit with backoff. How far
back the candles reach depends on the CoinGecko plan and on the age of the pool: a page that comes back empty ends the read
for that pool.

Commit the new `gap-model.json` and the README table together.

## Files

| File                                            | What                                                      |
| ----------------------------------------------- | --------------------------------------------------------- |
| `apps/api/src/gap/bell.ts`                      | The bell price from 15 minute candles                     |
| `apps/api/scripts/gap-fit/samples.ts`           | The samples of one session, from the candles              |
| `apps/api/scripts/gap-fit/fit.ts`               | Least squares, the split by time, the scores and ranges   |
| `apps/api/scripts/gap-fit/range-scale.ts`       | The scale of each stock, and the share inside the range   |
| `apps/api/src/gap/estimate.ts`                  | The estimate from the model, and the grade of an estimate |
| `apps/api/src/gap/model.ts`                     | The schema of `gap-model.json`                            |
| `apps/api/scripts/gap-fit/fit-gap-model.ts`     | The script that reads the candles and writes the model    |
| `apps/api/scripts/gap-fit/`                     | Its pieces: history reader, stock list, score table       |
| `apps/api/scripts/gap-fit/samples/` (test data) | Recorded candles of one real session, for the unit tests  |
